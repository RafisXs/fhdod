# Avaliação do Atendimento — FHDOD

Sistema de pesquisa de satisfação da Fundação Hospitalar Dr. Oswaldo Diesel, com avaliação por setor, painel de gestão, contatos autorizados, indicadores para TV e cartazes com QR Code.

Backend em Node.js/Express e MySQL; frontend em HTML, CSS e JavaScript, servido pela própria aplicação, sem etapa de build.

O objetivo é coletar a experiência dos pacientes por setor e oferecer à gestão indicadores e acompanhamento, preservando consentimentos, permissões e histórico.

## Links do projeto

- [Aplicação web](https://fhdod.onrender.com/).
- [Código-fonte no GitHub](https://github.com/RafisXs/fhdod).
- [Design no Figma](https://www.figma.com/design/q8ar804yb4FYO5lRQFgksf/Sem-t%C3%ADtulo?node-id=0-1).
- **Quadro Kanban: PENDENTE — inserir aqui o endereço real do quadro da equipe.** A busca no repositório não encontrou um link publicado.
- Documentação interativa da API: `/api-docs`; especificação OpenAPI: `/openapi.json`, no mesmo servidor da aplicação.

## Tecnologias e interface

JavaScript nativo, HTML e CSS no navegador; Node.js e Express 5 no servidor; MySQL 8 relacional com `mysql2/promise`. Autenticação em cookie HttpOnly/JWT, bcrypt, Helmet, Rate Limit e autorização por perfil/setor. Swagger UI é servido localmente, sem CDN; OpenAPI 3.0.3 descreve as 28 operações HTTP existentes da API.

O sistema de design fica em `frontend/src/assets/styles/design-system.css`; componentes compartilhados em `frontend/src/components/ui/dashboard.js`; cálculos numéricos compartilhados entre navegador e servidor em `shared/metrics.js`. A TV usa um layout próprio para grandes telas, com cards, gráfico, atividade recente e setores em páginas de até seis (quatro em telas de televisão/desktop), alternadas a cada 12 segundos. Os dados são atualizados a cada 30 segundos; falhas ficam visíveis e a última atualização é preservada. Nenhum dado pessoal é incluído na TV.

## Documentação interativa da API

Com a aplicação iniciada, abra `http://localhost:3000/api-docs` (substitua 3000 pelo `PORT` do seu `.env`). Baixe o contrato por `http://localhost:3000/openapi.json`. O contrato-fonte fica em `src/docs/openapi.js` e possui teste de validação e de cobertura das rotas para impedir divergências silenciosas.

Para testar operações administrativas, faça login normalmente no painel ou execute `POST /api/login` no Swagger. O navegador conserva o cookie HttpOnly e o envia nas próximas chamadas; não é necessário copiar tokens. O Swagger adiciona o cabeçalho `X-Requested-With: fhdod` nas requisições. As permissões e a troca obrigatória da senha provisória continuam valendo. Os exemplos documentam formatos; não representam dados do hospital. Operações de escrita do Swagger alteram o banco configurado.

## Desativação, histórico e migração

Perguntas, setores, contas e contatos são desativados, preservando registros e relacionamentos. As listas administrativas ocultam inativos por padrão e oferecem controles para exibi-los e reativá-los. A recomendação NPS permanece obrigatória; até 30 perguntas podem estar ativas por setor (até 450 registros preservados, incluindo inativos). Desativar uma pergunta exige salvar as alterações. Setores desativados saem da pesquisa e da TV; avaliações anteriores continuam nos relatórios históricos.

Contatos usam a coluna `avaliacoes.contato_ativo`, adicionada com `DEFAULT 1` por migração idempotente em `src/db/migracao.js`. Desativar oculta o telefone nas listagens principais, preservando telefone, consentimento e avaliação; reativar recupera sua disponibilidade. O perfil visualizador continua sem acesso a telefone, observações ou disponibilidade de contatos. Os campos legados `remover` e `apagar` são compatíveis, mas passam a desativar. Essa ação é reversível; não constitui anonimização ou atendimento de pedido de eliminação de dados pessoais.

Em banco existente, execute `npm run migrar` com a conta de manutenção antes de iniciar a nova versão em produção. Faça backup conforme a rotina da instituição. Não recrie o schema para atualizar. A migração desta versão apenas adiciona a coluna e preserva os dados; registros excluídos por versões anteriores não podem ser recuperados sem backup.

## Estrutura do projeto

```text
fhdod/
├── src/                         # Backend Node.js/Express
│   ├── config/                  # Carregamento do ambiente
│   ├── controller/              # Tratamento das requisições HTTP
│   ├── db/                      # Pool MySQL e migrações
│   ├── docs/                    # OpenAPI, Swagger UI e rotas da documentação
│   ├── middleware/              # Autenticação, permissões e limites
│   ├── model/                   # Consultas de avaliações
│   ├── routes/                  # Rotas da API e páginas públicas
│   ├── services/                # Regras de negócio e segurança
│   ├── validations/             # Validação do ambiente e respostas
│   ├── utils/                   # Constantes e funções auxiliares
│   ├── uploads/                 # Reserva privada para uploads
│   ├── app.js                   # Configuração do Express
│   └── server.js                # Inicialização e encerramento
├── frontend/                    # Interface HTML, CSS e JavaScript
│   ├── public/                  # Imagens e ícones
│   ├── src/                     # Páginas, componentes e estilos
│   ├── index.html
│   └── package.json
├── certs/                       # Certificado CA público do MySQL
├── database/schema.sql          # Esquema inicial
├── shared/metrics.js             # Cálculos seguros compartilhados
├── scripts/                     # Administração e verificações
├── tests/                       # Unidade, API, segurança e navegador
├── docs/                        # Documentação e implantação
├── .env.example                 # Modelo sem credenciais reais
├── package.json                 # Comandos e dependências do servidor
└── package-lock.json            # Versões das dependências
```

O repositório tem o backend diretamente em `src/` e a interface em `frontend/`. Os comandos npm são executados na raiz.

Arquivos locais gerados ficam em `verification/`: capturas em `screenshots/`, perfis temporários em `browser/` e evidências antigas em `archive/`. Essa pasta, o `.env` real, backups e `node_modules/` são ignorados pelo Git.

## Instalação

Requisitos: Node.js 18+ e MySQL 8+. Para executar toda a suíte de navegador, utilize Node.js 22+ com `WebSocket` global e Chrome/Chromium instalado. A última validação utilizou Node.js 24.14.1 no Windows.

Dentro da raiz do repositório:

```sh
npm ci
```

Crie `.env` a partir de [.env.example](.env.example):

```powershell
# PowerShell
Copy-Item .env.example .env
```

```sh
# Linux/macOS
cp .env.example .env
```

Preencha `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` e `DB_PASSWORD` com os dados do MySQL. Defina `JWT_SECRET` com um segredo aleatório de pelo menos 24 caracteres; o texto do exemplo não é aceito. Mantenha `COOKIE_SECURE=false` apenas no desenvolvimento por HTTP.

Para a primeira instalação, execute [database/schema.sql](database/schema.sql) no MySQL Workbench. Em um terminal que suporte redirecionamento de entrada:

```sh
mysql -u root -p < database/schema.sql
```

O schema cria o banco `hospital_experiencia`; mantenha `DB_NAME` alinhado com esse nome ou adapte o script antes da instalação.

Depois, crie a conta inicial e inicie o sistema:

```sh
npm run criar-gerente
npm start
```

No primeiro acesso, a conta precisa trocar a senha provisória. Em instalações existentes, utilize `npm run migrar` para atualizar o banco. Em desenvolvimento, o servidor também verifica migrações ao iniciar; em produção elas ficam desabilitadas por padrão para permitir conta de operação sem permissões DDL. Faça backup antes de atualizar.

No PowerShell, use `npm.cmd` se a política local bloquear `npm.ps1`. Execute os comandos na raiz do repositório.

## Acesso às telas

| Tela | Endereço local padrão |
| --- | --- |
| Pesquisa | `http://localhost:3000/` |
| Pesquisa de um setor | `http://localhost:3000/?setor=rx` |
| Painel da equipe | `http://localhost:3000/admin` |
| QR Code geral | `http://localhost:3000/qr.html?geral=1` |
| TV de indicadores | `http://localhost:3000/tv.html` |
| Aviso de privacidade | `http://localhost:3000/privacidade.html` |

Use a porta configurada em `PORT`, caso seja diferente de 3000. Os caminhos públicos permanecem os mesmos após a separação entre `frontend/` e `src/`.

## Funcionalidades e perfis

- Pesquisa por setor, com até 30 perguntas, notas de satisfação, recomendação de 0 a 10 e alternativas de múltipla escolha.
- Aceite de privacidade antes da primeira resposta. Sem marcar a caixa em 30 segundos, a tela retorna à escolha de setor. As respostas são salvas em rascunho; apenas avaliações concluídas entram nos indicadores.
- Telefone opcional para avaliações que exigem atenção, com autorização de contato separada.
- Painel com filtros, gráficos, acompanhamento ao vivo, contatos, Excel e impressão.
- Cartazes QR geral, por setor ou em lote, com download SVG/PNG e impressão A4.
- TV com dados agregados, sem telefones ou observações de contato.

| Perfil | Acesso |
| --- | --- |
| Gerente | Todos os setores, contas, perguntas, contatos e auditoria. |
| Administrador | Resultados, contatos e perguntas do seu setor; gerencia visualizadores desse setor. |
| Visualizador | Consulta de resultados no escopo atribuído, sem telefones e sem alterações. |

## Comandos e testes

| Comando | Finalidade |
| --- | --- |
| `npm start` | Iniciar a aplicação. |
| `npm run dev` | Iniciar com reinício após alterações. |
| `npm run migrar` | Atualizar o esquema do banco configurado. |
| `npm run criar-gerente` | Criar ou redefinir a conta de gerente. |
| `npm run lint` | Conferir sintaxe do código, scripts e testes. |
| `npm run test:painel` | Executar API, segurança e navegador em banco temporário isolado. |
| `npm test` | Executar API contra servidor de teste previamente configurado. |
| `npm run test:seguranca` | Executar segurança no banco temporário permitido pela suíte. |
| `npm run test:unit` | Validar configurações de produção sem acessar o banco. |
| `npm run test:swagger` | Conferir as 28 operações renderizadas pelo Swagger no Chrome, sem banco. |
| `npm run test:tv` | Verificar TV em HD, Full HD, tablet e celular, incluindo falha de conexão, sem banco. |
| `npm run test:volume` | Executar cenários de volume no banco temporário preparado pela suíte. |
| `npm run monitorar -- https://SEU-DOMINIO` | Verificar disponibilidade do processo e do banco. |

A suíte completa cria e remove um banco `fhdod_verify_<identificador>`, inicia um servidor próprio em porta livre e gera capturas em `verification/screenshots/`. O usuário MySQL utilizado nos testes precisa de permissão para criar e remover o banco e criar triggers de teste. Os comandos isolados de API e segurança gravam dados: utilize a suíte completa e consulte [tests/README.md](tests/README.md).

O Chrome é localizado no caminho padrão do Windows. Para outro caminho, defina `CHROME_PATH` no ambiente ou no `.env`. O perfil de teste usa `--no-sandbox` apenas na execução automatizada e não deve ser usado para navegação comum.

Validação de 24/11/2026: **30 testes da API, 10 verificações de segurança, 7 de integração/volume e 5 testes unitários aprovados**, além dos fluxos de navegador. O cenário de volume utiliza 20.001 avaliações e 220.011 respostas em banco descartável. A [preparação para produção](docs/guides/entrada-em-producao.md) descreve as melhorias e os critérios de liberação.

O workflow em `.github/workflows/validacao.yml` executa sintaxe, testes, auditoria npm, MySQL isolado e Chrome a cada push nas branches configuradas e em pull requests. O Dependabot está configurado para revisar npm e Actions semanalmente; sua ativação depende da configuração estar na branch padrão do GitHub.

## Documentação e operação

- [Índice da documentação](docs/README.md).
- [Manual detalhado: funcionalidades, configuração, API e indicadores](docs/reference/manual-detalhado.md).
- [Briefing, públicos e rastreabilidade dos requisitos](docs/reference/briefing-e-requisitos.md).
- [Decisões arquiteturais e justificativa do SGBD/backend](docs/reference/decisoes-arquiteturais.md).
- [Plano de negócio, precificação e estratégia de escala](docs/reference/plano-de-negocio.md).
- [Oficialização da parceria e isenção da FHDOD](docs/reference/oficializacao-parceria-fhdod.md).
- [Implantação, HTTPS, serviço e backup](docs/guides/implantacao.md).
- [Preparação para uso institucional e critérios de liberação](docs/guides/entrada-em-producao.md).
- [Estrutura, responsabilidades das pastas e arquivos movidos](docs/development/estrutura.md).
- [Pendências e validações institucionais](docs/development/pendencias.md).
- [Relatórios de revisão e testes](docs/reports/README.md).
- [Avaliação acadêmica pelos cinco critérios](docs/reports/2026-11-24-avaliacao-academica.md).

Os antigos cortes em 5.000 avaliações no painel, 20.000 no Excel e 200.000 respostas por pergunta foram removidos. O painel carrega páginas de 500 registros, o Excel é escrito em lotes e o resultado por pergunta é agregado no MySQL. Parte dos gráficos ainda usa a base completa no navegador, então memória e tempo de carregamento devem ser homologados para o volume esperado. HTTPS, domínio real, restauração de backup e leitura física dos cartazes precisam ser validados no destino. MFA ainda está pendente. Texto de privacidade e política de retenção dependem da aprovação dos responsáveis do hospital.

## Créditos e licença

Identificação institucional: Fundação Hospitalar Dr. Oswaldo Diesel, Três Coroas — RS. O projeto está marcado como `UNLICENSED`; a publicação do código não concede licença de uso. A biblioteca local de QR Code mantém seu aviso de licença próprio em [frontend/src/assets/vendor/qrcode.js](frontend/src/assets/vendor/qrcode.js).

A recomendação com rostos utiliza notas de **0 a 10**. Em bancos anteriores, `npm run migrar` amplia a restrição `ck_avaliacoes_nps` e atualiza os enunciados padrão, preservando notas e respostas históricas. O comando `npm run test:nps` verifica migração idempotente, envio completo, rascunho, conclusão, cálculo NPS e seleção do zero em navegador real, usando banco descartável.
