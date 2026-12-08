// Contrato da API existente. Exemplos ilustram o formato; não são dados do hospital.
const ref = name => ({ $ref: '#/components/schemas/' + name });
const string = (extra = {}) => ({ type: 'string', ...extra });
const integer = (extra = {}) => ({ type: 'integer', ...extra });
const num = (extra = {}) => ({ type: 'number', ...extra });
const bool = { type: 'boolean' };
const array = items => ({ type: 'array', items });
const object = (properties, required = []) => ({ type: 'object', properties, ...(required.length ? { required } : {}) });
const json = schema => ({ 'application/json': { schema } });
const response = (description, schema) => ({ description, ...(schema ? { content: json(schema) } : {}) });
const param = (name, location, schema, description, required = false) => ({ name, in: location, required, description, schema });
const pathParam = (name, schema = string()) => param(name, 'path', schema, 'Identificador do recurso.', true);
const filtros = [
  param('p', 'query', string({ enum: ['7', '30', '90', 'all'] }), 'Período em dias; all ou ausência = todo o histórico.'),
  param('s', 'query', string(), 'Setor. Limitado pelo perfil autenticado.'),
  param('t', 'query', string({ enum: ['Dia', 'Noite'] }), 'Turno do atendimento.'),
  param('u', 'query', string({ enum: ['SUS', 'Plano de Saúde', 'Particular'] }), 'Tipo de atendimento.'),
];
const sucesso = ref('Sucesso');
const erros = {
  400: response('Entrada inválida ou regra de negócio não atendida.', ref('Erro')),
  401: response('Credenciais inválidas, sessão expirada ou token da TV incorreto.', ref('Erro')),
  403: response('Perfil/setor sem permissão, senha provisória ou cabeçalho de proteção ausente.', ref('Erro')),
  404: response('Recurso não encontrado ou fora do escopo.', ref('Erro')),
  409: response('Conflito de cadastro ou lista de perguntas desatualizada.', ref('Erro')),
  413: response('Corpo maior que 20 KB.', ref('Erro')),
  429: response('Limite de requisições excedido.', ref('Erro')),
  500: response('Erro interno com identificador técnico da requisição.', ref('Erro')),
  503: response('Banco indisponível ou servidor em encerramento.', ref('Erro')),
};
const paths = {};
function add(method, path, summary, schema, options = {}) {
  const { body, status = 200, auth = false, parameters = [], roles, description = '', ...extra } = options;
  const admin = path.startsWith('/api/admin');
  const operation = {
    tags: [admin ? 'Administração' : path.includes('avaliacoes') ? 'Pesquisa' : path.includes('tv') ? 'TV Wall' : 'Sessão e operação'],
    summary,
    description: [description, roles ? 'Perfis permitidos: ' + roles + '.' : '', auth ? 'Sessão em cookie HttpOnly; escopo por setor validado no servidor. Senha provisória precisa ser alterada.' : ''].filter(Boolean).join(' '),
    operationId: method + path.replace(/[^a-zA-Z0-9]/g, '_'),
    security: auth ? [{ cookieAuth: [] }] : [],
    parameters: [...parameters, ...(['post', 'put', 'patch'].includes(method) ? [param('X-Requested-With', 'header', string({ enum: ['fhdod'], default: 'fhdod' }), 'Proteção contra CSRF. Incluído automaticamente pelo Swagger UI.', true)] : [])],
    ...(body ? { requestBody: { required: true, content: json(body) } } : {}),
    responses: { [status]: response('Operação realizada.', schema), ...Object.fromEntries((options.errors || [400, ...(auth ? [401, 403] : []), 500, 503]).map(code => [code, erros[code]])) },
    ...extra,
  };
  delete operation.errors;
  (paths[path] ||= {})[method] = operation;
}
const schemas = {
  Sucesso: object({ ok: { type: 'boolean', example: true } }),
  Erro: object({ erro: string({ example: 'Dados inválidos.' }), codigo: string(), request_id: string({ format: 'uuid' }), dica: string() }, ['erro']),
  Usuario: object({ nome: string(), email: string({ format: 'email' }), papel: string({ enum: ['gerente', 'admin', 'visualizador'] }), setor_id: string({ nullable: true }), trocar_senha: bool }),
  Conta: object({ id: integer(), nome: string(), email: string({ format: 'email' }), papel: string({ enum: ['gerente', 'admin', 'visualizador'] }), setor_id: string({ nullable: true }), ativo: bool }),
  Setor: object({ id: string(), nome: string(), ordem: integer(), ativo: bool, origem: string(), perguntas: integer(), avaliacoes: integer() }),
  Pergunta: object({ id: integer(), setor_id: string(), ordem: integer(), texto: string({ minLength: 5, maxLength: 160 }), tipo: string({ enum: ['escala', 'nps', 'positivos', 'negativos'] }), opcoes: { ...array(string()), nullable: true }, ativa: bool }),
  EditarPergunta: object({ id: integer({ description: 'Ausente apenas nas perguntas novas.' }), texto: string({ minLength: 5, maxLength: 160 }), tipo: string({ enum: ['escala', 'nps', 'positivos', 'negativos'] }), opcoes: { ...array(string({ maxLength: 40 })), nullable: true }, ativa: bool, remover: { type: 'boolean', deprecated: true, description: 'Compatibilidade com clientes antigos: desativa sem apagar. Prefira ativa=false.' } }),
  Resposta: object({ p: integer({ example: 1 }), n: integer({ minimum: 0, maximum: 10, description: 'Nota: escala de satisfação 1–5 ou recomendação 0–10.' }), v: array(string({ example: 'Atenção da equipe' })) }, ['p']),
  Consentimento: object({ aceite_privacidade: { type: 'boolean', enum: [true] }, privacidade_versao: string({ description: 'Versão vigente retornada por GET /api/perguntas.' }) }, ['aceite_privacidade', 'privacidade_versao']),
  Conclusao: object({ respostas: array(ref('Resposta')), data_atendimento: string({ format: 'date' }), turno: string({ enum: ['Dia', 'Noite'] }), respondente: string({ enum: ['Paciente', 'Familiar'] }), tipo_atendimento: string({ enum: ['SUS', 'Plano de Saúde', 'Particular'] }), telefone: string({ nullable: true, description: 'Opcional, apenas avaliação abaixo da média e com consentimento explícito.' }), consentimento: bool, aceite_privacidade: { type: 'boolean', enum: [true] }, privacidade_versao: string() }, ['respostas', 'data_atendimento', 'turno', 'respondente', 'tipo_atendimento', 'aceite_privacidade', 'privacidade_versao']),
  Avaliacao: object({ id: integer(), criado_em: string({ format: 'date-time' }), setor: string(), nps: num({ nullable: true }), nota_media: num({ nullable: true }), abaixo_media: bool, data_atendimento: string({ format: 'date' }), turno: string(), respondente: string(), tipo_atendimento: string(), telefone: string({ nullable: true, description: 'Nulo para visualizador ou contato desativado.' }), contato_status: string({ nullable: true }), contato_obs: string({ nullable: true }), contato_ativo: integer(), contato_disponivel: integer(), ns: array(num()), pos: array(string()), neg: array(string()) }),
  Rascunho: object({ id: integer(), setor: string(), criado_em: string({ format: 'date-time' }), atualizado_em: string({ format: 'date-time' }), ha_seg: integer(), respondidas: integer(), total: integer(), ao_vivo: bool, respostas: array(object({ ordem: integer({ nullable: true }), texto: string(), tipo: string(), n: num({ nullable: true }), v: { ...array(string()), nullable: true } })) }),
  ResultadoPergunta: object({ setor: string(), texto: string(), tipo: string(), ordem: integer(), total: integer(), media: num({ nullable: true }), satisfeitos: num({ nullable: true }), nps: num({ nullable: true }), opcoes: array({ type: 'array', items: { oneOf: [string(), integer()] }, minItems: 2, maxItems: 2 }) }),
  IndicadorSetor: object({ id: string(), nome: string(), respostas: integer(), nota: num({ nullable: true }), nps: num({ nullable: true }) }),
  TV: object({ atualizadoEm: string({ format: 'date-time' }), total: integer(), hoje: integer(), nota: num({ nullable: true }), nps: num({ nullable: true }), satisfeitos: num(), abaixoMedia: integer(), setores: array(ref('IndicadorSetor')), serie: array(object({ dia: string({ format: 'date' }), n: integer() })), operacao: object({ respondendo: integer(), incompletas: integer(), concluidasHoje: integer() }) }),
  Auditoria: object({ id: integer(), criado_em: string({ format: 'date-time' }), usuario_id: integer({ nullable: true }), usuario: string({ nullable: true }), acao: string(), recurso: string(), recurso_id: string({ nullable: true }), detalhes: { type: 'object', nullable: true, additionalProperties: true } }),
};
const auth = { auth: true, roles: 'gerente, admin e visualizador' };
const equipe = { auth: true, roles: 'gerente e admin (apenas seu setor)' };
const gerente = { auth: true, roles: 'gerente' };
add('get', '/api/vivo', 'Verificar processo', sucesso, { errors: [503] });
add('get', '/api/saude', 'Verificar conexão MySQL', object({ ok: bool, mensagem: string() }), { errors: [500, 503] });
add('get', '/api/perguntas', 'Listar setores e perguntas ativas para a pesquisa', object({ setores: array(object({ id: string(), nome: string() })), perguntas: array(ref('Pergunta')), limites: object({ abaixoMedia: num(), npsMaxDetrator: num() }), privacidade: object({ versao: string(), url: string() }) }));
add('post', '/api/avaliacoes/iniciar', 'Criar rascunho após o aceite de privacidade', object({ token: string({ minLength: 32, maxLength: 32 }) }), { body: { allOf: [ref('Consentimento'), object({ setor: string({ example: 'rx' }) }, ['setor'])] }, status: 201, errors: [400, 403, 413, 429, 500, 503] });
add('put', '/api/avaliacoes/{token}/resposta', 'Salvar ou atualizar uma resposta de rascunho', sucesso, { body: ref('Resposta'), parameters: [pathParam('token', string({ minLength: 32, maxLength: 32 }))], errors: [400, 403, 413, 429, 500, 503] });
add('post', '/api/avaliacoes/{token}/concluir', 'Concluir avaliação e validar todas as respostas', sucesso, { body: ref('Conclusao'), status: 201, parameters: [pathParam('token')], errors: [400, 403, 413, 429, 500, 503] });
add('post', '/api/avaliacoes', 'Registrar avaliação completa em uma requisição', sucesso, { body: { allOf: [ref('Conclusao'), object({ setor: string({ example: 'rx' }), nps: integer({ minimum: 0, maximum: 10 }) }, ['setor', 'nps'])] }, status: 201, description: 'Em respostas, envie as perguntas que não são NPS; a recomendação é recebida pelo campo nps.', errors: [400, 403, 413, 429, 500, 503] });
add('post', '/api/login', 'Autenticar e receber cookie de sessão', ref('Usuario'), { body: object({ email: string({ format: 'email', example: 'gerente@hospital.example' }), senha: string({ format: 'password' }) }, ['email', 'senha']), description: 'Cookie fhdod_token HttpOnly, SameSite=Strict, validade de 8 horas. Use o login normal do painel ou execute este endpoint; o navegador envia o cookie nas próximas chamadas. Após cinco falhas a conta fica temporariamente bloqueada.', errors: [400, 401, 403, 413, 429, 500, 503] });
add('post', '/api/logout', 'Encerrar sessão e limpar cookie', sucesso, { errors: [403, 503] });
add('get', '/api/me', 'Consultar perfil da sessão', ref('Usuario'), auth);
add('post', '/api/senha', 'Alterar a própria senha e renovar sessão', sucesso, { ...auth, body: object({ senha_atual: string({ format: 'password' }), nova_senha: string({ format: 'password', minLength: 8, description: 'Até 72 bytes UTF-8.' }) }, ['senha_atual', 'nova_senha']), errors: [400, 401, 403, 413, 429, 500, 503] });
add('get', '/api/tv', 'Consultar indicadores agregados da TV', ref('TV'), { parameters: [param('token', 'query', string(), 'Obrigatório somente quando TV_TOKEN está configurado.')], description: 'Sem dados pessoais. Indicadores de 30 dias, Hoje = últimas 24 horas, série de 14 dias. Atualização sugerida: 30 segundos.', errors: [401, 500, 503] });
add('get', '/api/admin/tv', 'Abrir TV Wall com o token configurado', null, { ...gerente, status: 302, responses: { 302: { description: 'Redireciona para /tv.html, incluindo token se configurado.', headers: { Location: { schema: string() } } }, 401: erros[401], 403: erros[403], 503: erros[503] } });
add('get', '/api/admin/avaliacoes', 'Listar todas as avaliações concluídas no escopo', array(ref('Avaliacao')), auth);
add('get', '/api/admin/avaliacoes/paginas', 'Paginar avaliações concluídas por cursor', object({ itens: array(ref('Avaliacao')), proxima: integer({ nullable: true }) }), { ...auth, parameters: [param('antes', 'query', integer({ minimum: 1 }), 'Cursor da próxima página. Lotes de até 500 registros.')] });
add('get', '/api/admin/andamento', 'Acompanhar respostas em andamento', object({ concluidas: integer(), itens: array(ref('Rascunho')) }), { ...auth, description: 'Até 200 rascunhos dos últimos 7 dias, com pelo menos uma resposta. Atividade em até 30 minutos conta como ao_vivo. Não retorna telefone.' });
add('get', '/api/admin/auditoria', 'Consultar registros de auditoria', array(ref('Auditoria')), { ...gerente, parameters: [param('antes', 'query', integer({ minimum: 1 }), 'Paginação por ID; até 100 registros por página.')] });
add('patch', '/api/admin/avaliacoes/{id}/contato', 'Atualizar, desativar ou reativar contato', sucesso, { ...equipe, parameters: [pathParam('id', integer())], body: object({ status: string({ enum: ['pendente', 'contatado', 'resolvido'] }), obs: string({ maxLength: 500, nullable: true }), ativo: bool, apagar: { type: 'boolean', deprecated: true, description: 'Alias legado para desativar. Preserva telefone e consentimento.' } }, ['status']), errors: [400, 401, 403, 404, 413, 500, 503] });
add('get', '/api/admin/perguntas/{setor}', 'Consultar perguntas ativas e desativadas do setor', array(ref('Pergunta')), { ...equipe, parameters: [pathParam('setor')] });
add('get', '/api/admin/perguntas/{setor}/historico', 'Consultar versões anteriores das perguntas do setor', array(ref('Auditoria')), { ...equipe, parameters: [pathParam('setor')], description: 'Os snapshots são gravados no histórico de auditoria existente; sem alteração de schema.' });
add('put', '/api/admin/perguntas/{setor}', 'Salvar edição, ordem e ativação de perguntas', sucesso, { ...equipe, parameters: [pathParam('setor')], body: object({ perguntas: array(ref('EditarPergunta')) }, ['perguntas']), description: 'Envie todas as perguntas existentes, inclusive desativadas. Novas perguntas não têm ID. Até 30 perguntas ativas; recomendação obrigatória não pode ser desativada. Nenhum registro é excluído.', errors: [400, 401, 403, 404, 409, 413, 500, 503] });
add('get', '/api/admin/setores', 'Listar setores com situação e contagens', array(ref('Setor')), auth);
add('post', '/api/admin/setores', 'Criar setor com perguntas iniciais', object({ id: string(), nome: string() }), { ...gerente, status: 201, body: object({ nome: string({ minLength: 3, maxLength: 60 }) }, ['nome']), errors: [400, 401, 403, 409, 413, 500, 503] });
add('patch', '/api/admin/setores/{id}', 'Renomear, reordenar, desativar ou reativar setor', sucesso, { ...gerente, parameters: [pathParam('id')], body: object({ nome: string({ minLength: 3, maxLength: 60 }), ativo: bool, mover: string({ enum: ['cima', 'baixo'] }) }), description: 'Preserva avaliações e perguntas. Pelo menos um setor deve permanecer ativo.', errors: [400, 401, 403, 404, 409, 413, 500, 503] });
add('get', '/api/admin/resultado-perguntas', 'Agregar respostas por pergunta e setor', object({ itens: array(ref('ResultadoPergunta')) }), { ...auth, parameters: filtros });
add('get', '/api/admin/export.xlsx', 'Exportar avaliações e resumo em Excel', null, { ...auth, parameters: filtros, responses: { 200: { description: 'Arquivo Excel gerado em streaming.', content: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': { schema: string({ format: 'binary' }) } } }, 401: erros[401], 403: erros[403], 500: erros[500], 503: erros[503] } });
add('get', '/api/admin/usuarios', 'Listar contas gerenciáveis e sua situação', array(ref('Conta')), equipe);
add('post', '/api/admin/usuarios', 'Criar conta com senha provisória', object({ id: integer() }), { ...equipe, status: 201, body: object({ nome: string({ minLength: 3, maxLength: 100 }), email: string({ format: 'email' }), senha: string({ format: 'password', minLength: 8 }), papel: string({ enum: ['gerente', 'admin', 'visualizador'] }), setor_id: string({ nullable: true }) }, ['nome', 'email', 'senha', 'papel']), description: 'Administrador de setor cria somente visualizadores do próprio setor. Um administrador ativo por setor.', errors: [400, 401, 403, 409, 413, 500, 503] });
add('patch', '/api/admin/usuarios/{id}', 'Alterar conta, senha provisória e ativação', sucesso, { ...equipe, parameters: [pathParam('id', integer())], body: object({ nome: string(), senha: string({ format: 'password', minLength: 8 }), papel: string({ enum: ['gerente', 'admin', 'visualizador'] }), setor_id: string({ nullable: true }), ativo: bool }), description: 'Desativação invalida sessões. A própria conta não pode ser desativada. Permissões são conferidas no servidor.', errors: [400, 401, 403, 404, 409, 413, 500, 503] });
module.exports = {
  openapi: '3.0.3',
  info: { title: 'FHDOD · API de avaliação do atendimento', version: require('../../package.json').version, description: 'API própria Node.js/Express e MySQL. Login via cookie HttpOnly; permissões por perfil e setor. Execute POST /api/login para testar rotas autenticadas neste navegador. Operações de escrita afetam o banco configurado. Especificação disponível em /openapi.json. Exemplos são ilustrativos.' },
  servers: [{ url: '/', description: 'Servidor atual (mesma origem)' }],
  tags: ['Pesquisa', 'Administração', 'TV Wall', 'Sessão e operação'].map(name => ({ name })),
  paths,
  components: { securitySchemes: { cookieAuth: { type: 'apiKey', in: 'cookie', name: 'fhdod_token', description: 'Obtido pelo login. Cookie HttpOnly; não inserir JWT manualmente.' } }, schemas },
};
