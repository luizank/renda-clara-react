# Renda Clara — React

Aplicação de educação financeira migrada de JavaScript puro para React. A interface é organizada em componentes e mantém a calculadora de juros compostos, consulta de Selic/CDI no Banco Central, cotações e histórico de ações pela brapi.dev e quatro calculadoras financeiras.

## Requisitos

- Node.js 20.19+ ou 22.12+
- npm

## Desenvolvimento

```sh
npm install
npm run dev
```

## Verificações e build

```sh
npm run lint
npm test
npm run build
```

As consultas ao Banco Central e à brapi.dev dependem de conexão com a internet e da disponibilidade das APIs. As simulações são educativas e não constituem recomendação financeira.

## Migração da versão JavaScript puro

Na versão anterior, `script.js` selecionava elementos e atualizava a interface diretamente pelo DOM. Nesta versão, telas e elementos reutilizáveis são componentes React; formulários e resultados são derivados de estado, e gráficos são renderizados declarativamente. As consultas externas foram separadas em `src/services/`, com tratamento assíncrono, erros e cancelamento de requisições. As principais funcionalidades foram mantidas: juros compostos, taxa do Banco Central, cotações e histórico de ações e as quatro calculadoras financeiras.

| Aspecto | JavaScript puro | React |
| --- | --- | --- |
| Interface | Seletores DOM, `textContent` e elementos criados manualmente | Componentes, props e renderização JSX |
| Formulários e resultados | Eventos ligados aos elementos e atualizações imperativas | Estado React, eventos e resultados derivados do estado |
| Gráficos | Desenho direto em `canvas` | SVG renderizado como componente |
| APIs | Requisições misturadas com manipulação de tela | Serviços separados, `async/await`, erros e cancelamento |
| Navegação | `hashchange` e alternância de elementos ocultos | Hash sincronizado com estado React e telas renderizadas condicionalmente |

## Publicação

`npm run build` gera a versão de produção em `dist/`. A aplicação ainda precisa ser publicada em um serviço de hospedagem e ter a URL adicionada aqui; o destino de deploy não foi definido neste repositório.
