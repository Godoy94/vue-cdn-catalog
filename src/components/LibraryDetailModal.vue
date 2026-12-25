<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { CdnLibraryDetail } from '../types/cdn';
import { buildCdnFileUrl, generateHtmlTag } from '../utils/tagGenerator';

const props = defineProps<{
  detail: CdnLibraryDetail | null;
  loading: boolean;
  error: string | null;
  inActiveStack: boolean;
}>();

const emit = defineEmits<{
  close: [];
  toggleStack: [detail: CdnLibraryDetail];
}>();

const selectedFile = ref('');
const copied = ref(false);

watch(
  () => props.detail,
  (next) => {
    selectedFile.value = next?.filename || next?.files[0] || '';
    copied.value = false;
  },
  { immediate: true }
);

const activeFileUrl = computed(() => {
  if (!props.detail) return '';
  if (!selectedFile.value || selectedFile.value === props.detail.filename) {
    return props.detail.latest || buildCdnFileUrl(props.detail.name, props.detail.version, selectedFile.value);
  }
  return buildCdnFileUrl(props.detail.name, props.detail.version, selectedFile.value);
});

const generatedTag = computed(() => {
  if (!props.detail || !activeFileUrl.value) return '';
  const useSri = selectedFile.value === props.detail.filename ? props.detail.sri : null;
  return generateHtmlTag(activeFileUrl.value, useSri);
});

async function copyTag() {
  if (!generatedTag.value) return;
  try {
    await navigator.clipboard.writeText(generatedTag.value);
    copied.value = true;
    setTimeout(() => {
      copied.value = false;
    }, 1800);
  } catch {
    copied.value = false;
  }
}
</script>

<template>
  <div
    class="modal-backdrop"
    role="dialog"
    aria-modal="true"
    :aria-label="'Detalhes da biblioteca ' + (detail?.name ?? '')"
  >
    <div class="modal-panel">
      <div class="modal-header">
        <div>
          <span class="modal-kicker">CDNJS • GERADOR DE TAGS HTML</span>
          <h2>{{ detail?.name ?? 'Carregando biblioteca...' }}</h2>
        </div>
        <button
          type="button"
          class="close-btn"
          aria-label="Fechar modal"
          @click="emit('close')"
        >
          ✕
        </button>
      </div>

      <p v-if="loading" class="modal-state" aria-live="polite">
        Carregando versões e arquivos da CDNJS...
      </p>

      <p v-else-if="error" class="modal-state modal-state--error" role="alert">
        {{ error }}
      </p>

      <div v-else-if="detail" class="modal-body">
        <p class="modal-desc">{{ detail.description }}</p>

        <div class="meta-row">
          <span class="badge badge--accent">Versão atual: v{{ detail.version }}</span>
          <span class="badge">Licença: {{ detail.license }}</span>
          <a
            v-if="detail.homepage"
            :href="detail.homepage"
            target="_blank"
            rel="noopener noreferrer"
            class="ext-link"
          >
            Site oficial ↗
          </a>
          <a
            v-if="detail.repositoryUrl"
            :href="detail.repositoryUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="ext-link"
          >
            Repositório ↗
          </a>
        </div>

        <div class="file-picker">
          <label for="cdn-file-select">Arquivo da versão v{{ detail.version }}:</label>
          <select id="cdn-file-select" v-model="selectedFile">
            <option v-for="file in detail.files" :key="file" :value="file">
              {{ file }}
            </option>
          </select>
        </div>

        <div class="tag-box">
          <div class="tag-box__header">
            <span>Tag HTML gerada ({{ activeFileUrl.endsWith('.css') ? '&lt;link&gt;' : '&lt;script&gt;' }})</span>
            <button type="button" class="copy-btn" @click="copyTag">
              {{ copied ? '✓ Copiado!' : 'Copiar tag' }}
            </button>
          </div>
          <pre><code>{{ generatedTag }}</code></pre>
        </div>

        <div v-if="detail.versions.length > 0" class="versions">
          <h3>Versões recentes</h3>
          <div class="versions__list">
            <span v-for="ver in detail.versions" :key="ver" class="ver-chip">
              v{{ ver }}
            </span>
          </div>
        </div>

        <div class="modal-footer">
          <button
            type="button"
            class="stack-btn"
            @click="emit('toggleStack', detail)"
          >
            {{ inActiveStack ? '✓ Remover da stack ativa' : '+ Adicionar à stack ativa' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: rgba(5, 10, 8, 0.8);
  backdrop-filter: blur(6px);
  display: grid;
  place-items: center;
  padding: 1rem;
  overflow-y: auto;
}

.modal-panel {
  width: min(760px, 100%);
  max-height: 90vh;
  overflow-y: auto;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 1.35rem;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  border-bottom: 1px solid var(--border);
  padding-bottom: 0.85rem;
  margin-bottom: 1rem;
}

.modal-kicker {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--accent);
}

.modal-header h2 {
  margin: 0.25rem 0 0;
}

.close-btn {
  background: var(--surface-elevated);
  border: 1px solid var(--border);
  color: var(--text);
  width: 36px;
  height: 36px;
  border-radius: 10px;
  cursor: pointer;
}

.modal-state {
  text-align: center;
  color: var(--text-muted);
  padding: 1.5rem 0;
}

.modal-state--error {
  color: var(--danger);
}

.modal-body {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.modal-desc {
  margin: 0;
  color: #cbe0d8;
  line-height: 1.55;
}

.meta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.badge {
  font-size: 0.78rem;
  padding: 0.25rem 0.65rem;
  border-radius: 999px;
  background: var(--surface-elevated);
  border: 1px solid var(--border);
  color: var(--text-muted);
}

.badge--accent {
  color: var(--accent-hover);
  background: var(--accent-soft);
  border-color: rgba(16, 185, 129, 0.4);
}

.ext-link {
  font-size: 0.82rem;
  color: var(--sky);
  text-decoration: none;
}

.ext-link:hover {
  text-decoration: underline;
}

.file-picker {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.file-picker label {
  font-size: 0.84rem;
  color: var(--text-muted);
}

.file-picker select {
  background: var(--bg);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 0.6rem 0.8rem;
}

.tag-box {
  background: #070d0b;
  border: 1px solid var(--border);
  border-radius: 12px;
  overflow: hidden;
}

.tag-box__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.55rem 0.85rem;
  background: var(--surface-elevated);
  border-bottom: 1px solid var(--border);
  font-size: 0.82rem;
  color: var(--text-muted);
}

.copy-btn {
  background: var(--accent);
  color: #0b1210;
  border: none;
  border-radius: 8px;
  padding: 0.35rem 0.75rem;
  font-weight: 700;
  cursor: pointer;
}

.tag-box pre {
  margin: 0;
  padding: 0.9rem;
  overflow-x: auto;
  font-size: 0.82rem;
  color: #a7f3d0;
}

.versions h3 {
  margin: 0 0 0.5rem;
  font-size: 0.95rem;
}

.versions__list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.ver-chip {
  font-size: 0.76rem;
  background: var(--surface-elevated);
  border: 1px solid var(--border);
  color: var(--text-muted);
  padding: 0.2rem 0.55rem;
  border-radius: 7px;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
}

.stack-btn {
  background: var(--accent);
  color: #0b1210;
  border: none;
  border-radius: 10px;
  padding: 0.65rem 1.1rem;
  font-weight: 700;
  cursor: pointer;
}
</style>
