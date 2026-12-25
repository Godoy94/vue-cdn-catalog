import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { STACKS_STORAGE_KEY, useProjectStacks } from './useProjectStacks';
import type { CdnLibrarySummary } from '../types/cdn';

const chartLib: CdnLibrarySummary = {
  name: 'Chart.js',
  latest: 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.6.4/chart.min.js',
  version: '4.6.4',
  description: 'Charts',
  homepage: '',
  repositoryUrl: '',
  license: 'MIT',
  keywords: ['charts'],
};

describe('useProjectStacks', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('initializes with a default project stack when storage is empty', () => {
    const state = useProjectStacks();
    expect(state.stacks.value.length).toBe(1);
    expect(state.activeStack.value?.name).toBe('Meu Projeto Web');
  });

  it('creates a new stack, sets it active, and persists to localStorage', () => {
    const state = useProjectStacks();
    const created = state.createStack('Dashboard BI');
    expect(created?.name).toBe('Dashboard BI');
    expect(state.activeStack.value?.name).toBe('Dashboard BI');
    expect(JSON.parse(localStorage.getItem(STACKS_STORAGE_KEY) ?? '[]').length).toBe(2);
  });

  it('ignores blank stack names', () => {
    const state = useProjectStacks();
    expect(state.createStack('   ')).toBeNull();
  });

  it('toggles a library in the active stack and updates totalSavedLibraries', () => {
    const state = useProjectStacks();
    expect(state.toggleLibraryInActiveStack(chartLib, 'sha512-1')).toBe(true);
    expect(state.isLibraryInActiveStack('Chart.js')).toBe(true);
    expect(state.totalSavedLibraries.value).toBe(1);

    expect(state.toggleLibraryInActiveStack(chartLib)).toBe(false);
    expect(state.isLibraryInActiveStack('Chart.js')).toBe(false);
    expect(state.totalSavedLibraries.value).toBe(0);
  });

  it('removes a library from a specific stack and deletes a stack', () => {
    const state = useProjectStacks();
    state.toggleLibraryInActiveStack(chartLib);
    const id = state.activeStackId.value;
    state.removeLibraryFromStack(id, 'Chart.js');
    expect(state.totalSavedLibraries.value).toBe(0);

    state.deleteStack(id);
    expect(state.stacks.value.length).toBe(0);
  });

  it('recovers from invalid JSON in localStorage', () => {
    localStorage.setItem(STACKS_STORAGE_KEY, '{broken');
    const state = useProjectStacks();
    expect(state.stacks.value.length).toBe(1);
  });
});
