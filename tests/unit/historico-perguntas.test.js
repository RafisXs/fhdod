const test = require('node:test');
const assert = require('node:assert/strict');
const { pool } = require('../../src/db');
const admin = require('../../src/controller/admin');

test('salvar perguntas registra snapshots antes/depois na auditoria MySQL existente', async () => {
  const query0 = pool.query, connection0 = pool.getConnection;
  let audit;
  const atuais = [
    { id: 10, tipo: 'escala', texto: 'Avaliação da equipe', opcoes: null, ativa: 1 },
    { id: 11, tipo: 'nps', texto: 'Recomendação', opcoes: null, ativa: 1 },
  ];
  const conn = {
    beginTransaction: async () => {}, commit: async () => {}, rollback: async () => {}, release: () => {},
    query: async (sql, params) => {
      if (sql.includes('INSERT INTO auditoria')) { audit = JSON.parse(params[4]); return [{}]; }
      return [{}];
    },
  };
  pool.query = async sql => { assert.match(sql, /FROM perguntas/); return [atuais]; };
  pool.getConnection = async () => conn;
  try {
    let response;
    await admin.salvarPerguntas({ params: { setor: 'rec' }, user: { id: 4, papel: 'gerente', setor_id: null }, body: { perguntas: [
      { id: 10, tipo: 'escala', texto: 'Avaliação da equipe atualizada', ativa: true },
      { id: 11, tipo: 'nps', texto: 'Recomendação', ativa: true },
    ] } }, { json: value => { response = value; } });
    assert.deepEqual(response, { ok: true });
    assert.equal(audit.anterior[0].texto, 'Avaliação da equipe');
    assert.equal(audit.nova[0].texto, 'Avaliação da equipe atualizada');
    assert.deepEqual(audit.anterior.map(q => q.ordem), [1, 2]);
  } finally { pool.query = query0; pool.getConnection = connection0; }
});

test('consulta do histórico respeita o setor e normaliza os detalhes JSON', async () => {
  const query0 = pool.query;
  const original = { anterior: [{ texto: 'Antes' }], nova: [{ texto: 'Depois' }] };
  let capturedQuery, capturedValues, output, status, cache;
  pool.query = async (sql, values) => { capturedQuery = sql; capturedValues = values; return [[{ id: 3, criado_em: '2026-01-01T12:00:00Z', usuario: 'Gestora', detalhes: JSON.stringify(original) }]]; };
  try {
    await admin.historicoPerguntas({ params: { setor: 'rec' }, user: { papel: 'admin', setor_id: 'rec' } }, {
      set: (key, value) => { if (key === 'Cache-Control') cache = value; }, json: value => { output = value; }, status: code => { status = code; return { json: value => { output = value; } }; },
    });
    assert.deepEqual(capturedValues, ['rec']);
    assert.match(capturedQuery, /recurso_id = \?/);
    assert.equal(cache, 'no-store');
    assert.deepEqual(output[0].detalhes, original);
    await admin.historicoPerguntas({ params: { setor: 'cc' }, user: { papel: 'admin', setor_id: 'rec' } }, {
      status: code => { status = code; return { json: value => { output = value; } }; }, json: value => { output = value; },
    });
    assert.equal(status, 403);
  } finally { pool.query = query0; }
});
