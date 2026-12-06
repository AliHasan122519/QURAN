import { useMemo, useState } from 'react';
import { Anchor, Apple, Axe, Baby, Bed, Bell, Bike, Bird, Bomb, Bone, BookOpen, Box, Brain, Cat, Cherry, Candy, Car, Carrot, Cloud, Coffee, Coins, Crown, Dog, DoorClosed, Drum, Ear, Egg, Eye, Feather, Fingerprint, Fish, Flag, Flame, Flower2, Footprints, Gem, Ghost, Gift, Glasses, Grape, Hammer, Hand, Heart, House, KeyRound, Lamp, Leaf, Lightbulb, Lock, Moon, Mountain, Palmtree, PenLine, Plane, Rabbit, Rainbow, Rocket, Scissors, ScrollText, Shield, Ship, Shirt, ShoppingBag, Skull, Smile, Snowflake, Star, Sun, Sword, Tent, Train, TreeDeciduous, Trophy, Turtle, Umbrella, Wheat, Wind, Waves, Wine, Zap, Banana, Clock, Droplet } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { figures, type Figure } from '../lib/symbols';

const LUCIDE: Record<string, LucideIcon> = { sun: Sun, moon: Moon, star: Star, bell: Bell, key: KeyRound, crown: Crown, book: BookOpen, house: House, tree: TreeDeciduous, sword: Sword, apple: Apple, egg: Egg, fish: Fish, bird: Bird, car: Car, ship: Ship, clock: Clock, door: DoorClosed, mountain: Mountain, cloud: Cloud, flower: Flower2, shirt: Shirt, lock: Lock, eye: Eye, hand: Hand, heart: Heart, flame: Flame, drop: Droplet, pen: PenLine, gem: Gem, rabbit: Rabbit, cat: Cat, dog: Dog, turtle: Turtle, grape: Grape, banana: Banana, cherry: Cherry, carrot: Carrot, wheat: Wheat, bed: Bed, lamp: Lamp, umbrella: Umbrella, glasses: Glasses, bag: ShoppingBag, foot: Footprints, anchor: Anchor, axe: Axe, hammer: Hammer, scissors: Scissors, feather: Feather, leaf: Leaf, palm: Palmtree, cup: Wine, coffee: Coffee, drum: Drum, trophy: Trophy, flag: Flag, tent: Tent, bike: Bike, plane: Plane, train: Train, scroll: ScrollText, candy: Candy, skull: Skull, baby: Baby, snow: Snowflake, wind: Wind, wave: Waves, box: Box, gift: Gift, shield: Shield, coin: Coins, bone: Bone, lightbulb: Lightbulb, rocket: Rocket, brain: Brain, ear: Ear, fingerprint: Fingerprint, smile: Smile, zap: Zap, rainbow: Rainbow, ghost: Ghost, bomb: Bomb };
const INK = '#2b2b2b';

/** the figures drawn by hand (the library has no ring, ball, dress, snake or horse) */
function Custom({ k, c }: { k: string; c: string }) {
  const f = { fill: c, stroke: INK, strokeWidth: 1.1, strokeLinejoin: 'round' as const };
  if (k === 'ring') return <g><circle cx="12" cy="15" r="6" fill="none" stroke={INK} strokeWidth="4.6" /><circle cx="12" cy="15" r="6" fill="none" stroke={c} strokeWidth="3" /><path d="M9 7 L12 2.5 L15 7 L12 10 Z" {...f} /></g>;
  if (k === 'ball') return <g><circle cx="12" cy="12" r="9.5" {...f} /><path d="M3 9c6 3 12 3 18 0M3 15c6-3 12-3 18 0M12 2.5v19" fill="none" stroke={INK} strokeWidth=".9" /></g>;
  if (k === 'dress') return <path d="M9 2 L7 8 L9.5 10 L4.5 22 H19.5 L14.5 10 L17 8 L15 2 L12 5 Z" {...f} />;
  if (k === 'snake') return <g><path d="M4 20 C3 12 12 15 12 10 C12 5 18 6 19 9" fill="none" stroke={INK} strokeWidth="4.4" strokeLinecap="round" /><path d="M4 20 C3 12 12 15 12 10 C12 5 18 6 19 9" fill="none" stroke={c} strokeWidth="3" strokeLinecap="round" /><circle cx="19.5" cy="8.5" r="2" {...f} /><circle cx="20" cy="8" r=".5" fill={INK} /></g>;
  if (k === 'horse') return <g {...f}><path d="M3.5 11 C1 12 1 17 2.2 19 L3.5 18 C3 16 3.2 13.5 4.5 12.5 Z" /><rect x="4" y="9.5" width="13" height="6.5" rx="3" /><rect x="5" y="15" width="2" height="6.5" rx=".8" /><rect x="8.2" y="15" width="2" height="6.5" rx=".8" /><rect x="12" y="15" width="2" height="6.5" rx=".8" /><rect x="15" y="15" width="2" height="6.5" rx=".8" /><path d="M14.5 11 L17.5 3.5 L19.5 4 L21.8 6.2 L21.8 8.6 L19.8 9 L18.4 11.8 Z" /><path d="M17.5 3.5 L18.2 1.4 L19.4 3.6 Z" /><circle cx="20" cy="6" r=".5" fill={INK} stroke="none" /></g>;
  return null;
}
const CUSTOM = new Set(['ring', 'ball', 'dress', 'snake', 'horse']);
function shapePath(sh: string): JSX.Element | null {
  if (sh === 'circle') return <circle cx="12" cy="12" r="10.5" />; if (sh === 'square') return <rect x="2" y="2" width="20" height="20" rx="2" />; if (sh === 'rect') return <rect x="1" y="6" width="22" height="12" rx="2" />;
  if (sh === 'triangle') return <path d="M12 2 L22.5 21 H1.5 Z" />; if (sh === 'oval') return <ellipse cx="12" cy="12" rx="10.5" ry="7" />; if (sh === 'star') return <path d="M12 1.5 L15 8.5 L22.5 9.2 L16.8 14.2 L18.6 21.6 L12 17.6 L5.4 21.6 L7.2 14.2 L1.5 9.2 L9 8.5 Z" />; return null;
}
function Fig({ f }: { f: Figure }) {
  const c = f.color || '#c9b27a'; const Ic = LUCIDE[f.icon]; const known = !!Ic || CUSTOM.has(f.icon); const sh = shapePath(f.shape || (known ? '' : 'square'));
  const light = c.toLowerCase() === '#ffffff' || c.toLowerCase() === '#f2c200' || c === '#e0c9a6' || c === '#c4c8cc' || c === '#d4e157';
  return (
    <figure className="sym-fig">
      <svg viewBox="0 0 24 24" width="92" height="92" role="img" aria-label={`${f.noun}${f.colorName ? ' ' + f.colorName : ''}`}>
        {sh && <g fill={known ? c : c} fillOpacity={known ? 0.22 : 1} stroke={known ? c : INK} strokeWidth={known ? 1 : 1.1} strokeLinejoin="round">{sh}</g>}
        {known && (Ic ? <g transform={sh ? 'translate(5.5 5.5) scale(.55)' : ''}><Ic size={24} color={INK} fill={c} fillOpacity={0.92} strokeWidth={1.4} absoluteStrokeWidth={false} /></g> : <g transform={sh ? 'translate(5.5 5.5) scale(.55)' : ''}><Custom k={f.icon} c={c} /></g>)}
        {!known && <text x="12" y="13.8" textAnchor="middle" fontSize={f.noun.length > 6 ? 3.6 : 4.6} fontWeight="700" fill={light ? INK : '#fff'}>{f.noun}</text>}
      </svg>
      {f.measure && <figcaption className="sym-cap">{f.measure}</figcaption>}
    </figure>
  );
}
/** the box above the tabs: symbols are written, each is drawn beside the others with its colour and its measure */
export function SymbolStrip() {
  const [q, setQ] = useState(''); const figs = useMemo(() => figures(q), [q]);
  return (
    <section className="sym-box" aria-label="الرموز">
      <label className="sr" htmlFor="q-sym">اكتب هنا</label>
      <textarea id="q-sym" rows={2} dir="rtl" value={q} placeholder="اكتب هنا" onChange={(e) => setQ(e.target.value)} />
      {figs.length > 0 && <div className="sym-row" role="group" aria-live="polite">{figs.map((f, i) => <Fig key={i} f={f} />)}</div>}
    </section>
  );
}
