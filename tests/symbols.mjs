// «شريط الرموز» (src/lib/symbols.ts): what is read from what the user writes — the noun (the figure), the colour, the shape word and the measure with its unit.  usage: node tests/symbols.mjs
import { build } from 'esbuild'; import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const out = join(mkdtempSync(join(tmpdir(), 'sym-')), 't.mjs');
await build({ stdin: { contents: `export * from '${process.cwd()}/src/lib/symbols';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error' });
const { figures } = await import(out);
let fails = 0; const log = (ok, what, d = '') => { if (!ok) fails++; console.log(ok ? 'PASS' : 'FAIL', '|', what, d ? '— ' + d : ''); };
const j = (s) => JSON.stringify(figures(s).map((f) => [f.icon, f.colorName, f.shape, f.measure]));
let f = figures('خاتم أحمر، حصان أخضر، شمس بيضاء، كرة زرقاء، جرس دائري أصفر');
log(f.length === 5 && f.map((x) => x.icon).join() === 'ring,horse,sun,ball,bell', 'five symbols with their figures, in the order written', f.map((x) => x.icon).join());
log(f[0].color === '#d62f2f' && f[1].color === '#2e9e4f' && f[2].color === '#ffffff' && f[3].color === '#2f6fd6' && f[4].color === '#f2c200' && f[4].shape === 'circle', 'colours and the shape word');
f = figures('فستان أحمر طوله 180'); log(f.length === 1 && f[0].icon === 'dress' && f[0].measure === '180 سنتيمتر', 'a dress, red, its length 180 → «180 سنتيمتر»', j('فستان أحمر طوله 180'));
f = figures('شمس بيضة'); log(f.length === 1 && f[0].icon === 'sun' && f[0].color === '#ffffff', '«بيضة» after a noun is the colour (white)', j('شمس بيضة'));
f = figures('بيضة'); log(f.length === 1 && f[0].icon === 'egg', '«بيضة» alone is the egg');
f = figures('رجل أخضر ٥ متر'); log(f.length === 1 && f[0].icon === '' && f[0].noun === 'رجل' && f[0].measure === '5 متر', 'an unknown noun keeps its word, Arabic digits become 0-9 and the unit written is kept', j('رجل أخضر ٥ متر'));
f = figures('قلم أزرق وكتاب أحمر'); log(f.length === 2 && f[0].icon === 'pen' && f[1].icon === 'book' && f[1].color === '#d62f2f', 'two symbols joined by «و»', j('قلم أزرق وكتاب أحمر'));
f = figures('جبل وزنه 5 وسيف طوله 90 سم'); log(f.length === 2 && f[0].measure === '5 كيلوغرام' && f[1].measure === '90 سنتيمتر', 'the unit follows the attribute (weight → kg) or the one written (سم → سنتيمتر)', j('جبل وزنه 5 وسيف طوله 90 سم'));
f = figures('   '); log(f.length === 0, 'nothing written, nothing drawn');
console.log(fails ? `FAILED: ${fails}` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
