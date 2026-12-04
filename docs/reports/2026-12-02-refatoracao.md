# Refatoração, integridade e documentação — 02/12/2026

Relatório consolidado em 03/12/2026, após recuperar o resultado bem-sucedido da execução final iniciada em 02/12/2026.

## Resultado e escopo

Melhorias implementadas sobre o monólito modular existente: Node.js/Express, frontend em JavaScript nativo e MySQL 8. Não houve troca de framework, recriação do projeto, publicação ou substituição do banco. O pedido anexado orientou as lacunas de Swagger, Kanban e apresentação visual; o relatório acadêmico existente foi consultado como contexto histórico.

## Funcionalidades e integridade

- Perguntas usam `ativa`: a exclusão física foi substituída por desativação. O campo legado `remover: true` continua aceito e preserva ID, enunciado, opções e vínculos com respostas.
- O editor oculta perguntas desativadas por padrão, permite exibi-las, identifica o estado visualmente e oferece reativação. Alterações continuam sendo aplicadas pelo botão Salvar alterações. A recomendação NPS permanece protegida.
- Setores e contas mantêm seus campos `ativo`, confirmações e regras de permissão. As listagens oferecem filtros para incluir registros desativados e reativá-los.
- Contatos usam `avaliacoes.contato_ativo`. Desativar oculta o telefone da listagem principal; telefone, consentimento, observações e avaliação permanecem armazenados. O painel permite recuperar a disponibilidade do contato. O alias legado `apagar` agora desativa.
- Auditoria registra desativação e reativação de contato; falhas de auditoria continuam revertendo a operação. Visualizadores não recebem telefone, observações nem disponibilidade de contatos.
- O registro de cada resposta atualiza explicitamente `atualizado_em`, mesmo se a nota média não mudar, preservando a indicação de atividade recente.

Desativação é reversível e não significa anonimização ou atendimento de pedido de eliminação de dados pessoais. Registros excluídos por versões anteriores dependem de backup para recuperação.

## Cálculos e origem do erro

O `mysql2` retornava valores DECIMAL como texto. A média administrativa e o resumo de exportação podiam concatenar notas, produzindo resultado inválido. A conexão agora configura `decimalNumbers: true`, e o model converte explicitamente as notas da API. `shared/metrics.js` centraliza validação de números finitos, médias e divisão com denominador positivo. Backend e frontend utilizam o mesmo contrato numérico; valores inválidos não entram nos denominadores de satisfação e NPS. Sem dados válidos, percentuais retornam 0%.

## Interface e componentes

- Sistema de design com tokens de cores, espaçamento, tipografia, bordas e sombras, aplicado à pesquisa, painel, privacidade e QR.
- Componentes reutilizáveis de indicadores, etiquetas e estados vazios, com escape de conteúdo dinâmico. Campos, seletores e layout existentes foram preservados.
- Painel com cabeçalho de contexto, navegação em abas, hierarquia de indicadores, tabelas e filtros padronizados, estados de foco e identificação de inativos.
- TV Wall com identidade do hospital, cinco indicadores principais, gráfico diário, atividade recente, setores ordenados e destaques calculados a partir dos dados reais.
- Rotação de até seis setores por página (quatro em telas de televisão/desktop) a cada 12 segundos. Atualização de dados a cada 30 segundos, timeout de 15 segundos e retenção da última leitura em caso de falha, com aviso visível.
- Relógio em America/Sao_Paulo; série diária em UTC, identificada na tela e alinhada ao agrupamento da API. Controle de tela cheia e preferência por movimento reduzido.
- Sem metas institucionais inventadas ou dados de demonstração na aplicação. Dados de teste ficam somente no banco descartável da suíte.

## API e Swagger

Swagger UI servido localmente em `/api-docs`, sem CDN e sem liberar `unsafe-eval` ou scripts inline na CSP. Especificação OpenAPI 3.0.3 em `/openapi.json`; fonte em `src/docs/openapi.js`. O login funciona por cookie HttpOnly, obtido pelo fluxo normal. O Swagger inclui o cabeçalho CSRF necessário, e o servidor mantém todas as verificações de perfil e setor.

As 28 operações documentadas são:

| Área | Operações |
| --- | --- |
| Operação | `GET /api/vivo`, `GET /api/saude` |
| Pesquisa | `GET /api/perguntas`, `POST /api/avaliacoes`, `POST /api/avaliacoes/iniciar`, `PUT /api/avaliacoes/{token}/resposta`, `POST /api/avaliacoes/{token}/concluir` |
| Sessão | `POST /api/login`, `POST /api/logout`, `GET /api/me`, `POST /api/senha` |
| TV | `GET /api/tv`, `GET /api/admin/tv` |
| Avaliações | `GET /api/admin/avaliacoes`, `GET /api/admin/avaliacoes/paginas`, `GET /api/admin/andamento`, `PATCH /api/admin/avaliacoes/{id}/contato` |
| Auditoria | `GET /api/admin/auditoria` |
| Perguntas | `GET` e `PUT /api/admin/perguntas/{setor}` |
| Setores | `GET` e `POST /api/admin/setores`, `PATCH /api/admin/setores/{id}` |
| Relatórios | `GET /api/admin/resultado-perguntas`, `GET /api/admin/export.xlsx` |
| Equipe | `GET` e `POST /api/admin/usuarios`, `PATCH /api/admin/usuarios/{id}` |

Schemas, parâmetros, corpos, exemplos de formato, respostas, códigos HTTP, paginação e permissões estão descritos no contrato. Um teste compara a especificação com as rotas Express para detectar endpoints ausentes ou fictícios; outro valida o contrato e suas referências. O teste de navegador verifica a renderização das 28 operações com Helmet habilitado. A instalação segue a [documentação oficial do Swagger UI](https://swagger.io/docs/open-source-tools/swagger-ui/usage/installation/).

## Banco e migração

Única nova coluna: `avaliacoes.contato_ativo TINYINT(1) NOT NULL DEFAULT 1`. O schema inicial e a migração idempotente foram atualizados. Os campos `perguntas.ativa`, `setores.ativo` e `usuarios.ativo` já existiam e foram reaproveitados. Não foi introduzida exclusão de registros em rotas ou migrações.

Para instalações existentes, `npm run migrar` aplica a atualização com a conta de manutenção; em desenvolvimento, a política existente de migração na inicialização permanece. Não importar novamente o schema para atualizar uma instalação. A política de backup e a homologação de produção continuam institucionais.

A configuração local está marcada como `NODE_ENV=production`. Na validação automatizada de 02/12/2026, migrações e gravações foram executadas somente nos bancos descartáveis `fhdod_verify_*`. Em 03/12/2026, após autorização explícita do usuário para visualizar o site em localhost, a coluna `contato_ativo` foi adicionada ao banco configurado, com `DEFAULT 1`. A disponibilidade da coluna foi confirmada e a contagem de avaliações foi preservada. Não foram executadas outras migrações nessa atualização. O servidor local utiliza opções de desenvolvimento apenas no processo, com migração automática desativada e sem editar o `.env`.

## Validação

| Verificação | Resultado |
| --- | --- |
| Sintaxe (`npm run lint`) | Aprovada |
| Unidade (`npm run test:unit`) | 11 de 11 |
| API | 30 de 30 |
| Segurança e auditoria | 10 de 10 |
| Integração e volume | 7 de 7 |
| Swagger UI no Chrome | 1 de 1; 28 operações renderizadas |
| TV no Chrome | 1 de 1; HD, Full HD, tablet, celular e falha de conexão |
| Fluxos E2E completos | Aprovados; processo encerrado com código 0 |
| Auditoria npm | Nenhuma vulnerabilidade reportada |

O cenário de volume utilizou 20.001 avaliações e 220.011 respostas em banco descartável. Os testes da TV confirmaram 1920×1080 e 1366×768 sem rolagem nem sobreposição; em 768×900 e 360×900, a página permite rolagem vertical sem exceder a largura. Capturas ficam em `verification/screenshots/`, ignoradas pelo Git. As falhas encontradas durante o desenvolvimento foram corrigidas: DECIMAL como texto, consulta incompleta de perguntas no caminho legado de desativação, expectativa de auditoria ainda associada à exclusão física e dimensionamento mínimo das linhas da TV, que causava rolagem e sobreposição em Full HD. O teste da TV agora mede os limites internos dos cartões e a preservação da última leitura quando a conexão falha. Nenhum teste existente foi removido para obter aprovação.

A execução E2E final percorreu 22 perguntas de múltipla escolha em 11 setores, verificando seleção, desseleção e persistência no banco. Também aprovou desativação/reativação de perguntas com preservação do vínculo das respostas, painel, senhas, privacidade, pesquisa, QR geral/por setor/em lote, impressão A4 e TV em HD/Full HD. A verificação de exceções JavaScript no navegador terminou sem ocorrências. O Chrome utilizado não disponibilizou o decodificador nativo `BarcodeDetector`; os testes de QR verificaram URL, biblioteca local, dimensões, margem e impressão, sem afirmar decodificação física.

Artefatos locais da execução: [painel desktop](../../verification/screenshots/admin-desktop.png), [painel móvel](../../verification/screenshots/admin-mobile.png), [TV Full HD](../../verification/screenshots/tv-1920.png) e [TV HD](../../verification/screenshots/tv-1366.png).

## Pendências externas

O endereço real do Kanban não foi encontrado no repositório; o README contém um campo explicitamente pendente. Permanecem as homologações institucionais já registradas para privacidade/retenção, acessibilidade especializada, infraestrutura de produção e metas de atendimento. Esta alteração não publica o sistema nem inventa esses parâmetros.

## Arquivos da entrega

### Criados

- [docs/reports/2026-12-02-refatoracao.md](../../docs/reports/2026-12-02-refatoracao.md)
- [frontend/src/assets/styles/design-system.css](../../frontend/src/assets/styles/design-system.css)
- [frontend/src/components/ui/dashboard.js](../../frontend/src/components/ui/dashboard.js)
- [shared/metrics.js](../../shared/metrics.js)
- [src/docs/init.js](../../src/docs/init.js)
- [src/docs/openapi.js](../../src/docs/openapi.js)
- [src/docs/routes.js](../../src/docs/routes.js)
- [src/docs/ui.html](../../src/docs/ui.html)
- [tests/e2e/swagger.test.cjs](../../tests/e2e/swagger.test.cjs)
- [tests/e2e/tv-layout.test.cjs](../../tests/e2e/tv-layout.test.cjs)
- [tests/helpers/browser.cjs](../../tests/helpers/browser.cjs)
- [tests/unit/metrics.test.js](../../tests/unit/metrics.test.js)
- [tests/unit/openapi.test.js](../../tests/unit/openapi.test.js)
- [tests/unit/tv-render.test.js](../../tests/unit/tv-render.test.js)
- [tests/unit/tv.test.js](../../tests/unit/tv.test.js)

### Modificados

- [README.md](../../README.md)
- [database/schema.sql](../../database/schema.sql)
- [docs/README.md](../../docs/README.md)
- [docs/guides/implantacao.md](../../docs/guides/implantacao.md)
- [docs/reference/manual-detalhado.md](../../docs/reference/manual-detalhado.md)
- [docs/reports/README.md](../../docs/reports/README.md)
- [frontend/README.md](../../frontend/README.md)
- [frontend/index.html](../../frontend/index.html)
- [frontend/src/assets/styles/tv.css](../../frontend/src/assets/styles/tv.css)
- [frontend/src/pages/admin.html](../../frontend/src/pages/admin.html)
- [frontend/src/pages/admin.js](../../frontend/src/pages/admin.js)
- [frontend/src/pages/privacidade.html](../../frontend/src/pages/privacidade.html)
- [frontend/src/pages/qr.html](../../frontend/src/pages/qr.html)
- [frontend/src/pages/tv.html](../../frontend/src/pages/tv.html)
- [frontend/src/pages/tv.js](../../frontend/src/pages/tv.js)
- [package-lock.json](../../package-lock.json)
- [package.json](../../package.json)
- [scripts/checks/verificar-sintaxe.js](../../scripts/checks/verificar-sintaxe.js)
- [src/app.js](../../src/app.js)
- [src/controller/admin.js](../../src/controller/admin.js)
- [src/controller/public.js](../../src/controller/public.js)
- [src/db/index.js](../../src/db/index.js)
- [src/db/migracao.js](../../src/db/migracao.js)
- [src/model/avaliacoes.js](../../src/model/avaliacoes.js)
- [src/routes/admin.js](../../src/routes/admin.js)
- [src/routes/pages.js](../../src/routes/pages.js)
- [src/services/avaliacoes.js](../../src/services/avaliacoes.js)
- [tests/README.md](../../tests/README.md)
- [tests/api/api.test.js](../../tests/api/api.test.js)
- [tests/e2e/painel.test.cjs](../../tests/e2e/painel.test.cjs)
- [tests/security/seguranca.test.js](../../tests/security/seguranca.test.js)
- [tests/unit/estrutura.test.js](../../tests/unit/estrutura.test.js)
