// «حساب الجمل» (src/lib/abjad.ts) on the REAL table of the content: known values of the abjad, the two orders, the folding of the written forms of the letters.
// usage: node tests/abjad.mjs   (needs the esbuild that comes with vite)
import { build } from 'esbuild'; import { readFileSync, mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'abj-')); const out = join(dir, 't.mjs');
await build({ stdin: { contents: `export * from '${process.cwd()}/src/lib/abjad';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error' });
const { compute, parseTable } = await import(out);
const rows = JSON.parse(readFileSync('content/jummal.json', 'utf8')).h.map(([ref, text, explanation]) => ({ ref, text, explanation })); const T = parseTable(rows);
let fails = 0; const log = (ok, what, d = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', '|', what, d ? '— ' + d : ''); };
const v = (s, o = 'east') => compute(s, T, o).total;
log(rows.length === 28 && Object.values(T.east).reduce((a, b) => a + b, 0) === 5995 && Object.values(T.west).reduce((a, b) => a + b, 0) === 5995, 'the table: 28 letters, 5995 in both orders');
log(v('محمد') === 92 && v('الله') === 66 && v('علي') === 110 && v('أحمد') === 53, 'known values: محمد 92، الله 66، علي 110، أحمد 53', [v('محمد'), v('الله'), v('علي'), v('أحمد')].join(' '));
log(v('بسم الله الرحمن الرحيم') === 786, 'the basmala is 786', String(v('بسم الله الرحمن الرحيم')));
log(compute('بسم الله الرحمن الرحيم', T, 'east').words.map((w) => w.sum).join(',') === '102,66,329,289', 'word by word: 102, 66, 329, 289');
log(v('مُحَمَّدٌ') === 92 && v('ﷲ') === 66, 'marks are ignored, a doubled letter counts once (محمّد = 92), the ligature ﷲ is الله');
log(v('سعد') === 134 && v('سعد', 'west') === 374 && v('غ') === 1000 && v('غ', 'west') === 900 && v('ش', 'west') === 1000, 'the western order: س 300 ص 60 ض 90 ظ 800 غ 900 ش 1000');
log(v('أإآٱ') === 4 && v('ة') === 5 && v('ى') === 10 && v('ؤ') === 6 && v('ئ') === 10 && v('ء') === 1, 'the written forms of the letters are folded (أ إ آ ٱ ء = 1، ة = 5، ى ئ = 10، ؤ = 6)');
log(v('لا') === 31 && v('ﻻ') === 31, 'lam-alif is two letters');
log(v('abc 123') === 0 && compute('abc 123', T, 'east').words.length === 0, 'Latin letters and digits are not counted');
log(v('پچژگ') === 2 + 3 + 7 + 20, 'Persian letters are read as their Arabic letters');
log(compute('عبد الله', T, 'east').count === 7 && compute('عبد الله', T, 'east').words.length === 2, 'the count of letters and words');
console.log(fails ? `FAILED: ${fails}` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
