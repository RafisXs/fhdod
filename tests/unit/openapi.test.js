const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Parser = require('@apidevtools/swagger-parser');
const spec = require('../../src/docs/openapi');

test('OpenAPI válido documenta todas e somente as operações HTTP existentes da API', async () => {
  await Parser.validate(structuredClone(spec));
  const actual = new Set(['get /api/vivo']);
  for (const [file, prefix] of [['public.js', '/api'], ['admin.js', '/api/admin']]) {
    const source = fs.readFileSync(path.resolve(__dirname, '../../src/routes', file), 'utf8');
    for (const [, method, route] of source.matchAll(/r\.(get|post|put|patch|delete)\('([^']+)'/g)) {
      actual.add(method + ' ' + prefix + route.replace(/:([a-zA-Z_]+)/g, '{$1}'));
    }
  }
  const documented = new Set(Object.entries(spec.paths).flatMap(([route, methods]) => Object.keys(methods).map(method => method + ' ' + route)));
  assert.deepEqual(documented, actual);
  for (const [route, methods] of Object.entries(spec.paths)) {
    for (const [method, operation] of Object.entries(methods)) {
      assert.ok(operation.summary && operation.description !== undefined);
      assert.ok(Object.keys(operation.responses).some(code => /^[23]/.test(code)), route);
      if (route.startsWith('/api/admin')) assert.deepEqual(operation.security, [{ cookieAuth: [] }]);
      if (['post', 'put', 'patch'].includes(method)) assert.ok(operation.parameters.some(p => p.name === 'X-Requested-With'));
    }
  }
});
