const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const Metrics = require('../../shared/metrics');

test('Percentuais validam numerador e denominador antes de dividir', () => {
  for (const value of [null, undefined, '', ' ', 'abc', NaN, Infinity, -Infinity, false, [], {}, Symbol('inválido')]) {
    assert.equal(Metrics.percent(value, 10), 0);
    assert.equal(Metrics.percent(10, value), 0);
  }
  assert.equal(Metrics.percent(10, 0), 0);
  assert.equal(Metrics.percent(10, -1), 0);
  assert.equal(Metrics.percent('7', '12'), 58);
  assert.equal(Metrics.percent(-2, 4), -50, 'NPS negativo continua válido');
  assert.equal(Metrics.average(['4', '5', null, '', 'inválido', Infinity]), 4.5);
  assert.equal(Metrics.average([]), null);
});

test('Indicadores administrativos calculam números, sem concatenar textos ou contar notas inválidas', () => {
  const context = vm.createContext({ Metrics, document: { addEventListener() {} }, window: { addEventListener() {} }, setInterval() {} });
  const source = fs.readFileSync(path.resolve(__dirname, '../../frontend/src/pages/admin.js'), 'utf8');
  vm.runInContext(source.replace(/boot\(\);\s*$/, ''), context);
  assert.equal(context.avgOf([{ nota_media: '4' }, { nota_media: '5' }, { nota_media: 'abc' }]), 4.5);
  assert.equal(context.satOf([{ ns: ['4', 5, '2', null, Infinity, 'abc'] }, {}]), 67);
  assert.equal(context.satOf([]), 0);
  assert.equal(context.npsOf([{ nps: '10' }, { nps: null }, { nps: 'abc' }, { nps: 7 }]), 50);
  assert.equal(context.npsOf([{ nps: 0 }]), -100);
  assert.equal(context.npsOf([{ nps: 0 }, { nps: 10 }]), 0);
  assert.equal(context.fmt1(Infinity), '0,0');
  assert.equal(context.pct(1, 'inválido'), 0);
});
