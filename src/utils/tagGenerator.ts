export function buildCdnFileUrl(libraryName: string, version: string, file: string): string {
  return `https://cdnjs.cloudflare.com/ajax/libs/${encodeURIComponent(libraryName)}/${encodeURIComponent(version)}/${file}`;
}

export function generateHtmlTag(url: string, sri?: string | null): string {
  const isCss = url.toLowerCase().endsWith('.css');
  const integrityAttr = sri ? ` integrity="${sri}"` : '';
  const securityAttrs = `${integrityAttr} crossorigin="anonymous" referrerpolicy="no-referrer"`;

  if (isCss) {
    return `<link rel="stylesheet" href="${url}"${securityAttrs} />`;
  }
  return `<script src="${url}"${securityAttrs}></script>`;
}

export function generateStackBundleTags(
  items: { latest: string; sri?: string | null }[]
): string {
  return items
    .filter((item) => Boolean(item.latest))
    .map((item) => generateHtmlTag(item.latest, item.sri))
    .join('\n');
}
