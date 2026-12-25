<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { CdnLibraryDetail, CdnLibrarySummary } from './types/cdn';
import { QUICK_QUERIES } from './types/cdn';
import { fetchLibraryDetail, searchLibraries } from './services/cdnjsApi';
import { generateStackBundleTags } from './utils/tagGenerator';
import { useProjectStacks } from './composables/useProjectStacks';
import LibraryCard from './components/LibraryCard.vue';
import LibraryDetailModal from './components/LibraryDetailModal.vue';

const {
  stacks,
  activeStackId,
  totalSavedLibraries,
  createStack,
  deleteStack,
  isLibraryInActiveStack,
  toggleLibraryInActiveStack,
  removeLibraryFromStack,
} = useProjectStacks();

const activeTab = ref<'explore' | 'stacks'>('explore');
const searchQuery = ref('chart');
const selectedLicense = ref('ALL');
const selectedKeyword = ref('');

const libraries = ref<CdnLibrarySummary[]>([]);
const loading = ref(false);
const errorMessage = ref<string | null>(null);

const modalOpen = ref(false);
const modalLoading = ref(false);
const modalError = ref<string | null>(null);
const selectedDetail = ref<CdnLibraryDetail | null>(null);

const newStackName = ref('');
const copiedStackId = ref<string | null>(null);

let debounceTimer: ReturnType<typeof setTimeout> | null = null;

const availableLicenses = computed(() => {
  const set = new Set<string>();
  for (const lib of libraries.value) {
    if (lib.license && lib.license !== 'Não informada') {
      set.add(lib.license);
    }
  }
  return ['ALL', ...Array.from(set).sort()];
});

const filteredLibraries = computed(() => {
  return libraries.value.filter((lib) => {
    const matchesLicense =
      selectedLicense.value === 'ALL' || lib.license === selectedLicense.value;
    const matchesKeyword =
      !selectedKeyword.value ||
      lib.keywords.some((k) => k.toLowerCase() === selectedKeyword.value.toLowerCase());
    return matchesLicense && matchesKeyword;
  });
});

async function loadLibraries(query = searchQuery.value) {
  loading.value = true;
  errorMessage.value = null;
  try {
    libraries.value = await searchLibraries(query.trim() || 'chart', 24);
  } catch {
    libraries.value = [];
    errorMessage.value =
      'Não foi possível consultar a CDNJS API. Verifique sua conexão e tente novamente.';
  } finally {
    loading.value = false;
  }
}

watch(searchQuery, (nextVal) => {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    selectedLicense.value = 'ALL';
    selectedKeyword.value = '';
    void loadLibraries(nextVal);
  }, 300);
});

onMounted(() => {
  void loadLibraries(searchQuery.value);
});

onBeforeUnmount(() => {
  if (debounceTimer) clearTimeout(debounceTimer);
});

function applyQuickQuery(term: string) {
  activeTab.value = 'explore';
  if (debounceTimer) clearTimeout(debounceTimer);
  searchQuery.value = term;
  selectedLicense.value = 'ALL';
  selectedKeyword.value = '';
  void loadLibraries(term);
}

function resetFilters() {
  selectedLicense.value = 'ALL';
  selectedKeyword.value = '';
  searchQuery.value = 'chart';
  void loadLibraries('chart');
}

async function openDetail(lib: CdnLibrarySummary) {
  modalOpen.value = true;
  modalLoading.value = true;
  modalError.value = null;
  selectedDetail.value = null;
  try {
    selectedDetail.value = await fetchLibraryDetail(lib.name);
  } catch {
    modalError.value = `Não foi possível carregar os arquivos e versões de "${lib.name}".`;
  } finally {
    modalLoading.value = false;
  }
}

function closeModal() {
  modalOpen.value = false;
  selectedDetail.value = null;
  modalError.value = null;
}

function handleCreateStack() {
  if (!newStackName.value.trim()) return;
  createStack(newStackName.value);
  newStackName.value = '';
}

async function copyStackBundle(stackId: string) {
  const stack = stacks.value.find((s) => s.id === stackId);
  if (!stack || stack.libraries.length === 0) return;
  const html = generateStackBundleTags(stack.libraries);
  try {
    await navigator.clipboard.writeText(html);
    copiedStackId.value = stackId;
    setTimeout(() => {
      if (copiedStackId.value === stackId) copiedStackId.value = null;
    }, 1800);
  } catch {
    copiedStackId.value = null;
  }
}
</script>

<template>
  <div class="app-shell">
    <header class="hero">
      <div class="hero__brand">
        <span class="hero__pill">VUE 3.5 • CDNJS PUBLIC API</span>
        <h1>Catálogo CDNJS</h1>
        <p>
          Explore bibliotecas front-end hospedadas na CDNJS, filtre por licença ou palavra-chave,
          gere tags <code>&lt;script&gt;</code> e <code>&lt;link&gt;</code> com SRI em um clique e
          monte suas stacks de projeto.
        </p>
      </div>

      <div class="hero__stats" aria-label="Resumo do catálogo">
        <div class="stat-box">
          <span class="stat-box__val">{{ libraries.length }}</span>
          <span class="stat-box__lbl">Bibliotecas</span>
        </div>
        <div class="stat-box">
          <span class="stat-box__val">{{ totalSavedLibraries }}</span>
          <span class="stat-box__lbl">Salvas em stacks</span>
        </div>
      </div>
    </header>

    <section class="controls" aria-label="Controles de busca e navegação">
      <div class="top-bar">
        <div class="tabs" role="tablist" aria-label="Abas principais">
          <button
            type="button"
            role="tab"
            class="tab-btn"
            :class="{ 'tab-btn--active': activeTab === 'explore' }"
            :aria-selected="activeTab === 'explore'"
            @click="activeTab = 'explore'"
          >
            Explorar Bibliotecas
          </button>
          <button
            type="button"
            role="tab"
            class="tab-btn"
            :class="{ 'tab-btn--active': activeTab === 'stacks' }"
            :aria-selected="activeTab === 'stacks'"
            @click="activeTab = 'stacks'"
          >
            Stacks Salvas ({{ stacks.length }})
          </button>
        </div>

        <label v-if="stacks.length > 0" class="active-stack-picker">
          <span>Stack ativa:</span>
          <select v-model="activeStackId" aria-label="Selecionar stack ativa">
            <option v-for="stack in stacks" :key="stack.id" :value="stack.id">
              {{ stack.name }} ({{ stack.libraries.length }})
            </option>
          </select>
        </label>
      </div>

      <template v-if="activeTab === 'explore'">
        <div class="search-row">
          <label class="sr-only" for="cdn-search">Buscar biblioteca na CDNJS</label>
          <input
            id="cdn-search"
            v-model="searchQuery"
            type="search"
            placeholder="Buscar biblioteca (ex.: chart, bootstrap, three, gsap)..."
          />

          <label class="license-select">
            <span class="sr-only">Filtrar por licença</span>
            <select v-model="selectedLicense" aria-label="Filtrar por licença">
              <option value="ALL">Todas as licenças</option>
              <option
                v-for="lic in availableLicenses.filter((l) => l !== 'ALL')"
                :key="lic"
                :value="lic"
              >
                Licença: {{ lic }}
              </option>
            </select>
          </label>
        </div>

        <div class="chips-row">
          <nav class="chip-group" aria-label="Buscas sugeridas">
            <span class="chip-label">Populares:</span>
            <button
              v-for="term in QUICK_QUERIES"
              :key="term"
              type="button"
              class="chip"
              :class="{ 'chip--active': searchQuery.toLowerCase() === term }"
              @click="applyQuickQuery(term)"
            >
              {{ term }}
            </button>
          </nav>

          <div v-if="selectedKeyword" class="active-kw">
            <span>Filtro: #{{ selectedKeyword }}</span>
            <button type="button" @click="selectedKeyword = ''">✕</button>
          </div>
        </div>
      </template>
    </section>

    <main>
      <template v-if="activeTab === 'explore'">
        <div v-if="loading" class="skeleton-grid" aria-busy="true" aria-label="Carregando bibliotecas">
          <div v-for="n in 6" :key="n" class="skeleton-card"></div>
        </div>

        <div v-else-if="errorMessage" class="state-box state-box--error" role="alert">
          <h2>Erro ao consultar a CDNJS</h2>
          <p>{{ errorMessage }}</p>
          <button type="button" class="primary-btn" @click="loadLibraries()">
            Tentar novamente
          </button>
        </div>

        <div v-else-if="filteredLibraries.length === 0" class="state-box">
          <h2>Nenhuma biblioteca encontrada</h2>
          <p>Ajuste o termo de busca, a licença ou a palavra-chave selecionada.</p>
          <button type="button" class="primary-btn" @click="resetFilters">
            Limpar filtros
          </button>
        </div>

        <section v-else class="lib-grid" aria-label="Resultados da CDNJS">
          <LibraryCard
            v-for="lib in filteredLibraries"
            :key="lib.name"
            :library="lib"
            :in-active-stack="isLibraryInActiveStack(lib.name)"
            @open-detail="openDetail"
            @toggle-stack="toggleLibraryInActiveStack"
            @select-keyword="selectedKeyword = $event"
          />
        </section>
      </template>

      <section v-else class="stacks-section" aria-label="Stacks de projeto salvas">
        <form class="new-stack-form" @submit.prevent="handleCreateStack">
          <label class="sr-only" for="new-stack-input">Nome da nova stack</label>
          <input
            id="new-stack-input"
            v-model="newStackName"
            type="text"
            placeholder="Nome da nova stack (ex.: Dashboard Analytics, Landing Page)..."
          />
          <button type="submit" class="primary-btn">+ Criar stack</button>
        </form>

        <div v-if="stacks.length === 0" class="state-box">
          <h2>Nenhuma stack criada</h2>
          <p>Crie uma stack acima para agrupar bibliotecas e copiar todas as tags de uma vez.</p>
        </div>

        <div v-else class="stacks-list">
          <article v-for="stack in stacks" :key="stack.id" class="stack-card">
            <div class="stack-card__head">
              <div>
                <h3>{{ stack.name }}</h3>
                <span class="stack-card__count">
                  {{ stack.libraries.length }} biblioteca(s)
                </span>
              </div>
              <div class="stack-card__actions">
                <button
                  v-if="stack.libraries.length > 0"
                  type="button"
                  class="primary-btn"
                  @click="copyStackBundle(stack.id)"
                >
                  {{ copiedStackId === stack.id ? '✓ Tags copiadas!' : 'Copiar todas as tags' }}
                </button>
                <button
                  type="button"
                  class="ghost-btn"
                  :aria-label="'Excluir stack ' + stack.name"
                  @click="deleteStack(stack.id)"
                >
                  Excluir
                </button>
              </div>
            </div>

            <p v-if="stack.libraries.length === 0" class="stack-empty">
              Nenhuma biblioteca adicionada ainda. Volte à aba Explorar para incluir pacotes.
            </p>

            <ul v-else class="stack-libs">
              <li v-for="item in stack.libraries" :key="item.name">
                <div>
                  <strong>{{ item.name }}</strong>
                  <span class="stack-ver">v{{ item.version }}</span>
                  <small>{{ item.license }}</small>
                </div>
                <button
                  type="button"
                  class="ghost-btn"
                  :aria-label="'Remover ' + item.name + ' da stack'"
                  @click="removeLibraryFromStack(stack.id, item.name)"
                >
                  ✕
                </button>
              </li>
            </ul>
          </article>
        </div>
      </section>
    </main>

    <LibraryDetailModal
      v-if="modalOpen"
      :detail="selectedDetail"
      :loading="modalLoading"
      :error="modalError"
      :in-active-stack="selectedDetail ? isLibraryInActiveStack(selectedDetail.name) : false"
      @close="closeModal"
      @toggle-stack="toggleLibraryInActiveStack($event, $event.sri)"
    />
  </div>
</template>

<style scoped>
.app-shell {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem 1.25rem 3.5rem;
}

.hero {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1.25rem;
  margin-bottom: 1.5rem;
}

.hero__brand {
  max-width: 680px;
}

.hero__pill {
  display: inline-block;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--accent-hover);
  background: var(--accent-soft);
  border: 1px solid rgba(16, 185, 129, 0.35);
  padding: 0.25rem 0.65rem;
  border-radius: 999px;
  margin-bottom: 0.65rem;
}

.hero h1 {
  margin: 0;
  font-size: clamp(1.85rem, 3.2vw, 2.5rem);
}

.hero p {
  margin: 0.5rem 0 0;
  color: var(--text-muted);
  line-height: 1.55;
}

.hero__stats {
  display: flex;
  gap: 0.75rem;
}

.stat-box {
  background: rgba(17, 28, 25, 0.9);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 0.8rem 1.1rem;
  min-width: 130px;
  display: flex;
  flex-direction: column;
}

.stat-box__val {
  font-size: 1.45rem;
  font-weight: 700;
  color: var(--accent-hover);
}

.stat-box__lbl {
  font-size: 0.78rem;
  color: var(--text-muted);
}

.controls {
  background: rgba(17, 28, 25, 0.9);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 1.15rem;
  display: flex;
  flex-direction: column;
  gap: 0.95rem;
  margin-bottom: 1.75rem;
}

.top-bar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  border-bottom: 1px solid var(--border);
  padding-bottom: 0.75rem;
}

.tabs {
  display: flex;
  gap: 0.5rem;
}

.tab-btn {
  background: transparent;
  border: 1px solid var(--border);
  color: var(--text-muted);
  border-radius: 9px;
  padding: 0.48rem 0.95rem;
  font-weight: 600;
  cursor: pointer;
}

.tab-btn--active {
  background: var(--accent);
  border-color: var(--accent);
  color: #0b1210;
}

.active-stack-picker {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.84rem;
  color: var(--text-muted);
}

.active-stack-picker select,
.license-select select {
  background: var(--bg);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 9px;
  padding: 0.52rem 0.8rem;
}

.search-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
}

.search-row input {
  flex: 1 1 280px;
  background: var(--bg);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 0.68rem 0.95rem;
}

.chips-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.65rem;
}

.chip-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
}

.chip-label {
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--text-muted);
}

.chip {
  background: var(--surface-elevated);
  border: 1px solid var(--border);
  color: var(--text);
  border-radius: 999px;
  padding: 0.32rem 0.78rem;
  font-size: 0.83rem;
  cursor: pointer;
}

.chip--active {
  background: var(--accent-soft);
  border-color: var(--accent);
  color: var(--accent-hover);
  font-weight: 600;
}

.active-kw {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  background: rgba(56, 189, 248, 0.14);
  border: 1px solid rgba(56, 189, 248, 0.35);
  color: var(--sky);
  border-radius: 999px;
  padding: 0.25rem 0.7rem;
  font-size: 0.82rem;
}

.active-kw button {
  background: transparent;
  border: none;
  color: inherit;
  cursor: pointer;
}

.lib-grid,
.skeleton-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1rem;
}

.skeleton-card {
  height: 210px;
  border-radius: var(--radius);
  background: linear-gradient(90deg, #111c19 25%, #1c302b 50%, #111c19 75%);
  background-size: 200% 100%;
  animation: shimmer 1.2s infinite;
  border: 1px solid var(--border);
}

@keyframes shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

.state-box {
  background: rgba(17, 28, 25, 0.92);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 2.25rem 1.5rem;
  text-align: center;
}

.state-box--error {
  border-color: rgba(248, 113, 113, 0.45);
}

.state-box p {
  color: var(--text-muted);
}

.primary-btn {
  background: var(--accent);
  color: #0b1210;
  border: none;
  border-radius: 10px;
  padding: 0.62rem 1.05rem;
  font-weight: 700;
  cursor: pointer;
}

.ghost-btn {
  background: transparent;
  border: 1px solid var(--border);
  color: var(--text-muted);
  border-radius: 9px;
  padding: 0.45rem 0.8rem;
  cursor: pointer;
}

.new-stack-form {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
  margin-bottom: 1.25rem;
}

.new-stack-form input {
  flex: 1 1 280px;
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 0.68rem 0.95rem;
}

.stacks-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.stack-card {
  background: rgba(17, 28, 25, 0.92);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 1.15rem;
}

.stack-card__head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.85rem;
}

.stack-card__head h3 {
  margin: 0;
}

.stack-card__count {
  font-size: 0.82rem;
  color: var(--text-muted);
}

.stack-card__actions {
  display: flex;
  gap: 0.5rem;
}

.stack-empty {
  color: var(--text-muted);
  margin: 0;
}

.stack-libs {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.stack-libs li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: var(--surface-elevated);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 0.65rem 0.85rem;
}

.stack-ver {
  margin: 0 0.5rem;
  font-size: 0.78rem;
  color: var(--accent-hover);
}

.stack-libs small {
  color: var(--text-muted);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>
