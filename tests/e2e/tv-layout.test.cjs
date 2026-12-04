// Fixtures existem somente neste processo isolado; nenhuma consulta chega ao MySQL.
const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const app = require('../../src/app');
const { pool } = require('../../src/db');
const browser = require('../helpers/browser.cjs');

test('TV cabe em HD/Full HD, funciona no celular e mantém os dados ao perder a conexão', { timeout: 90000 }, async t => {
  const originalQuery = pool.query, originalToken = process.env.TV_TOKEN;
  process.env.TV_TOKEN = '';
  pool.query = async sql => {
    if (sql.includes('AS respondendo')) return [[{ respondendo: 2, incompletas: 3, concluidasHoje: 6 }]];
    if (sql.includes('COUNT(*) AS total')) return [[{ total: 42, nota: 4.2, pro: 30, det: 4, abaixo: 4, hoje: 6 }]];
    if (sql.includes('COUNT(*) AS n, SUM')) return [[{ n: 84, ok: 72 }]];
    if (sql.includes('FROM setores st')) return [Array.from({ length: 11 }, (_, i) => ({ id: 's' + i, nome: i === 0 ? 'Fisioterapia e Reabilitação' : 'Setor de atendimento ' + (i + 1), respostas: 6, nota: 4.5 - i / 10, pro: 4, de: 1 }))];
    if (sql.includes('DATE_FORMAT')) return [[{ dia: new Date().toISOString().slice(0, 10), n: 6 }]];
    throw new Error('Consulta inesperada no teste da TV');
  };
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => { await new Promise(resolve => server.close(resolve)); pool.query = originalQuery; if (originalToken === undefined) delete process.env.TV_TOKEN; else process.env.TV_TOKEN = originalToken; await pool.end(); });
  await once(server, 'listening');
  const { cdp, evaluate, until, errors } = await browser(t);
  await cdp('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/tv.html` });
  await until('typeof TVDATA !== "undefined" && TVDATA !== null && document.querySelector(".k") !== null');
  const shots = path.resolve(__dirname, '../../verification/screenshots'); fs.mkdirSync(shots, { recursive: true });
  for (const [width, height] of [[1920, 1080], [1366, 768], [1920, 900], [1280, 600], [1024, 500], [768, 900], [360, 900]]) {
    await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width === 360 });
    await evaluate('paint(TVDATA)');
    const layout = await evaluate('({width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,main:document.querySelector("#tv").getBoundingClientRect().height})');
    console.log('TV layout:', layout);
    const screenshot = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    fs.writeFileSync(path.join(shots, 'tv-' + width + '.png'), Buffer.from(screenshot.data, 'base64'));
    assert.ok(layout.scrollWidth <= width, 'Largura: ' + width);
    if (width > 1000 && height > 760 && width / height < 1.8) assert.ok(layout.scrollHeight <= height + 1, 'Altura: ' + width);
    assert.ok(await evaluate('document.querySelector(".insights").getBoundingClientRect().top>=document.querySelector(".dashboard-grid").getBoundingClientRect().bottom-1'), 'Destaques abaixo dos dados: ' + width + 'x' + height);
    if (width > 1000) {
      assert.ok(await evaluate('Array.from(document.querySelectorAll(".sector-row")).every(el=>el.getBoundingClientRect().bottom<=el.closest(".sector-list").getBoundingClientRect().bottom+1)'), 'Setores cabem no painel: ' + width);
      assert.ok(await evaluate('Array.from(document.querySelectorAll(".activity-grid .k")).every(el=>el.getBoundingClientRect().bottom<=el.closest(".panel").getBoundingClientRect().bottom-5)'), 'Atividade cabe no painel: ' + width);
    }
    assert.equal(await evaluate('/NaN|Infinity/.test(document.querySelector("#tv").textContent)'), false);
  }
  await evaluate('window.fetch=()=>Promise.reject(new Error("Falha simulada de conexão"));load()');
  assert.ok(await evaluate('document.querySelector("#connection").textContent.includes("última atualização")'));
  assert.equal(await evaluate('document.querySelectorAll(".k").length'), 8);
  assert.deepEqual(errors, []);
});
