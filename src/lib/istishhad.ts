/**
 * «الاستشهاد المترابط»: from a scene typed by the user (elements separated by lines, dashes, commas) it picks, from the references the app holds, the passages that fit its elements — a text that gathers
 * several elements first, then the best single text of each remaining element — never the same text twice, the sources varied, ordered as the elements come, each line «العناصر = النص ومصدره».
 * It writes no word: every line is a quotation. Only the sound hadith (صحيح/حسن) of the Sunnah are used. Matching is by the words of the element and what the engine derives from them (root, synonyms,
 * colloquial words), so a text that only echoes a name without its meaning cannot be told apart from one that fits; the user reads and judges.
 */
import type { Doc, Lookup } from './types';
import { normalize, tokens, queryStem } from './arabic';
import { GRADE_KEY } from './format';
export interface Alt { id: string; text: string; source: string; src: string }
export interface Line { elements: string[]; text: string; source: string; src: string; id: string; alts: Alt[] }
/** a short stretch of the text around the word of the element (for the closing line) */
export function fragment(text: string, elements: string[], span = [3, 5]): string {
  const ws = text.split(/\s+/); const at = ws.findIndex((w) => elements.some((e) => e.split(' ').some((x) => holds(w, x)))); if (at < 0) return text.length > 70 ? text.slice(0, 70) + ' …' : text;
  const a = Math.max(0, at - span[0]), b = Math.min(ws.length, at + span[1] + 1); return (a > 0 ? '… ' : '') + ws.slice(a, b).join(' ') + (b < ws.length ? ' …' : '');
}
export interface Eng { has(src: string): boolean; lookup(src: string, q: string): Lookup }
const SOURCES: { id: string; w: number }[] = [{ id: 'quran', w: 1 }, { id: 'jami', w: .9 }, { id: 'refs', w: .85 }, { id: 'amthal', w: .7 }, { id: 'shawahid', w: .6 }, { id: 'alfiya', w: .6 }];
const GLUE = new Set(['و', 'ثم', 'في', 'مع', 'من', 'على', 'الى', 'عن', 'ذو', 'ذات']);
export const split = (raw: string): string[] => [...new Set(raw.split(/[\n\r،,؛;/\\|.؟?!:ـ—–]+|\s-\s|\s-|-\s/).map((s) => s.trim().replace(/\s+/g, ' ')).filter((s) => s.length >= 2))].slice(0, 12);
/** the forms under which a written word may stand for the element word: itself, without the article or one clitic letter */
const forms = (t: string): string[] => { const a = queryStem(t); const b = t.length > 3 && /^[وفبلك]/.test(t) ? t.slice(1) : t; return [t, a, b, queryStem(b)]; };
/** the text holds the WORD itself (whole word, with its article / one clitic), not a longer word that merely contains its letters */
const holds = (text: string, word: string): boolean => { const w = queryStem(normalize(word)); return tokens(normalize(text)).some((t) => forms(t).includes(w)); };
const SOUND = new Set(['صح', 'ح', 'صح ح']);
const textOf = (d: Doc): string => d.shatr1 ? `${d.shatr1} … ${d.shatr2}` : d.text;
function sourceOf(d: Doc): string {
  if (d.src === 'refs') return d.source ?? '';
  if (d.src === 'quran') return `القرآن الكريم، سورة ${d.surahName}: ${d.ayah}`;
  if (d.src === 'jami') return `الجامع الصغير${d.grade ? ' — ' + GRADE_KEY[d.grade] : ''}${d.takhrij ? ' — ' + d.takhrij : ''}`;
  if (d.src === 'amthal') return `الأمثال${d.ref ? ' — ' + d.ref : ''}`;
  if (d.src === 'alfiya') return `${d.poem ?? 'النظم'}${d.chapter ? ' — ' + d.chapter : ''}`;
  return `أبيات الاستشهاد${d.source ? ' — ' + d.source : ''}`;
}
interface Cand { doc: Doc; src: string; w: number; hits: Map<number, number> }
/** the private references of the tab (content file `istishhad_refs.json`: verses of the pre-Islamic and Abbasid poets, the sayings of «نهج البلاغة»), indexed by their whole words */
export interface Refs { docs: Doc[]; post: Map<string, number[]> }
export function buildRefs(rows: [string, string, string][]): Refs {
  const docs: Doc[] = rows.map(([text, source, kind], i) => ({ id: `ref:${i}`, src: 'refs', text, source, who: kind })); const post = new Map<string, number[]>();
  docs.forEach((d, i) => { const seen = new Set<string>(); for (const t of tokens(normalize(d.text))) for (const f of forms(t)) if (!seen.has(f)) { seen.add(f); let a = post.get(f); if (!a) post.set(f, (a = [])); a.push(i); } });
  return { docs, post };
}
const refsFind = (r: Refs, word: string): Doc[] => (r.post.get(queryStem(normalize(word))) ?? []).map((i) => r.docs[i]);
export function connect(eng: Eng, raw: string, refs?: Refs): Line[] {
  const els = split(raw).map((e) => e.split(' ').filter((w) => !GLUE.has(w)).join(' ')).filter(Boolean); if (!els.length) return [];
  const pool = new Map<string, Cand>();
  els.forEach((el, i) => {
    for (const s of SOURCES) {
      if (s.id === 'refs' ? !refs : !eng.has(s.id)) continue; const ws = el.split(' ');
      let rs: Lookup['results'] = [];                                                       // of the words of the element, the rarest one that the source holds (as the word itself, never a word that only contains its letters)
      for (const w of ws) { let r: Lookup['results']; try { r = s.id === 'refs' ? refsFind(refs!, w).map((doc, k) => ({ hit: { id: doc.id, src: 'refs', ord: k, score: 0, type: 'literal' as const }, doc, matchType: 'نصي' as const, matchedTerm: '' })) : eng.lookup(s.id, w).results.filter((x) => x.matchType === 'نصي' && holds(textOf(x.doc), w)); } catch { continue; } if (r.length && (!rs.length || r.length < rs.length)) rs = r; }
      if (s.id === 'jami') rs = rs.filter((r) => SOUND.has(r.doc.grade ?? ''));
      rs.slice(0, 40).forEach((r, k) => {
        const len = textOf(r.doc).length; const all = ws.every((w) => holds(textOf(r.doc), w)); const sc = s.w / (1 + k * .06) + (len < 220 ? .12 : len > 600 ? -.15 : 0) + (all ? .3 : -.2);
        const c = pool.get(r.doc.id) ?? { doc: r.doc, src: s.id, w: s.w, hits: new Map() }; c.hits.set(i, Math.max(c.hits.get(i) ?? 0, sc)); pool.set(r.doc.id, c);
      });
    }
  });
  const used = new Set<string>(); const covered = new Set<number>(); const out: { idx: number[]; c: Cand }[] = []; const perSrc = new Map<string, number>();
  const pick = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];          // the same word gives other texts at other times
  const take = (c: Cand, idx: number[]) => { used.add(c.doc.id); idx.forEach((i) => covered.add(i)); perSrc.set(c.src, (perSrc.get(c.src) ?? 0) + 1); out.push({ idx, c }); };
  const total = (c: Cand) => [...c.hits.values()].reduce((a, b) => a + b, 0);
  for (const c of [...pool.values()].filter((c) => c.hits.size >= 2).sort((a, b) => b.hits.size - a.hits.size || total(b) - total(a))) {         // a text that gathers several elements of the scene
    const fresh = [...c.hits.keys()].filter((i) => !covered.has(i)); if (fresh.length >= 2) take(c, fresh.sort((a, b) => a - b));
  }
  els.forEach((_, i) => {
    if (covered.has(i)) return;
    const rank = [...pool.values()].filter((c) => c.hits.has(i) && !used.has(c.doc.id)).map((c) => ({ c, s: c.hits.get(i)! - .15 * (perSrc.get(c.src) ?? 0) })).sort((a, b) => b.s - a.s);
    if (rank.length) take(pick(rank.filter((r) => r.s >= rank[0].s - .3).slice(0, 8)).c, [i]);
  });
  const alt = (c: Cand): Alt => ({ id: c.doc.id, text: textOf(c.doc), source: sourceOf(c.doc), src: c.src });
  return out.sort((a, b) => a.idx[0] - b.idx[0]).map(({ idx, c }) => {
    const others = [...pool.values()].filter((x) => x.doc.id !== c.doc.id && idx.every((i) => x.hits.has(i))).sort((a, b) => total(b) - total(a)).slice(0, 12);          // other texts for the same elements, to change this line
    return { elements: idx.map((i) => els[i]), text: textOf(c.doc), source: sourceOf(c.doc), src: c.src, id: c.doc.id, alts: [alt(c), ...others.map(alt)] };
  });
}
