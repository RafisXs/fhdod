# Organização do frontend

A interface utiliza HTML, CSS e JavaScript nativo. Os HTMLs carregam seus scripts em ordem; o Express entrega as páginas e a API na mesma origem.

| Caminho | Conteúdo |
| --- | --- |
| `frontend/index.html` | Entrada da pesquisa. |
| `frontend/src/main.js` e `App.js` | Inicialização da pesquisa. |
| `frontend/src/pages/` | Páginas e comportamento da pesquisa, administração, TV, QR e privacidade. |
| `frontend/src/components/common/` | Rostos da avaliação. |
| `frontend/src/components/layout/` | Renderização, foco e elementos compartilhados. |
| `frontend/src/components/ui/` | Campos, seletores, indicadores e estados vazios reutilizáveis. |
| `frontend/src/services/` | Cliente HTTP da API. |
| `frontend/src/utils/` | Formatação e escape de texto. |
| `frontend/src/assets/styles/` | Sistema de design e estilos de cada tela. |
| `frontend/src/assets/vendor/` | Biblioteca QR com sua licença preservada. |
| `frontend/public/` | Imagens e ícones. |
| `shared/metrics.js` | Cálculos compartilhados com o servidor. |

O roteamento HTTP está em `src/routes/pages.js`. Os endereços são `/`, `/admin`, `/qr.html`, `/tv.html` e `/privacidade.html`.

Na area restrita, frontend/src/pages/admin.js monta a navegacao lateral conforme o perfil carregado pela API; as rotas continuam protegidas no backend. frontend/src/assets/styles/admin-sidebar.css concentra o menu responsivo, o estado recolhido e a previa do formulario. O editor consulta e grava versoes das perguntas na tabela de auditoria existente, sem criar tabela nem alterar o schema MySQL.

## Estado e comportamentos reutilizáveis

Atualmente o estado pertence a cada página. Comportamentos reutilizáveis devem ser funções JavaScript simples; estado compartilhado deve ser organizado em módulos pequenos quando houver uma necessidade concreta. Não há dependência de React ou biblioteca de gerenciamento de estado.

As antigas pastas `hooks/`, `context/`, `store/` e `routes/` continham somente instruções de organização, reunidas neste guia. Módulos executáveis devem ser colocados na pasta correspondente à responsabilidade real.

## Verificações

`npm run test:unit` verifica utilitários e cálculos. Os testes em `tests/e2e/` exercitam as telas no Chrome. `npm run test:nps` cobre os onze rostos (0–10), API e migração em banco descartável; `npm run test:tv` verifica a disposição dos dados em telas grandes, celulares e janelas baixas. A suíte completa é executada por `npm run test:painel`.
