/**
 * Real photographs for the figures of the strip: the lead picture of the Arabic Wikipedia article that is named by the word (free pictures, from the encyclopedia's own servers, asked for when the word is
 * written and kept on the device). A picture is taken only when the title of the article IS the word (its article and plural forms ignored), so a word never gets the picture of another thing; otherwise
 * (or without the internet) the drawn figure stays.  Google's image search is not used: it has no free interface for an app and its pictures are not free to show.
 */
import { normalize, tokens, queryStem } from './arabic';
export interface Photo { url: string; title: string }
const mem = new Map<string, Promise<Photo | null>>(); const KEY = 'qs-photo:';
const norm = (t: string) => tokens(normalize(t)).map(queryStem).join(' ');
const base = (t: string) => norm(t).replace(/ (?:ات|ون|ين)$/, '');
const variants = (t: string): Set<string> => { const n = norm(t); const b = n.length > 5 ? n.replace(/(?:ات|ون|ين)$/, '') : n; return new Set([n, b, b + 'ه', n.replace(/ه$/, '')]); };
const pick = (word: string, pages: { title: string; thumbnail?: { source: string } }[]): Photo | null => {
  const w = variants(word);
  for (const p of pages) { if (!p.thumbnail?.source) continue; const t = variants(p.title.replace(/\s*\(.*\)\s*/, '')); if ([...t].some((x) => w.has(x))) return { url: p.thumbnail.source, title: p.title }; }
  return null;
};
export const parsePhoto = pick;
export function photoFor(word: string, f: typeof fetch = fetch): Promise<Photo | null> {
  const k = norm(word); if (!k) return Promise.resolve(null);
  try { const c = localStorage.getItem(KEY + k); if (c) return Promise.resolve(c === '-' ? null : (JSON.parse(c) as Photo)); } catch { /* no storage */ }
  let p = mem.get(k); if (p) return p;
  p = (async () => {
    const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 7000);
    try {
      const u = `https://ar.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=0&gsrlimit=6&gsrsearch=${encodeURIComponent(word)}&prop=pageimages&piprop=thumbnail&pithumbsize=420&redirects=1`;
      const r = await f(u, { signal: ctl.signal }); if (!r.ok) return null;
      const j = (await r.json()) as { query?: { pages?: Record<string, { title: string; index?: number; thumbnail?: { source: string } }> } };
      const pages = Object.values(j.query?.pages ?? {}).sort((a, b) => (a.index ?? 9) - (b.index ?? 9)); const ph = pick(word, pages);
      try { localStorage.setItem(KEY + k, ph ? JSON.stringify(ph) : '-'); } catch { /* full */ }
      return ph;
    } catch { return null; } finally { clearTimeout(to); }
  })();
  mem.set(k, p); p.then((x) => { if (!x) mem.delete(k); }); return p;
}
