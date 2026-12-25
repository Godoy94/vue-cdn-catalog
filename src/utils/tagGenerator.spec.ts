import { describe, expect, it } from 'vitest';
import {
  buildCdnFileUrl,
  generateHtmlTag,
  generateStackBundleTags,
} from './tagGenerator';

describe('tagGenerator', () => {
  it('builds encoded CDNJS file URLs', () => {
    expect(buildCdnFileUrl('Chart.js', '4.6.4', 'chart.min.js')).toBe(
      'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.6.4/chart.min.js'
    );
  });

  it('generates script tag with SRI integrity when provided', () => {
    const tag = generateHtmlTag(
      'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.6.4/chart.min.js',
      'sha512-abc'
    );
    expect(tag).toBe(
      '<script src="https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.6.4/chart.min.js" integrity="sha512-abc" crossorigin="anonymous" referrerpolicy="no-referrer"></script>'
    );
  });

  it('generates script tag without integrity when SRI is null', () => {
    const tag = generateHtmlTag('https://cdn.example.com/app.js', null);
    expect(tag).toBe(
      '<script src="https://cdn.example.com/app.js" crossorigin="anonymous" referrerpolicy="no-referrer"></script>'
    );
  });

  it('generates stylesheet link tag for .css files', () => {
    const tag = generateHtmlTag('https://cdn.example.com/bootstrap.min.css', 'sha512-css');
    expect(tag).toBe(
      '<link rel="stylesheet" href="https://cdn.example.com/bootstrap.min.css" integrity="sha512-css" crossorigin="anonymous" referrerpolicy="no-referrer" />'
    );
  });

  it('generates multi-line bundle tags for a stack', () => {
    const bundle = generateStackBundleTags([
      { latest: 'https://cdn.example.com/a.js', sri: null },
      { latest: 'https://cdn.example.com/b.css', sri: 'sha512-b' },
      { latest: '', sri: null },
    ]);
    const lines = bundle.split('\n');
    expect(lines.length).toBe(2);
    expect(lines[0]).toContain('<script src="https://cdn.example.com/a.js"');
    expect(lines[1]).toContain('<link rel="stylesheet" href="https://cdn.example.com/b.css"');
  });
});
