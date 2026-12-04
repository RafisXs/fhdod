const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const jwt = require('jsonwebtoken');
const app = require('../../src/app');
const { pool } = require('../../src/db');

test('Link da TV exige gerente e inclui o token configurado', async t => {
  const originalQuery = pool.query;
  const originalToken = process.env.TV_TOKEN;
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'segredo-exclusivo-para-teste-da-tv';
  process.env.TV_TOKEN = 'teste tv &+#';
  let papel = 'gerente';
  pool.query = async () => [[{ id: 1, ativo: 1, papel, versao_sessao: 0, trocar_senha: 0 }]];
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    pool.query = originalQuery;
    if (originalToken === undefined) delete process.env.TV_TOKEN;
    else process.env.TV_TOKEN = originalToken;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
    await pool.end();
  });
  await once(server, 'listening');
  const url = `http://127.0.0.1:${server.address().port}/api/admin/tv`;
  const options = { redirect: 'manual', headers: { Cookie: 'fhdod_token=' + jwt.sign({ id: 1, sv: 0 }, process.env.JWT_SECRET) } };
  assert.equal((await fetch(url, { redirect: 'manual' })).status, 401);
  for (papel of ['admin', 'visualizador']) {
    assert.equal((await fetch(url, options)).status, 403);
  }
  papel = 'gerente';
  const response = await fetch(url, options);
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal(new URL(response.headers.get('Location'), url).searchParams.get('token'), process.env.TV_TOKEN);
  process.env.TV_TOKEN = '';
  assert.equal((await fetch(url, options)).headers.get('Location'), '/tv.html');
});
