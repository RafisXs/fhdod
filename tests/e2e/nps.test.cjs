// Fluxo completo da recomendação: MySQL descartável, API e navegador.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { once } = require('node:events');
require('../../src/config/env');
const mysql = require('mysql2/promise');
const browser = require('../helpers/browser.cjs');

test('Nota zero: migração preserva registros, API salva zero e os onze rostos funcionam', { timeout: 90000 }, async t => {
  const dbName = 'fhdod_verify_' + Date.now();
  assert.match(dbName, /^fhdod_verify_\d+$/);
  const connection = await mysql.createConnection({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER, password: process.env.DB_PASSWORD, multipleStatements: true });
  let pool, server;
  t.after(async () => {
    if (server) await new Promise(resolve => server.close(resolve));
    if (pool) await pool.end();
    await connection.query('DROP DATABASE IF EXISTS `' + dbName + '`');
    await connection.end();
  });
  const schema = fs.readFileSync(path.resolve(__dirname, '../../database/schema.sql'), 'utf8').replaceAll('hospital_experiencia', dbName);
  await connection.query(schema);
  // Simula o banco anterior com uma avaliação preservada.
  await connection.query('ALTER TABLE avaliacoes DROP CHECK ck_avaliacoes_nps, ADD CONSTRAINT ck_avaliacoes_nps CHECK (nps BETWEEN 1 AND 10)');
  await connection.query("INSERT INTO avaliacoes (setor_id,status,nps) VALUES ('rx','rascunho',10)");
  const { migrarNps } = require('../../src/db/nps');
  assert.equal(await migrarNps(connection), true);
  assert.equal(await migrarNps(connection), false);
  const [[preserved]] = await connection.query('SELECT nps FROM avaliacoes');
  assert.equal(preserved.nps, 10);
  process.env.DB_NAME = dbName; process.env.TV_TOKEN = ''; process.env.NODE_ENV = 'test';
  pool = require('../../src/db').pool;
  const app = require('../../src/app');
  server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  async function request(method, route, body) {
    const response = await fetch(base + route, { method, headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fhdod' }, body: body ? JSON.stringify(body) : undefined });
    return { status: response.status, body: await response.json() };
  }
  const config = (await request('GET', '/api/perguntas')).body;
  const questions = config.perguntas.filter(q => q.setor_id === 'rx');
  const context = { aceite_privacidade: true, privacidade_versao: config.privacidade.versao };
  const details = { ...context, setor: 'rx', nps: 0, data_atendimento: new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date()), turno: 'Dia', respondente: 'Paciente', tipo_atendimento: 'SUS' };
  const answers = questions.map(q => q.tipo === 'nps' ? { p: q.id, n: 0 } : q.tipo === 'escala' ? { p: q.id, n: 5 } : { p: q.id, v: [] });
  assert.equal((await request('POST', '/api/avaliacoes', { ...details, respostas: answers.filter(r => r.p !== questions.find(q => q.tipo === 'nps').id) })).status, 201);
  for (const nps of [-1, 11]) assert.equal((await request('POST', '/api/avaliacoes', { ...details, nps, respostas: answers })).status, 400);
  const token = (await request('POST', '/api/avaliacoes/iniciar', { ...context, setor: 'rx' })).body.token;
  assert.equal((await request('PUT', `/api/avaliacoes/${token}/resposta`, answers.find(r => r.n === 0))).status, 200);
  assert.equal((await request('POST', `/api/avaliacoes/${token}/concluir`, { ...details, respostas: answers })).status, 201);
  const tv = (await request('GET', '/api/tv')).body;
  assert.equal(tv.total, 2); assert.equal(tv.nps, -100);
  const { cdp, evaluate, until, errors } = await browser(t);
  await cdp('Page.navigate', { url: base + '/?setor=rx' });
  await until('document.querySelector("#privacy-accept") !== null');
  await evaluate('document.querySelector("#privacy-accept").click();document.querySelector("#privacy-continue").click();st=Q().findIndex(q=>q.tipo==="nps");render()');
  assert.deepEqual(await evaluate('Array.from(document.querySelectorAll(".nps button"),b=>+b.dataset.n)'), Array.from({ length: 11 }, (_, i) => i));
  await evaluate('document.querySelector(\'.nps button[data-n="0"]\').click();fila');
  assert.equal(await evaluate('ans.r[Q()[st].id]'), 0);
  assert.equal(await evaluate('document.querySelector("#go").disabled'), false);
  for (const width of [360, 768, 1280]) {
    await cdp('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width === 360 });
    assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'), true);
  }
  assert.deepEqual(errors, []);
});
