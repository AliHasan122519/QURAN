/**
 * «الحكم»: the sayings of the great Arabic books of wisdom (content file `hikam_refs.json`), searched by the word typed in all its forms — with its article and clitic letters, with a pronoun («أم»: «الأم»، «أمي»،
 * «وأمه»…) — and by the words of the same meaning (the synonyms of the dictionary of the app and a few families of words). The sayings that hold the very word come first. Every saying is shown word for word, with its book.
 */
import { normalize, tokens, queryStem } from './arabic';
import { dialectVariants } from './dialect';
export interface Saying { text: string; source: string }
export interface Hikam { rows: Saying[]; post: Map<string, number[]> }
const SUF = ['ها', 'هم', 'هن', 'كم', 'نا', 'ني', 'ه', 'ك', 'ي', 'ات', 'ون', 'ين', 'ان'];
/** the keys under which a written word is filed (and looked for): itself, without the article / one clitic letter, without a pronoun or plural ending, the feminine ة as ه */
export function keys(t: string): string[] {
  const out = new Set<string>(); const a = queryStem(t); const b = t.length > 3 && /^[وفبلك]/.test(t) ? t.slice(1) : t; const bases = new Set([t, a, b, queryStem(b)]);
  for (const x of bases) { out.add(x); for (const e of SUF) if (x.length - e.length >= 2 && x.endsWith(e)) out.add(x.slice(0, -e.length)); }
  return [...out].filter((k) => k.length >= 2);
}
export function buildHikam(rows: [string, string][]): Hikam {
  const r: Saying[] = rows.map(([text, source]) => ({ text, source })); const post = new Map<string, number[]>();
  r.forEach((d, i) => { const seen = new Set<string>(); for (const t of tokens(normalize(d.text))) for (const k of keys(t)) if (!seen.has(k)) { seen.add(k); let a = post.get(k); if (!a) post.set(k, (a = [])); a.push(i); } });
  return { rows: r, post };
}
// families of words of one meaning that the dictionary of the app does not give (kinship, the commonest matters of the sayings)
const FAMILIES = ['ام والده والدين امهات والدات', 'اب والد والدين اباء', 'ابن ولد اولاد بنين ذريه', 'بنت ابنه بنات', 'زوجه امراه زوجات حليله', 'زوج بعل', 'اخ اخوان اخوه شقيق', 'جار جيران مجاور', 'صديق صاحب خليل رفيق صحب اخوان',
  'عدو خصم اعداء', 'مال ثروه غني دنيا رزق', 'فقر فقير حاجه', 'عقل لب حجا حكمه', 'جهل جاهل حمق احمق', 'علم عالم معرفه تعلم', 'صبر صابر احتمال', 'كذب كاذب افتراء', 'صدق صادق', 'ظلم ظالم جور', 'عدل عادل انصاف', 'حلم حليم', 'غضب غاضب سخط',
  'موت منيه اجل وفاه', 'عمر حياه عيش', 'سر كتمان', 'لسان كلام قول منطق', 'صمت سكوت', 'وقت زمان دهر ايام', 'سفر رحله غربه', 'ضيف ضيافه كرم', 'بخل بخيل شح', 'كرم جود سخاء', 'شجاعه شجاع بطل', 'جبن جبان', 'حسد حاسد', 'تواضع', 'كبر تكبر عجب', 'امانه خيانه'];
const SYN = new Map<string, string[]>(); FAMILIES.forEach((f) => { const ws = f.split(' '); ws.forEach((w) => SYN.set(w, ws.filter((x) => x !== w))); });
export interface Hit { saying: Saying; score: number; exact: boolean }
/** the sayings of the word(s): those that hold the word itself first, then those that hold a word of its meaning */
export function searchHikam(h: Hikam, raw: string, limit = 600): Hit[] {
  const ws = tokens(normalize(raw)).filter((w) => w.length >= 2); if (!ws.length) return [];
  const score = new Map<number, { s: number; exact: number }>();
  const add = (k: string[], w: number, ex: boolean, seenDoc: Set<number>) => { for (const x of k) for (const i of h.post.get(x) ?? []) { if (seenDoc.has(i)) continue; seenDoc.add(i); const o = score.get(i) ?? { s: 0, exact: 0 }; o.s += w; if (ex) o.exact++; score.set(i, o); } };
  for (const w of ws) {
    add(keys(w), 3, true, new Set());
    const syn = new Set<string>(); for (const v of keys(w)) for (const x of SYN.get(v) ?? []) syn.add(x);
    try { for (const v of dialectVariants(w, true).variants.slice(1)) for (const t of tokens(normalize(v))) if (t !== w) syn.add(t); } catch { /* no synonyms */ }
    add([...syn].flatMap(keys), 1.2, false, new Set());
  }
  const out: Hit[] = []; for (const [i, o] of score) out.push({ saying: h.rows[i], score: o.s - h.rows[i].text.length / 400 + (o.exact === ws.length ? 2 : 0), exact: o.exact > 0 });
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}
