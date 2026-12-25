# Catálogo CDNJS

Explorador de bibliotecas front-end desenvolvido com **Vue 3.5.48** (`<script setup lang="ts">`, Composition API) consumindo a **CDNJS API** (pública e sem chave), com busca com debounce, filtros por licença e palavra-chave, gerador de tags `<script>` e `<link>` com SRI em um clique e stacks de projeto persistidas em `localStorage`.

![Captura de tela do Catálogo CDNJS](docs/screenshot.png)

## Funcionalidades

- **Busca com debounce (300 ms)**: pesquisa em tempo real na CDNJS API (iniciando com `chart` em destaque) e chips rápidos de pacotes populares (*chart*, *bootstrap*, *three*, *lodash*, *gsap*, *axios*).
- **Filtros por licença e palavra-chave**: refine os resultados carregados por licença (ex.: MIT, Apache-2.0) ou clicando em qualquer tag `#keyword` dos cartões.
- **Modal de detalhes e gerador de tags HTML**: consulta `/libraries/{name}` para listar versões recentes e arquivos da versão atual, gerando automaticamente tags `<script>` ou `<link>` com `integrity` (SRI) e botão de cópia em um clique.
- **Stacks de Projeto salvas**: crie múltiplas stacks personalizadas, adicione ou remova bibliotecas e copie todas as tags da stack de uma vez, com persistência em `localStorage`.
- **Estados completos de interface**: skeleton de carregamento, tratamento de erro com botão de nova tentativa e estado vazio com limpeza rápida de filtros.

## API pública consumida

- **CDNJS API** — `https://api.cdnjs.com/libraries` e `https://api.cdnjs.com/libraries/{name}` (pública, gratuita e sem chave de API).

## Stack técnica

- **Vue 3.5.48** (`<script setup lang="ts">`, Composition API)
- **TypeScript** (modo estrito + `vue-tsc`)
- **Vite 7** + `@vitejs/plugin-vue`
- **Vitest + @vue/test-utils + jsdom** (com `fetch` mockado em todos os testes)
- **oxlint**
- **GitHub Actions** (CI em Node 22)

## Estrutura de pastas

```text
src/
├── components/
│   ├── LibraryCard.vue        # Cartão de biblioteca com versão, licença e keywords
│   └── LibraryDetailModal.vue # Modal de versões, arquivos e gerador de tags HTML
├── composables/
│   └── useProjectStacks.ts    # Gerenciamento e persistência de stacks em localStorage
├── services/
│   └── cdnjsApi.ts            # Cliente tipado para a CDNJS API
├── types/
│   └── cdn.ts                 # Interfaces TypeScript e buscas sugeridas
├── utils/
│   └── tagGenerator.ts        # Gerador de URLs e tags <script>/<link> com SRI
├── App.vue
├── main.ts
└── style.css
```

## Como executar localmente

```bash
# Instalar dependências
npm install

# Servidor de desenvolvimento
npm run dev

# Lint (oxlint)
npm run lint

# Testes unitários e de componente (Vitest)
npm test

# Verificação de tipos e build de produção
npm run build
```
