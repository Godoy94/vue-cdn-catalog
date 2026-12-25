import type { CdnLibraryDetail, CdnLibrarySummary, CdnRepository } from '../types/cdn';

export const CDNJS_API_BASE = 'https://api.cdnjs.com/libraries';

interface RawLibrarySummary {
  name: string;
  latest?: string;
  version?: string;
  description?: string;
  homepage?: string;
  repository?: CdnRepository | string;
  license?: string;
  keywords?: string[];
}

interface RawSearchResponse {
  results?: RawLibrarySummary[];
}

interface RawLibraryDetail extends RawLibrarySummary {
  filename?: string;
  sri?: string;
  versions?: string[];
  assets?: { version: string; files?: string[] }[];
}

function extractRepoUrl(repo: CdnRepository | string | undefined): string {
  if (!repo) return '';
  const raw = typeof repo === 'string' ? repo : repo.url ?? '';
  return raw.replace(/^git\+/, '').replace(/\.git$/, '');
}

function normalizeSummary(raw: RawLibrarySummary): CdnLibrarySummary {
  return {
    name: raw.name,
    latest: raw.latest ?? '',
    version: raw.version ?? '—',
    description: raw.description?.trim() || 'Sem descrição cadastrada na CDNJS.',
    homepage: raw.homepage?.trim() || '',
    repositoryUrl: extractRepoUrl(raw.repository),
    license: raw.license?.trim() || 'Não informada',
    keywords: Array.isArray(raw.keywords) ? raw.keywords.filter(Boolean).slice(0, 6) : [],
  };
}

export async function searchLibraries(
  query: string,
  limit = 24
): Promise<CdnLibrarySummary[]> {
  const params = new URLSearchParams({
    search: query.trim(),
    fields: 'description,version,homepage,repository,license,keywords',
    limit: String(limit),
  });

  const response = await fetch(`${CDNJS_API_BASE}?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`Falha HTTP ${response.status} ao consultar CDNJS`);
  }

  const data = (await response.json()) as RawSearchResponse;
  return (data.results ?? []).map(normalizeSummary);
}

export async function fetchLibraryDetail(name: string): Promise<CdnLibraryDetail> {
  const url = `${CDNJS_API_BASE}/${encodeURIComponent(name)}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Falha HTTP ${response.status} ao buscar detalhes de ${name}`);
  }

  const raw = (await response.json()) as RawLibraryDetail;
  const summary = normalizeSummary(raw);
  const latestAssets = Array.isArray(raw.assets) && raw.assets.length > 0 ? raw.assets[0] : null;
  const files = latestAssets?.files?.slice(0, 20) ?? (raw.filename ? [raw.filename] : []);

  return {
    ...summary,
    filename: raw.filename ?? files[0] ?? '',
    sri: raw.sri ?? null,
    versions: Array.isArray(raw.versions) ? raw.versions.slice(0, 12) : [summary.version],
    files,
  };
}
