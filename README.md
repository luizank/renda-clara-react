# Renda Clara

Aplicação de educação financeira para simular investimentos e comparar cenários. O projeto foi migrado de JavaScript puro para React, mantendo as funcionalidades centrais da versão anterior.

## Funcionalidades

- Simulação de juros compostos com aportes mensais e gráfico de evolução.
- Consulta das taxas Selic e CDI no Banco Central do Brasil.
- Cotações, busca e histórico de ações pela API brapi.dev.
- Calculadoras de aposentadoria, pagamento à vista ou parcelado, financiamento ou aluguel e metas de patrimônio.

## Tecnologias e organização

- React e Vite.
- Telas e elementos reutilizáveis organizados em componentes.
- Estado React para formulários e resultados; efeitos para navegação e carregamento de dados.
- Integrações HTTP isoladas em `src/services/`, com operações assíncronas, tratamento de erros e cancelamento de requisições.
- Navegação entre as telas por hash.

| Aspecto     | JavaScript puro                            | React                                       |
| ----------- | ------------------------------------------ | ------------------------------------------- |
| Interface   | Seletores DOM e atualizações imperativas   | Componentes e renderização JSX              |
| Formulários | Eventos e atualização direta dos elementos | Estado React e eventos declarativos         |
| Gráficos    | Desenho direto em `canvas`                 | SVG renderizado como componente             |
| APIs        | Requisições junto à lógica da interface    | Serviços separados e operações assíncronas  |
| Navegação   | `hashchange` e elementos ocultos           | Hash sincronizado com o estado da aplicação |

## Desenvolvimento

Requisitos: Node.js 20.19+ ou 22.12+ e npm.

```sh
npm ci
npm run dev
```

## Testes e build

```sh
npm test
npm run lint
npm run build
```

As consultas ao Banco Central e à brapi.dev precisam de conexão com a internet e dependem da disponibilidade dessas APIs. As simulações são educativas e não constituem recomendação financeira.

## Publicação no GitHub Pages

O mesmo está publicado no pages do GitHub e pode ser acessado através do link:

`https://luizank.github.io/renda-clara-react/`
