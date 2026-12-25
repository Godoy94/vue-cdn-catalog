import { computed, ref } from 'vue';
import type { CdnLibrarySummary, ProjectStack } from '../types/cdn';

export const STACKS_STORAGE_KEY = 'cdn-catalog:stacks:v1';

function loadStacksFromStorage(): ProjectStack[] {
  try {
    const raw = localStorage.getItem(STACKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ProjectStack =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as ProjectStack).id === 'string' &&
        typeof (item as ProjectStack).name === 'string' &&
        Array.isArray((item as ProjectStack).libraries)
    );
  } catch {
    return [];
  }
}

function saveStacksToStorage(stacks: ProjectStack[]): void {
  try {
    localStorage.setItem(STACKS_STORAGE_KEY, JSON.stringify(stacks));
  } catch {
    // Storage unavailable
  }
}

export function useProjectStacks() {
  const stacks = ref<ProjectStack[]>(loadStacksFromStorage());
  const activeStackId = ref<string>(stacks.value[0]?.id ?? '');

  if (stacks.value.length === 0) {
    const defaultStack: ProjectStack = {
      id: 'stack-default',
      name: 'Meu Projeto Web',
      libraries: [],
      createdAt: new Date().toISOString(),
    };
    stacks.value = [defaultStack];
    activeStackId.value = defaultStack.id;
    saveStacksToStorage(stacks.value);
  }

  const activeStack = computed(
    () => stacks.value.find((s) => s.id === activeStackId.value) ?? stacks.value[0] ?? null
  );

  const totalSavedLibraries = computed(() =>
    stacks.value.reduce((acc, stack) => acc + stack.libraries.length, 0)
  );

  function createStack(name: string): ProjectStack | null {
    const trimmed = name.trim();
    if (!trimmed) return null;

    const created: ProjectStack = {
      id: `stack-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      libraries: [],
      createdAt: new Date().toISOString(),
    };
    stacks.value = [created, ...stacks.value];
    activeStackId.value = created.id;
    saveStacksToStorage(stacks.value);
    return created;
  }

  function deleteStack(stackId: string): void {
    const updated = stacks.value.filter((s) => s.id !== stackId);
    stacks.value = updated;
    if (activeStackId.value === stackId) {
      activeStackId.value = updated[0]?.id ?? '';
    }
    saveStacksToStorage(updated);
  }

  function isLibraryInActiveStack(libraryName: string): boolean {
    return activeStack.value?.libraries.some((lib) => lib.name === libraryName) ?? false;
  }

  function toggleLibraryInActiveStack(lib: CdnLibrarySummary, sri?: string | null): boolean {
    const target = activeStack.value;
    if (!target) return false;

    const exists = target.libraries.some((item) => item.name === lib.name);
    const updated = stacks.value.map((stack) => {
      if (stack.id !== target.id) return stack;
      return {
        ...stack,
        libraries: exists
          ? stack.libraries.filter((item) => item.name !== lib.name)
          : [
              {
                name: lib.name,
                version: lib.version,
                latest: lib.latest,
                license: lib.license,
                sri: sri ?? null,
              },
              ...stack.libraries,
            ],
      };
    });

    stacks.value = updated;
    saveStacksToStorage(updated);
    return !exists;
  }

  function removeLibraryFromStack(stackId: string, libraryName: string): void {
    const updated = stacks.value.map((stack) =>
      stack.id === stackId
        ? { ...stack, libraries: stack.libraries.filter((item) => item.name !== libraryName) }
        : stack
    );
    stacks.value = updated;
    saveStacksToStorage(updated);
  }

  return {
    stacks,
    activeStackId,
    activeStack,
    totalSavedLibraries,
    createStack,
    deleteStack,
    isLibraryInActiveStack,
    toggleLibraryInActiveStack,
    removeLibraryFromStack,
  };
}
