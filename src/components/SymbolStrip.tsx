import { useEffect, useMemo, useState } from 'react';
import { Shapes } from 'lucide-react';
import { figures, type Figure } from '../lib/symbols';
import { buildEmoji, exactEmoji, findEmoji, flagEmoji, colorMatrix, filterId, ICON_EMOJI, KIND_EMOJI, type EmojiIndex } from '../lib/emoji';
import { parseJson } from '../lib/data';

/** the emoji of a figure: a country, a city or a bank by its flag, a brand by its kind, anything else by its name (the emoji of the keyboards) */
function emojiOf(f: Figure, ix: EmojiIndex | null): string {
  const e = f.entity;
  if (e) { if (e.kind === 'brand') return KIND_EMOJI[e.sub ?? ''] ?? '🏷️'; if (e.kind === 'bank') return '🏦'; return flagEmoji(e.code); }
  if (ix && !e) for (let n = f.tags.length; n >= 0; n--) { const ex = exactEmoji(ix, [f.noun, ...f.tags.slice(0, n)].join(' ')); if (ex && (n > 0 || f.noun.includes(' '))) return ex; }          // a whole name («دراجة بخارية») before its first word
  if (f.icon && ICON_EMOJI[f.icon]) return ICON_EMOJI[f.icon];
  return ix && f.noun ? findEmoji(ix, f.noun) : '';
}
function Fig({ f, ix }: { f: Figure; ix: EmojiIndex | null }) {
  const e = f.entity; const em = emojiOf(f, ix); const size = Math.round(66 * f.scale); const filter = f.color ? `url(#${filterId(f.color)})` : undefined;
  const cap = e ? (e.kind === 'currency' ? `${e.label}${e.symbol ? ' ' + e.symbol : ''}` : e.kind === 'country' ? e.label : e.kind === 'brand' ? [e.label, ...f.tags].join(' ') : `${e.label} — ${e.sub ?? ''}`.replace(/ — $/, '')) : [f.measure, ...f.tags].filter(Boolean).join(' · ');
  const word = f.word ?? f.noun; const capText = e ? [cap, f.measure].filter(Boolean).join(' · ') : cap; // the word the user wrote stands under the figure
  const one = (k: number) => em
    ? <span key={k} className={`sym-shape${f.shape ? ' sym-shape-' + f.shape : ''}`} style={f.shape && f.color ? ({ '--c': f.color } as React.CSSProperties) : undefined}><span className="sym-emoji" role="img" aria-label={`${f.noun}${f.colorName ? ' ' + f.colorName : ''}`} style={{ fontSize: size, filter }}>{em}</span></span>
    : <span key={k} className="sym-tile" role="img" aria-label={f.noun} style={{ background: f.color || undefined, width: size + 20, height: size + 20 }}>{f.noun}</span>;
  return (
    <figure className="sym-fig">
      <div className="sym-draw">{e?.kind === 'currency' && e.symbol && <b className="sym-cur" aria-hidden="true">{e.symbol}</b>}{Array.from({ length: Math.min(f.count, 12) }, (_, k) => one(k))}{e?.kind === 'bank' && <span className="sym-emoji sym-sub" aria-hidden="true">{flagEmoji(e.code)}</span>}</div>
      {word && <figcaption className="sym-word">{word}</figcaption>}
      {capText && <figcaption className="sym-cap">{capText}</figcaption>}
    </figure>
  );
}
/** the box above the tabs: symbols are written, each is drawn beside the others as its emoji, in the colour written, with its measure */
export function SymbolStrip({ load }: { load: (rel: string) => Promise<ArrayBuffer | null> }) {
  const [q, setQ] = useState(''); const figs = useMemo(() => figures(q), [q]); const [ix, setIx] = useState<EmojiIndex | null>(null); const asked = q.trim().length > 0;
  useEffect(() => { if (!asked || ix) return; let dead = false; load('emoji.json').then((b) => { if (!dead && b) setIx(buildEmoji(parseJson<{ h: [string, string, string][] }>(b).h)); }).catch(() => undefined); return () => { dead = true; }; }, [asked, ix, load]);
  return (
    <section className="sym-box" aria-label="الرموز">
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">{[...new Set(figs.map((f) => f.color).filter(Boolean))].map((c) => <filter key={c} id={filterId(c)} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values={colorMatrix(c)} /></filter>)}</svg>
      <label className="sr" htmlFor="q-sym">اكتب هنا</label>
      <div className="field"><Shapes size={20} className="field-ic" aria-hidden="true" /><input id="q-sym" name="field-symbols" type="text" dir="rtl" autoCorrect="off" autoCapitalize="off" spellCheck={false} data-lpignore="true" data-1p-ignore="true" data-form-type="other" value={q} placeholder="اكتب هنا" autoComplete="off" enterKeyHint="done" onChange={(e) => setQ(e.target.value)} /></div>
      {figs.length > 0 && (
        <div className="sym-marquee" role="group" aria-live="polite" tabIndex={0}>
          <div className="sym-track">
            <div className="sym-set">{figs.map((f, i) => <Fig key={i} f={f} ix={ix} />)}</div>
          </div>
        </div>
      )}
    </section>
  );
}
