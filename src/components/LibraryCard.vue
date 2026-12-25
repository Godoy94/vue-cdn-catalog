<script setup lang="ts">
import type { CdnLibrarySummary } from '../types/cdn';

defineProps<{
  library: CdnLibrarySummary;
  inActiveStack: boolean;
}>();

const emit = defineEmits<{
  openDetail: [library: CdnLibrarySummary];
  toggleStack: [library: CdnLibrarySummary];
  selectKeyword: [keyword: string];
}>();
</script>

<template>
  <article class="lib-card" :aria-label="'Biblioteca ' + library.name">
    <div class="lib-card__header">
      <div class="lib-card__title-group">
        <h3>{{ library.name }}</h3>
        <span class="version-badge">v{{ library.version }}</span>
      </div>
      <span class="license-badge">{{ library.license }}</span>
    </div>

    <p class="lib-card__desc">{{ library.description }}</p>

    <div v-if="library.keywords.length > 0" class="lib-card__keywords">
      <button
        v-for="kw in library.keywords.slice(0, 4)"
        :key="kw"
        type="button"
        class="kw-pill"
        @click="emit('selectKeyword', kw)"
      >
        #{{ kw }}
      </button>
    </div>

    <div class="lib-card__actions">
      <button
        type="button"
        class="btn-primary"
        @click="emit('openDetail', library)"
      >
        Detalhes &amp; Tags
      </button>
      <button
        type="button"
        class="btn-secondary"
        :class="{ 'btn-secondary--saved': inActiveStack }"
        :aria-pressed="inActiveStack"
        @click="emit('toggleStack', library)"
      >
        {{ inActiveStack ? '✓ Na stack' : '+ Stack' }}
      </button>
    </div>
  </article>
</template>

<style scoped>
.lib-card {
  background: rgba(17, 28, 25, 0.92);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 1.1rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  transition: transform 0.16s ease, border-color 0.16s ease;
}

.lib-card:hover {
  transform: translateY(-2px);
  border-color: rgba(16, 185, 129, 0.55);
}

.lib-card__header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.6rem;
}

.lib-card__title-group {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  flex-wrap: wrap;
}

.lib-card__title-group h3 {
  margin: 0;
  font-size: 1.05rem;
  color: var(--text);
}

.version-badge {
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--accent-hover);
  background: var(--accent-soft);
  border: 1px solid rgba(16, 185, 129, 0.35);
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
}

.license-badge {
  font-size: 0.72rem;
  color: var(--text-muted);
  background: var(--surface-elevated);
  border: 1px solid var(--border);
  padding: 0.18rem 0.5rem;
  border-radius: 7px;
  white-space: nowrap;
}

.lib-card__desc {
  margin: 0;
  font-size: 0.86rem;
  color: #cbe0d8;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.lib-card__keywords {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.kw-pill {
  background: rgba(56, 189, 248, 0.1);
  border: 1px solid rgba(56, 189, 248, 0.25);
  color: var(--sky);
  border-radius: 6px;
  padding: 0.16rem 0.48rem;
  font-size: 0.74rem;
  cursor: pointer;
}

.kw-pill:hover {
  background: rgba(56, 189, 248, 0.2);
}

.lib-card__actions {
  margin-top: auto;
  display: flex;
  gap: 0.5rem;
}

.btn-primary {
  flex: 1;
  background: var(--accent-soft);
  border: 1px solid rgba(16, 185, 129, 0.45);
  color: var(--accent-hover);
  border-radius: 9px;
  padding: 0.55rem 0.75rem;
  font-weight: 600;
  cursor: pointer;
}

.btn-primary:hover {
  background: var(--accent);
  color: #0b1210;
}

.btn-secondary {
  background: var(--surface-elevated);
  border: 1px solid var(--border);
  color: var(--text);
  border-radius: 9px;
  padding: 0.55rem 0.75rem;
  font-weight: 600;
  cursor: pointer;
}

.btn-secondary--saved {
  border-color: var(--accent);
  color: var(--accent-hover);
}
</style>
