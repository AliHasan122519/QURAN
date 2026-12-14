/**
 * «التشبيه»: for each symbol typed, the lines «النظير ــ وجه الشبه» come from a language model reached through the proxy in tashbih-proxy/ (the endpoint is the tab's `api` in the manifest;
 * the key is only in the proxy). The lines are exploratory associations, not tafsir, and are shown under their own title.
 */
export const TITLE = 'تداعيات وتشبيهات استكشافية';
export const SEP = ' ــ ';
export interface TLine { text: string; source: string }
export interface TGroup { symbol: string; lines: TLine[] }
export const splitSymbols = (raw: string): string[] => [...new Set(raw.split(/[\n\r،,؛;/\\|.؟?!:ـ—–]+|\s-\s|\s-|-\s/).map((s) => s.trim().replace(/\s+/g, ' ')).filter((s) => s.length >= 1))].slice(0, 5);
export const splitLine = (t: string): [string, string] => { const i = t.indexOf('ــ'); return i < 0 ? [t, ''] : [t.slice(0, i).trim(), t.slice(i + 1).trim()]; };
export async function tashbih(api: string, raw: string, signal?: AbortSignal): Promise<TGroup[]> {
  const syms = splitSymbols(raw);
  const out = await Promise.all(syms.map(async (symbol) => {
    const r = await fetch(api, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q: symbol }), signal });
    if (!r.ok) throw new Error('http ' + r.status);
    const j = (await r.json()) as { lines?: string[] };
    return { symbol, lines: (j.lines ?? []).filter((l) => typeof l === 'string' && l.includes('ــ')).map((text) => ({ text, source: TITLE })) };
  }));
  return out.filter((g) => g.lines.length);
}
