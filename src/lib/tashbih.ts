/**
 * «التشبيه»: for each symbol typed, the lines «الرمز = ما قيل فيه» taken, clause by clause, from the entries of the dictionary of the books about that symbol (the tab «الكتب»): an entry filed under
 * the symbol gives its first sentences, any other entry gives the clauses that name the symbol itself (the whole word, not a word that contains its letters). Nothing is written by the app.
 */
import type { Doc, Lookup } from './types';
import { normalize, tokens, queryStem } from './arabic';
const split = (raw: string): string[] => [...new Set(raw.split(/[\n\r،,؛;/\\|.؟?!:ـ—–]+|\s-\s|\s-|-\s/).map((s) => s.trim().replace(/\s+/g, ' ')).filter((s) => s.length >= 2))].slice(0, 12);
export interface TLine { text: string; source: string; head: boolean }
export interface TGroup { symbol: string; lines: TLine[] }
export interface Eng { has(src: string): boolean; lookup(src: string, q: string): Lookup }
const forms = (t: string): string[] => { const a = queryStem(t); const b = t.length > 3 && /^[وفبلك]/.test(t) ? t.slice(1) : t; return [t, a, b, queryStem(b)]; };
const holds = (text: string, word: string): boolean => { const w = queryStem(normalize(word)); return tokens(normalize(text)).some((t) => forms(t).includes(w)); };
const clauses = (t: string): string[] => t.replace(/\s+/g, ' ').split(/(?<=[.؛:])\s+|(?<=،)\s+(?=و?(?:من|إن|فإن|ال))/).map((c) => c.trim().replace(/^[\s،.؛:]+|[\s،؛:]+$/g, '')).filter((c) => c.length >= 12 && c.length <= 260);
const sameHead = (ref: string, sym: string) => { const w = sym.split(' ')[0]; return holds(ref, w) && ref.split(' ').length <= 4; };
export function tashbih(eng: Eng, raw: string, per = 400): TGroup[] {
  if (!eng.has('books')) return [];
  return split(raw).map((symbol) => {
    const key = symbol.split(' ')[0]; let rs: Lookup['results'] = [];
    try { rs = eng.lookup('books', symbol).results; } catch { /* none */ }
    const lines: TLine[] = []; const seen = new Set<string>();
    const meaning = rs.filter((r) => r.group === 'meaning'); const rest = rs.filter((r) => r.group !== 'meaning');
    for (const r of [...meaning, ...rest]) {
      const doc: Doc = r.doc; const head = sameHead(doc.ref ?? '', symbol); const cs = clauses(doc.text);
      const take = head ? cs.slice(0, 3) : cs.filter((c) => holds(c, key)).slice(0, 2);
      for (const c of take) { const k = normalize(c).slice(0, 50); if (seen.has(k)) continue; seen.add(k); lines.push({ text: c, source: doc.source ?? 'الكتب', head }); }
      if (lines.length >= per) break;
    }
    return { symbol, lines };
  }).filter((g) => g.lines.length);
}
