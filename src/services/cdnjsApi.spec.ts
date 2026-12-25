import { afterEach, describe, expect, it, vi } from 'vitest';
import { CDNJS_API_BASE, fetchLibraryDetail, searchLibraries } from './cdnjsApi';

describe('cdnjsApi', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('queries CDNJS search endpoint with expected fields and normalizes results', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        results: [
          {
            name: 'Chart.js',
            latest: 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.6.4/chart.min.js',
            version: '4.6.4',
            description: 'Simple HTML5 charts',
            homepage: 'https://www.chartjs.org',
            repository: { type: 'git', url: 'git+https://github.com/chartjs/Chart.js.git' },
            license: 'MIT',
            keywords: ['charts', 'canvas'],
          },
        ],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const results = await searchLibraries('chart', 24);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const calledUrl = String(fetchMock.mock.calls[0][0]);
    expect(calledUrl).toContain(CDNJS_API_BASE);
    expect(calledUrl).toContain('search=chart');
    expect(calledUrl).toContain('limit=24');

    expect(results.length).toBe(1);
    expect(results[0].repositoryUrl).toBe('https://github.com/chartjs/Chart.js');
    expect(results[0].license).toBe('MIT');
  });

  it('handles missing optional fields gracefully', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ results: [{ name: 'mystery-lib' }] }),
      })
    );

    const results = await searchLibraries('mystery');
    expect(results[0].description).toBe('Sem descrição cadastrada na CDNJS.');
    expect(results[0].license).toBe('Não informada');
    expect(results[0].keywords).toEqual([]);
  });

  it('throws on non-ok search response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }));
    await expect(searchLibraries('chart')).rejects.toThrow('Falha HTTP 503');
  });

  it('fetches library detail with versions, files and SRI', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          name: 'Chart.js',
          latest: 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.6.4/chart.min.js',
          version: '4.6.4',
          filename: 'chart.min.js',
          sri: 'sha512-xyz',
          description: 'Charts',
          license: 'MIT',
          versions: ['4.6.4', '4.6.3'],
          assets: [{ version: '4.6.4', files: ['chart.min.js', 'chart.umd.min.js'] }],
        }),
      })
    );

    const detail = await fetchLibraryDetail('Chart.js');
    expect(detail.sri).toBe('sha512-xyz');
    expect(detail.files).toEqual(['chart.min.js', 'chart.umd.min.js']);
    expect(detail.versions).toEqual(['4.6.4', '4.6.3']);
  });

  it('throws on non-ok detail response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    await expect(fetchLibraryDetail('missing-lib')).rejects.toThrow('Falha HTTP 404');
  });
});
