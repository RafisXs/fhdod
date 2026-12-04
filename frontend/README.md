# Frontend FHDOD

Interface em HTML, CSS e JavaScript nativo. `public/` contém imagens e ícones; `src/` contém páginas, componentes, estilos, serviços HTTP e utilitários. A organização dos módulos está descrita em [frontend.md](../docs/development/frontend.md).

Execute `npm ci` e `npm start` na raiz do repositório. O backend serve as telas e a API na mesma origem, com a porta definida em `.env`. `npm run dev` inicia o backend com reinício automático.

A pesquisa começa em `index.html` e `src/main.js`. As demais telas estão em `src/pages/`. A estrutura detalhada está em [estrutura.md](../docs/development/estrutura.md).

O sistema de design compartilhado está em `src/assets/styles/design-system.css`, com tokens de cores, espaços, tipografia, bordas, estados de foco e componentes CSS responsivos. `src/components/ui/dashboard.js` fornece cards de indicadores, estados vazios e etiquetas com escape de conteúdo. O painel e a TV reutilizam esses componentes; campos e seletores mantêm seus componentes existentes. `../shared/metrics.js` centraliza números, médias e percentuais para o frontend e o backend.

A TV alterna grupos de até seis setores (quatro em telas de televisão/desktop) a cada 12 segundos, atualiza dados a cada 30 segundos e preserva o último resultado se a conexão falhar. O relógio utiliza America/Sao_Paulo; o gráfico diário segue o agrupamento UTC da API, identificado na tela.
