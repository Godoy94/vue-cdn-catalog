export interface CdnRepository {
  type?: string;
  url?: string;
}

export interface CdnLibrarySummary {
  name: string;
  latest: string;
  version: string;
  description: string;
  homepage: string;
  repositoryUrl: string;
  license: string;
  keywords: string[];
}

export interface CdnAssetVersion {
  version: string;
  files: string[];
  sri?: Record<string, string>;
}

export interface CdnLibraryDetail extends CdnLibrarySummary {
  filename: string;
  sri: string | null;
  versions: string[];
  files: string[];
}

export interface StackLibraryItem {
  name: string;
  version: string;
  latest: string;
  license: string;
  sri?: string | null;
}

export interface ProjectStack {
  id: string;
  name: string;
  libraries: StackLibraryItem[];
  createdAt: string;
}

export const QUICK_QUERIES = ['chart', 'bootstrap', 'three', 'lodash', 'gsap', 'axios'];
