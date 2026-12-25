import { describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import LibraryCard from './LibraryCard.vue';
import LibraryDetailModal from './LibraryDetailModal.vue';
import type { CdnLibraryDetail, CdnLibrarySummary } from '../types/cdn';

const sampleSummary: CdnLibrarySummary = {
  name: 'bootstrap',
  latest: 'https://cdnjs.cloudflare.com/ajax/libs/bootstrap/5.3.3/js/bootstrap.min.js',
  version: '5.3.3',
  description: 'Front-end toolkit for responsive sites.',
  homepage: 'https://getbootstrap.com',
  repositoryUrl: 'https://github.com/twbs/bootstrap',
  license: 'MIT',
  keywords: ['css', 'framework', 'responsive'],
};

const sampleDetail: CdnLibraryDetail = {
  ...sampleSummary,
  filename: 'js/bootstrap.min.js',
  sri: 'sha512-boot',
  versions: ['5.3.3', '5.3.2'],
  files: ['js/bootstrap.min.js', 'css/bootstrap.min.css'],
};

describe('LibraryCard.vue', () => {
  it('renders library metadata and keywords', () => {
    const wrapper = mount(LibraryCard, {
      props: { library: sampleSummary, inActiveStack: false },
    });
    expect(wrapper.text()).toContain('bootstrap');
    expect(wrapper.text()).toContain('v5.3.3');
    expect(wrapper.text()).toContain('MIT');
    expect(wrapper.text()).toContain('#css');
  });

  it('emits openDetail, toggleStack and selectKeyword events', async () => {
    const wrapper = mount(LibraryCard, {
      props: { library: sampleSummary, inActiveStack: true },
    });
    expect(wrapper.text()).toContain('✓ Na stack');

    await wrapper.find('.btn-primary').trigger('click');
    await wrapper.find('.btn-secondary').trigger('click');
    await wrapper.find('.kw-pill').trigger('click');

    expect(wrapper.emitted('openDetail')?.[0]).toEqual([sampleSummary]);
    expect(wrapper.emitted('toggleStack')?.[0]).toEqual([sampleSummary]);
    expect(wrapper.emitted('selectKeyword')?.[0]).toEqual(['css']);
  });
});

describe('LibraryDetailModal.vue', () => {
  it('shows loading and error states', () => {
    const loadingWrapper = mount(LibraryDetailModal, {
      props: { detail: null, loading: true, error: null, inActiveStack: false },
    });
    expect(loadingWrapper.text()).toContain('Carregando versões');

    const errorWrapper = mount(LibraryDetailModal, {
      props: { detail: null, loading: false, error: 'Erro 404', inActiveStack: false },
    });
    expect(errorWrapper.text()).toContain('Erro 404');
  });

  it('switches generated tag between <script> and <link> when selecting CSS file', async () => {
    const wrapper = mount(LibraryDetailModal, {
      props: { detail: sampleDetail, loading: false, error: null, inActiveStack: false },
    });
    expect(wrapper.find('code').text()).toContain('<script src=');
    expect(wrapper.find('code').text()).toContain('integrity="sha512-boot"');

    await wrapper.find('select').setValue('css/bootstrap.min.css');
    expect(wrapper.find('code').text()).toContain('<link rel="stylesheet"');
  });

  it('copies generated tag to clipboard and emits close/toggleStack', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    const wrapper = mount(LibraryDetailModal, {
      props: { detail: sampleDetail, loading: false, error: null, inActiveStack: false },
    });

    await wrapper.find('.copy-btn').trigger('click');
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(wrapper.find('.copy-btn').text()).toContain('Copiado');

    await wrapper.find('.stack-btn').trigger('click');
    await wrapper.find('.close-btn').trigger('click');
    expect(wrapper.emitted('toggleStack')).toBeTruthy();
    expect(wrapper.emitted('close')).toBeTruthy();
  });
});
