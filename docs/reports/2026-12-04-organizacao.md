# Organização e validação — 04/12/2026

## Estrutura

- Backend em `src/`, com configurações, rotas, controllers, serviços, model, validações, banco e documentação OpenAPI separados por responsabilidade.
- Frontend em `frontend/`, com páginas, componentes, serviços HTTP, utilitários, estilos e recursos públicos.
- Cálculos reutilizados pelo navegador e pelo servidor em `shared/metrics.js`.
- Migrações e criação de gerente acessíveis pelos comandos npm de `scripts/database/`.
- Testes separados em `unit/`, `api/`, `security/`, `integration/` e `e2e/`; infraestrutura de navegador em `tests/helpers/`.
- O teste de NPS, que usa API e navegador, foi movido para `tests/e2e/nps.test.cjs`; comando npm e suíte completa foram atualizados.
- As instruções das pastas reservadas `hooks/`, `context/`, `store/` e `routes/` foram reunidas em [frontend.md](../development/frontend.md). Não havia código executável nessas pastas.
- A pasta vazia `backend/` foi retirada. O ponto de entrada continua sendo `src/server.js`.

## Alterações funcionais incluídas

A entrega reúne a desativação e reativação de registros, preservação do histórico, sistema de design, documentação Swagger/OpenAPI e TV Wall reformulado descritos no [relatório anterior](2026-12-02-refatoracao.md).

Também inclui as correções posteriores: contraste do login, avaliação de recomendação com onze rostos (0–10), validação e cálculo da nota zero e disposição dos destaques da TV abaixo dos dados em janelas baixas. A migração de NPS amplia a restrição existente e preserva as notas anteriores.

## Verificações desta rodada

| Comando | Resultado |
| --- | --- |
| `npm run lint` | Aprovado |
| `npm run test:unit` | 11 testes aprovados |
| `npm run test:nps` | Migração, API, nota zero e onze rostos aprovados em banco descartável |
| Teste de login | Temas claro/escuro e responsividade aprovados |
| Teste de Swagger | 28 operações renderizadas no Chrome |
| `npm run test:tv` | Sete tamanhos de janela, limites dos cartões e perda de conexão aprovados |

A suíte completa permanece no CI e inclui os testes específicos de navegador. Os resultados de API, segurança, volume e navegação da execução completa anterior estão registrados no relatório de 02/12/2026; esta rodada verificou os caminhos reorganizados e as correções posteriores com os testes direcionados acima.

## Publicação e configuração

O repositório de destino é `RafisXs/fhdod`, na branch `main`. `.env`, dependências, backups, perfis de navegador e capturas locais são ignorados pelo Git. A revisão dos arquivos candidatos não encontrou valores secretos do ambiente nem marcadores de chaves privadas.

O endereço do Kanban continua pendente no README, aguardando o link real da equipe. Instalações que ainda não receberam as mudanças de banco devem executar `npm run migrar` com a conta de manutenção antes de iniciar a nova versão, conforme o guia de implantação. As migrações de contato e NPS já foram aplicadas ao banco usado pelo localhost, conforme a autorização registrada na conversa.
