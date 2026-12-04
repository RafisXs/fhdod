// Verifica a UI real no Chrome sem consultar ou alterar o banco da aplicação.
const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { execFile } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const { randomUUID } = require('node:crypto');
const app = require('../../src/app');
const { pool } = require('../../src/db');

test('Swagger UI carrega as 28 operações no navegador com Helmet/CSP habilitados', { timeout: 60000 }, async t => {
  const originalQuery = pool.query;
  pool.query = () => { throw new Error('Swagger não deve consultar o banco'); };
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => { await new Promise(resolve => server.close(resolve)); pool.query = originalQuery; await pool.end(); });
  await once(server, 'listening');
  const profile = path.resolve(__dirname, '../../verification/browser/swagger-' + randomUUID());
  fs.mkdirSync(profile, { recursive: true });
  const browser = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const html = await new Promise((resolve, reject) => {
    execFile(browser, ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--no-default-browser-check', '--user-data-dir=' + profile, '--virtual-time-budget=10000', '--dump-dom', `http://127.0.0.1:${server.address().port}/api-docs`], { windowsHide: true, maxBuffer: 8 * 1024 * 1024, timeout: 45000 }, (error, stdout) => error ? reject(error) : resolve(stdout));
  });
  assert.ok(html.includes('FHDOD · API de avaliação do atendimento'));
  assert.equal((html.match(/class="opblock opblock-/g) || []).length, 28);
  assert.ok(!html.includes('Failed to load API definition'));
  assert.ok(!html.includes('class="errors-wrapper"'));
});
