# Testes

Execute os comandos na raiz do repositório. Os testes estão separados por finalidade:

| Pasta | Entrada | Execução |
| --- | --- | --- |
| `api/` | `api.test.js` | `npm test`, contra servidor de teste já preparado. |
| `security/` | `seguranca.test.js` | `npm run test:seguranca`, somente no banco temporário autorizado. |
| `e2e/` | `painel.test.cjs` | `npm run test:painel`, prepara e executa toda a validação. |
| `e2e/` | `nps.test.cjs` | `npm run test:nps`, onze rostos e API em banco descartável. |
| `e2e/` | `login.test.cjs` | `node --test tests/e2e/login.test.cjs`, contraste e responsividade do login sem banco. |
| `e2e/` | `swagger.test.cjs` | `npm run test:swagger`, renderiza a documentação no Chrome sem banco. |
| `e2e/` | `tv-layout.test.cjs` | `npm run test:tv`, verifica resolução, sobreposição e falha de conexão sem banco. |
| `unit/` | `ambiente.test.js` | `npm run test:unit`, valida configuração sem banco. |
| `integration/` | `relatorios.test.js` | `npm run test:volume`, executado pela suíte completa em banco temporário. |

Os testes unitários também validam percentuais, médias com valores DECIMAL em texto, entradas inválidas, cobertura/validade OpenAPI e os recursos do Swagger. A suíte de API verifica desativação e reativação de perguntas e contatos, preservação dos IDs e recuperação do telefone original. Os testes E2E exercitam os botões reais e os estados inativos.

Os testes isolados de TV e Swagger substituem o acesso ao pool por fixtures ou por uma função que recusa consultas: não leem nem gravam o MySQL. A TV é medida em 1920×1080, 1366×768, 768×900 e 360×900; a verificação inclui os limites internos dos cartões, além das dimensões da página. Os dois testes fazem parte de `test:painel` e, portanto, da validação existente no CI.

## Suíte completa

```sh
npm run test:painel
```

Requer MySQL 8, Node.js 22+ com `WebSocket` global e Chrome/Chromium. O Chrome utiliza o caminho padrão `C:/Program Files/Google/Chrome/Application/chrome.exe`; defina `CHROME_PATH` para outro executável. A conexão utiliza as variáveis `DB_HOST`, `DB_PORT`, `DB_USER` e `DB_PASSWORD` do ambiente ou `.env`.

A suíte cria um banco `fhdod_verify_<identificador>`, importa o schema, verifica migrações e cria contas próprias. Inicia seu servidor em porta livre, executa API, segurança e integração/volume e exercita as telas pelo navegador. O cenário de volume cria 20.001 avaliações e 220.011 respostas em setor exclusivo, valida paginação, totais e Excel e remove esses dados antes dos testes de navegador. Uma amostra separada mede 100 consultas de saúde com concorrência 10; não substitui teste de carga no destino. O banco temporário é removido ao finalizar; uma interrupção abrupta pode deixar um banco residual. São necessárias permissões de criação/remoção desse banco e de triggers apenas para os testes.

As capturas ficam em `verification/screenshots/`; os perfis do Chrome ficam em `verification/browser/`. Esses arquivos são locais e ignorados pelo Git. O navegador de teste usa `--no-sandbox` e não deve ser utilizado para navegação comum.

Os testes isolados de API e segurança alteram dados. Não configure `BASE_URL` nem credenciais de teste para uma instalação operacional. A suíte de segurança recusa nomes de banco fora do padrão temporário.

## Verificação sintática

```sh
npm run lint
```

Verifica os JavaScript próprios em `src/`, `frontend/src/`, `scripts/` e `tests/`. A biblioteca de terceiros em `vendor/` é preservada e não é modificada por essa verificação.

Teste isolado da navegacao administrativa usa respostas simuladas e nao acessa MySQL. Execute o comando test:admin-nav com npm. Ele verifica os itens do menu por perfil, a previa do formulario, o historico de versoes e o menu em telas pequenas.
