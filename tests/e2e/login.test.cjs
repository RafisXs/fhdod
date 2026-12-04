const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const app = require('../../src/app');
const { pool } = require('../../src/db');
const browser = require('../helpers/browser.cjs');

test('Login mantém texto legível nos temas claro e escuro, em desktop e celular', { timeout: 60000 }, async t => {
  const originalQuery = pool.query;
  pool.query = () => { throw new Error('A tela de login não deve consultar o banco sem sessão'); };
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => { await new Promise(resolve => server.close(resolve)); pool.query = originalQuery; await pool.end(); });
  await once(server, 'listening');
  const { cdp, evaluate, until, errors } = await browser(t);
  await cdp('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/admin` });
  await until('document.querySelector(".lg-info h2") !== null');
  for (const theme of ['light', 'dark']) {
    await evaluate(`document.documentElement.dataset.theme=${JSON.stringify(theme)}`);
    const ratios = await evaluate(`(() => {
      function rgb(color) { return color.match(/[\\d.]+/g).slice(0,3).map(Number); }
      function luminance(color) { const c=rgb(color).map(v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);});return c[0]*.2126+c[1]*.7152+c[2]*.0722; }
      function ratio(a,b) { const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }
      const probe=document.createElement('span');document.body.appendChild(probe);
      const backgrounds=['var(--card)','var(--pri2)'].map(value=>{probe.style.color=value;return getComputedStyle(probe).color;});probe.remove();
      return Array.from(document.querySelectorAll('.lg-info h2,.lg-info p,.lg-info li strong,.lg-info li span')).map(el=>Math.min(...backgrounds.map(background=>ratio(getComputedStyle(el).color,background))));
    })()`);
    assert.ok(ratios.length >= 8);
    assert.ok(ratios.every(value => value >= 4.5), theme + ': ' + ratios.join(', '));
    for (const width of [360, 1280]) {
      await cdp('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width === 360 });
      assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'), true);
    }
    const screenshot = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    const folder = path.resolve(__dirname, '../../verification/screenshots'); fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, 'login-' + theme + '.png'), Buffer.from(screenshot.data, 'base64'));
  }
  assert.deepEqual(errors, []);
});
