/**
 * «حساب الجمل»: adds up the values of the letters of the abjad. The values are the table kept in the content (tab «jummal»: letter, eastern value, western value); this file only folds the written
 * forms of the letters to the letters of the table and adds. The rules: the marks of vowels are ignored (a doubled letter marked by the shadda is counted once, as written); hamza on or under the alif and the
 * alif of wasla and madda are the alif; the hamza on the waw is the waw, on the line of ya or on the ya the ya; the alif maqsura the ya; the ta marbuta the ha; a hamza alone the alif; the Persian
 * letters their Arabic letters; the ligatures lam-alif and ﷲ their letters; everything else (digits, Latin letters, signs) is not counted.
 */
import { MARKS_RE } from './arabic';
export type Order = 'east' | 'west';
export interface Table { east: Record<string, number>; west: Record<string, number> }
export const parseTable = (rows: { ref?: string; text: string; explanation?: string }[]): Table => {
  const east: Record<string, number> = {}; const west: Record<string, number> = {};
  for (const r of rows) if (r.ref) { east[r.ref] = Number(r.text); west[r.ref] = Number(r.explanation); }
  return { east, west };
};
const FOLD: Record<string, string> = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ء': 'ا', 'ى': 'ي', 'ئ': 'ي', 'ؤ': 'و', 'ة': 'ه', 'پ': 'ب', 'چ': 'ج', 'ژ': 'ز', 'گ': 'ك', 'ک': 'ك', 'ی': 'ي', 'ڤ': 'ف', 'ہ': 'ه', 'ھ': 'ه', 'ە': 'ه', 'ﷲ': 'الله', 'ﻻ': 'لا', 'ﻷ': 'لا', 'ﻹ': 'لا', 'ﻵ': 'لا' };
export interface Letter { ch: string; v: number }
export interface Word { text: string; letters: Letter[]; sum: number }
export interface Result { words: Word[]; total: number; count: number }
/** the letters of a text with their values, word by word */
export function compute(text: string, t: Table, order: Order): Result {
  const tab = t[order]; const words: Word[] = [];
  for (const raw of text.replace(MARKS_RE, '').split(/[\s،,.؛;:!؟?()«»"'\-–—_/\\]+/)) {
    if (!raw) continue; const letters: Letter[] = [];
    for (const c of [...raw]) for (const f of [...(FOLD[c] ?? c)]) { const v = tab[f]; if (v !== undefined) letters.push({ ch: f, v }); }
    if (letters.length) words.push({ text: raw, letters, sum: letters.reduce((a, l) => a + l.v, 0) });
  }
  return { words, total: words.reduce((a, w) => a + w.sum, 0), count: words.reduce((a, w) => a + w.letters.length, 0) };
}
