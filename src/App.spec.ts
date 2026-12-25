import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import App from './App.vue';

const mockSearchPayload = {
  results: [
    {
      name: 'Chart.js',
      latest: 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.6.4/chart.min.js',
      version: '4.6.4',
      description: 'Simple HTML5 charts',
      homepage: 'https://www.chartjs.org',
      repository: { url: 'https://github.com/chartjs/Chart.js' },
      license: 'MIT',
      keywords: ['charts', 'canvas'],
    },
    {
      name: 'echarts',
      latest: 'https://cdnjs.cloudflare.com/ajax/libs/echarts/5.5.0/echarts.min.js',
      version: '5.5.0',
      description: 'Apache ECharts visualization library',
      homepage: 'https://echarts.apache.org',
      repository: { url: 'https://github.com/apache/echarts' },
      license: 'Apache-2.0',
      keywords: ['charts', 'visualization'],
    },
  ],
};

const mockDetailPayload = {
  name: 'Chart.js',
  latest: 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.6.4/chart.min.js',
  version: '4.6.4',
  filename: 'chart.min.js',
  sri: 'sha512-chart',
  description: 'Simple HTML5 charts',
  license: 'MIT',
  versions: ['4.6.4', '4.6.3'],
  assets: [{ version: '4.6.4', files: ['chart.min.js', 'chart.umd.min.js'] }],
};

describe('App.vue (Catálogo CDNJS)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    localStorage.clear();
  });

  it('loads default chart libraries on mount and renders cards', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => mockSearchPayload })
    );

    const wrapper = mount(App);
    await flushPromises();

    expect(wrapper.findAll('.lib-card').length).toBe(2);
    expect(wrapper.text()).toContain('Chart.js');
    expect(wrapper.text()).toContain('echarts');
  });

  it('displays error state and retries when retry button is clicked', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 500 })
      .mockResolvedValueOnce({ ok: true, json: async () => mockSearchPayload });
    vi.stubGlobal('fetch', fetchMock);

    const wrapper = mount(App);
    await flushPromises();

    expect(wrapper.text()).toContain('Erro ao consultar a CDNJS');
    await wrapper.find('.state-box .primary-btn').trigger('click');
    await flushPromises();

    expect(wrapper.findAll('.lib-card').length).toBe(2);
  });

  it('shows empty state when API returns no libraries and resets filters', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ results: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => mockSearchPayload });
    vi.stubGlobal('fetch', fetchMock);

    const wrapper = mount(App);
    await flushPromises();

    expect(wrapper.text()).toContain('Nenhuma biblioteca encontrada');
    await wrapper.find('.state-box .primary-btn').trigger('click');
    await flushPromises();

    expect(wrapper.findAll('.lib-card').length).toBe(2);
  });

  it('filters results by license and keyword pill', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => mockSearchPayload })
    );

    const wrapper = mount(App);
    await flushPromises();

    const licenseSelect = wrapper.find('.license-select select');
    await licenseSelect.setValue('Apache-2.0');
    expect(wrapper.findAll('.lib-card').length).toBe(1);
    expect(wrapper.text()).toContain('echarts');

    await licenseSelect.setValue('ALL');
    expect(wrapper.findAll('.lib-card').length).toBe(2);

    const kwBtn = wrapper.findAll('.kw-pill').find((b) => b.text() === '#canvas');
    await kwBtn?.trigger('click');
    expect(wrapper.findAll('.lib-card').length).toBe(1);
    expect(wrapper.text()).toContain('Filtro: #canvas');
  });

  it('debounces search input before calling fetch', async () => {
    vi.useFakeTimers();
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => mockSearchPayload });
    vi.stubGlobal('fetch', fetchMock);

    const wrapper = mount(App);
    await flushPromises();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await wrapper.find('#cdn-search').setValue('lodash');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(310);
    await flushPromises();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[1][0])).toContain('search=lodash');
  });

  it('opens detail modal and fetches library detail from CDNJS', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => mockSearchPayload })
      .mockResolvedValueOnce({ ok: true, json: async () => mockDetailPayload });
    vi.stubGlobal('fetch', fetchMock);

    const wrapper = mount(App);
    await flushPromises();

    await wrapper.find('.lib-card .btn-primary').trigger('click');
    await flushPromises();

    expect(wrapper.find('[role="dialog"]').exists()).toBe(true);
    expect(wrapper.find('[role="dialog"] code').text()).toContain('chart.min.js');
  });

  it('adds library to active stack and creates a new stack on Stacks tab', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => mockSearchPayload })
    );

    const wrapper = mount(App);
    await flushPromises();

    await wrapper.find('.lib-card .btn-secondary').trigger('click');
    expect(wrapper.text()).toContain('1');

    const tabs = wrapper.findAll('[role="tab"]');
    await tabs[1].trigger('click');

    expect(wrapper.text()).toContain('Meu Projeto Web');
    expect(wrapper.text()).toContain('Chart.js');

    await wrapper.find('#new-stack-input').setValue('Landing Page');
    await wrapper.find('.new-stack-form').trigger('submit');
    expect(wrapper.text()).toContain('Landing Page');
  });

  it('applies quick query chip immediately', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => mockSearchPayload });
    vi.stubGlobal('fetch', fetchMock);

    const wrapper = mount(App);
    await flushPromises();

    const gsapChip = wrapper.findAll('.chip').find((c) => c.text() === 'gsap');
    await gsapChip?.trigger('click');
    await flushPromises();

    expect(String(fetchMock.mock.calls[1][0])).toContain('search=gsap');
  });

  it('shows error inside detail modal when detail fetch fails', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => mockSearchPayload })
      .mockResolvedValueOnce({ ok: false, status: 502 });
    vi.stubGlobal('fetch', fetchMock);

    const wrapper = mount(App);
    await flushPromises();

    await wrapper.find('.lib-card .btn-primary').trigger('click');
    await flushPromises();

    expect(wrapper.text()).toContain('Não foi possível carregar os arquivos');
  });
});
