/**
 * The figures of the strip of symbols are the emoji of the keyboards (Android and iPhone), all of them: the file `emoji.json` holds each emoji with its Arabic name and its Arabic keywords (the CLDR
 * annotations of the Unicode consortium). A word that is written is looked for in the names (best) and the keywords, in its forms (with the article, a clitic letter, a pronoun, a plural ending).
 * The figures that the strip has always known by name (ring, horse, sun…) keep their emoji (ICON_EMOJI), the rest are found in the file; nothing is looked for on the internet.
 */
import { normalize, tokens } from './arabic';
import { keys } from './hikam';
import { dialectVariants } from './dialect';
export interface EmojiRow { e: string; name: string; kw: string }
export interface EmojiIndex { rows: EmojiRow[]; name: Map<string, number[]>; kw: Map<string, number[]>; exact: Map<string, string> }
const norm = (s: string) => normalize(s.replace(/^علم:\s*/, ''));
export function buildEmoji(h: [string, string, string][]): EmojiIndex {
  const rows = h.map(([e, name, kw]) => ({ e, name, kw })); const name = new Map<string, number[]>(); const kw = new Map<string, number[]>();
  const put = (m: Map<string, number[]>, w: string, i: number) => { for (const k of keys(w)) { const a = m.get(k); if (a) { if (a[a.length - 1] !== i) a.push(i); } else m.set(k, [i]); } };
  rows.forEach((r, i) => { for (const t of tokens(norm(r.name))) put(name, t, i); for (const t of tokens(normalize(r.kw))) put(kw, t, i); });
  const exact = new Map<string, string>(); for (const r of rows) { const k = tokens(norm(r.name)).map((t) => t.replace(/^ال(?=.{2})/, '')).join(' '); if (k && !exact.has(k)) exact.set(k, r.e); }
  return { rows, name, kw, exact };
}
const isFlag = (e: string) => /^[\u{1F1E6}-\u{1F1FF}]{2}$/u.test(e) || e === '🏳️' || e.startsWith('🏴') || e === '🚩' || e === '🏁' || e === '🎌';
/** the emoji whose whole name is the written phrase («دراجة بخارية»), or '' */
export const exactEmoji = (ix: EmojiIndex, noun: string): string => ix.exact.get(tokens(normalize(noun)).map((t) => t.replace(/^ال(?=.{2})/, '')).join(' ')) ?? '';
/** the emoji of a written noun (one or several words): the best of the names and keywords, or '' */
export function findEmoji(ix: EmojiIndex, noun: string): string {
  const ws = tokens(normalize(noun)).filter((w) => w.length >= 2 && w !== 'ال'); if (!ws.length) return '';
  const score = new Map<number, number>();
  for (const w of ws) {
    const seen = new Map<number, number>();
    for (const k of keys(w)) { for (const i of ix.name.get(k) ?? []) seen.set(i, Math.max(seen.get(i) ?? 0, 6)); for (const i of ix.kw.get(k) ?? []) seen.set(i, Math.max(seen.get(i) ?? 0, 3)); }
    for (const [i, s] of seen) score.set(i, (score.get(i) ?? 0) + s);
  }
  let best = -1; let bs = 0;
  for (const [i, s] of score) {
    const r = ix.rows[i]; const nt = tokens(norm(r.name)).length; let v = s + (norm(r.name) === normalize(noun) ? 8 : 0) - nt * 0.3 - (isFlag(r.e) && !/علم|راية/.test(normalize(noun)) ? 5 : 0) - i / 10000;
    if (ws.length > 1 && s < 3 * ws.length) v -= 4;                                       // a phrase should be met by all its words
    if (v > bs) { bs = v; best = i; }
  }
  if (best >= 0) return ix.rows[best].e;
  try { for (const v of dialectVariants(noun, true).variants.slice(1)) { const e = findEmoji(ix, v); if (e) return e; } } catch { /* none */ }
  return '';
}
/** the flag emoji of a country code */
export const flagEmoji = (code: string): string => /^[A-Z]{2}$/.test(code) ? String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0))) : '🏳️';
/** the emoji of the figures the strip knows by name */
export const ICON_EMOJI: Record<string, string> = {
  sun: '☀️', moon: '🌙', star: '⭐', bell: '🔔', key: '🔑', crown: '👑', book: '📖', house: '🏠', tree: '🌳', sword: '🗡️', apple: '🍎', egg: '🥚', fish: '🐟', bird: '🐦', car: '🚗', ship: '🚢', clock: '🕐', door: '🚪', mountain: '⛰️', cloud: '☁️', flower: '🌸', shirt: '👕', lock: '🔒', eye: '👁️', hand: '✋', heart: '❤️', flame: '🔥', drop: '💧', pen: '🖊️', gem: '💎', rabbit: '🐇', cat: '🐈', dog: '🐕', turtle: '🐢', grape: '🍇', banana: '🍌', cherry: '🍒', carrot: '🥕', wheat: '🌾', bed: '🛏️', lamp: '🪔', umbrella: '☂️', glasses: '👓', bag: '👜', foot: '🦶', anchor: '⚓', axe: '🪓', hammer: '🔨', scissors: '✂️', feather: '🪶', leaf: '🍃', palm: '🌴', cup: '🍷', coffee: '☕', drum: '🥁', trophy: '🏆', flag: '🚩', tent: '⛺', bike: '🚲', plane: '✈️', train: '🚆', scroll: '📜', candy: '🍬', skull: '💀', baby: '👶', snow: '❄️', wind: '💨', wave: '🌊', box: '📦', gift: '🎁', shield: '🛡️', coin: '🪙', bone: '🦴', lightbulb: '💡', rocket: '🚀', brain: '🧠', ear: '👂', fingerprint: '☝️', smile: '😊', zap: '⚡', rainbow: '🌈', ghost: '👻', bomb: '💣',
  laptop: '💻', tv: '📺', monitor: '🖥️', camera: '📷', headphones: '🎧', battery: '🔋', radio: '📻', mic: '🎤', printer: '🖨️', wifi: '📶', fridge: '🧊', washer: '🧺', fan: '🌀', gamepad: '🎮', keyboard: '⌨️', mouse: '🖱️', speaker: '🔊', plug: '🔌', harddrive: '💾', smartphone: '📱', phone: '☎️', video: '📹', film: '🎬', ticket: '🎫', tractor: '🚜', ambulance: '🚑', sailboat: '⛵', taxi: '🚕', tram: '🚋', pickaxe: '⛏️', wrench: '🔧', paintbrush: '🖌️', palette: '🎨', flashlight: '🔦', compass: '🧭', map: '🗺️', globe: '🌍', luggage: '🧳', cake: '🎂', croissant: '🥐', sandwich: '🥪', drumstick: '🍗', nut: '🥜', citrus: '🍊', beer: '🍺', martini: '🍸', glass: '🥛', soda: '🥤', lollipop: '🍭', paw: '🐾', shell: '🐚', hotel: '🏨', school: '🏫', hospital: '🏥', store: '🏪', factory: '🏭', building: '🏢', toilet: '🚽', cigarette: '🚬', antenna: '📡', disc: '💿', piano: '🎹', guitar: '🎸', calculator: '🧮', calendar: '📅', newspaper: '📰', notebook: '📓', thermo: '🌡️', sprout: '🌱', clover: '🍀', shrub: '🌿', trees: '🌲', popcorn: '🍿', friedegg: '🍳', salad: '🥗', bean: '🫘', dessert: '🍰', pot: '🍲', bed2: '🛏️', swords: '⚔️', crosshair: '🎯', siren: '🚨', tentt: '⛺', snowm: '🏔️', sunrise: '🌅', sunset: '🌇', rainc: '🌧️', lightning: '⛈️', tornado: '🌪️', pizza: '🍕', cookie: '🍪', ice: '🍦', soup: '🥣', plate: '🍽️', meat: '🥩', milk: '🥛', bath: '🛁', sofa: '🛋️', chair: '🪑', backpack: '🎒', briefcase: '💼', watch: '⌚', ruler: '📏', pencil: '✏️', paperclip: '📎', magnet: '🧲', pill: '💊', syringe: '💉', doctor: '🩺', dice: '🎲', puzzle: '🧩', scale: '⚖️', telescope: '🔭', flask: '🧪', atom: '⚛️', dna: '🧬', castle: '🏰', church: '⛪', mosque: '🕌', bus: '🚌', truck: '🚚', cog: '⚙️', mail: '✉️', wallet: '👛', banknote: '💵', medal: '🏅', ribbon: '🎀', squirrel: '🐿️', rat: '🐀', bug: '🐛', snail: '🐌', worm: '🪱', dove: '🕊️', fire: '🔥', river: '🏞️', sea: '🌊', rain: '🌧️', night: '🌙', water: '💧', garden: '🌷', wine2: '🍷',
  ring: '💍', ball: '⚽', dress: '👗', snake: '🐍', horse: '🐎',
};
/** the emoji of a brand's kind (a mark is not drawn: the kind of thing it is) */
export const KIND_EMOJI: Record<string, string> = { 'جوال': '📱', 'تقنية': '💻', 'مطعم': '🍔', 'سيارة': '🚗', 'ملابس': '👕', 'مواد غذائية': '🥫', 'متجر': '🛒', 'بنك وشركة': '🏢', 'طيران': '✈️', 'فنادق': '🏨', 'رياضة': '⚽', 'ألعاب وترفيه': '🎮', 'جمال وعناية': '🧴' };
/** a filter that turns an emoji to the colour that was written (the shading stays): grey → sepia → the hue → saturated */
export function tint(hex: string): string {
  const n = parseInt(hex.slice(1), 16); const r = (n >> 16) & 255; const g = (n >> 8) & 255; const b = n & 255; const mx = Math.max(r, g, b); const mn = Math.min(r, g, b);
  if (mx - mn < 24) return mx > 200 ? 'grayscale(1) brightness(2.4)' : mx < 60 ? 'grayscale(1) brightness(0.15)' : `grayscale(1) brightness(${(mx / 150).toFixed(2)})`;
  let h = 0; const d = mx - mn; if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h = Math.round(h * 60 + 360) % 360;
  const l = (mx + mn) / 510; return `grayscale(1) sepia(1) hue-rotate(${(h - 38 + 360) % 360}deg) saturate(${(3 + d / 60).toFixed(1)}) brightness(${(0.55 + l).toFixed(2)})`;
}
