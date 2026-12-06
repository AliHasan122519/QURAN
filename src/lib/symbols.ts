/**
 * «شريط الرموز» (the box above the tabs): the user writes symbols with their colours and measures («خاتم أحمر، حصان أخضر، فستان أحمر طوله 180»), and each one is drawn as a figure with that description.
 * This file only reads what was written: the noun (which figure), the colour, the shape word, the measure with its unit. Nothing is interpreted and no text is added except the unit the user wrote
 * (or the one that goes with «طول/عرض/ارتفاع» = سنتيمتر, «وزن» = كيلوغرام, «عمر» = سنة).
 */
import { normalize, tokens, queryStem } from './arabic';
export interface Figure { noun: string; icon: string; color: string; colorName: string; shape: string; measure: string }
const COLORS: Record<string, string> = {
  احمر: '#d62f2f', حمراء: '#d62f2f', حمرا: '#d62f2f', احمره: '#d62f2f', اخضر: '#2e9e4f', خضراء: '#2e9e4f', خضرا: '#2e9e4f', ابيض: '#ffffff', بيضاء: '#ffffff', بيضا: '#ffffff', ازرق: '#2f6fd6', زرقاء: '#2f6fd6', زرقا: '#2f6fd6',
  اصفر: '#f2c200', صفراء: '#f2c200', صفرا: '#f2c200', اسود: '#1b1b1b', سوداء: '#1b1b1b', سودا: '#1b1b1b', برتقالي: '#f28a1c', برتقاليه: '#f28a1c', بنفسجي: '#8a45c8', بنفسجيه: '#8a45c8', وردي: '#f06aa6', ورديه: '#f06aa6',
  بني: '#8a5a33', بنيه: '#8a5a33', رمادي: '#9a9a9a', رماديه: '#9a9a9a', ذهبي: '#d4a017', ذهبيه: '#d4a017', فضي: '#c4c8cc', فضيه: '#c4c8cc', سماوي: '#5ec8f2', تركوازي: '#1fb5a8', كحلي: '#1c2f6b', ارجواني: '#7b1fa2', بيج: '#e0c9a6',
  زهري: '#f48fb1', اخضرا: '#2e9e4f', ليموني: '#d4e157',
};
const SHAPES: Record<string, string> = { دائري: 'circle', دائره: 'circle', مدور: 'circle', مدورة: 'circle', دايري: 'circle', مربع: 'square', مربعة: 'square', مستطيل: 'rect', مستطيله: 'rect', مثلث: 'triangle', مثلثه: 'triangle', بيضاوي: 'oval', بيضاويه: 'oval', نجمي: 'star' };
const ATTR: Record<string, [string, string]> = { طول: ['طول', 'سنتيمتر'], عرض: ['عرض', 'سنتيمتر'], ارتفاع: ['ارتفاع', 'سنتيمتر'], عمق: ['عمق', 'سنتيمتر'], قطر: ['قطر', 'سنتيمتر'], سمك: ['سمك', 'سنتيمتر'], وزن: ['وزن', 'كيلوغرام'], عمر: ['عمر', 'سنة'], مساحه: ['مساحة', 'متر مربع'] };
const UNITS: Record<string, string> = { سم: 'سنتيمتر', سنتيمتر: 'سنتيمتر', سنتي: 'سنتيمتر', سنتمتر: 'سنتيمتر', متر: 'متر', م: 'متر', امتار: 'متر', مم: 'مليمتر', ملم: 'مليمتر', مليمتر: 'مليمتر', كم: 'كيلومتر', كيلومتر: 'كيلومتر', كيلو: 'كيلوغرام', كجم: 'كيلوغرام', كغ: 'كيلوغرام', كيلوغرام: 'كيلوغرام', كيلوجرام: 'كيلوغرام', جرام: 'غرام', غرام: 'غرام', جم: 'غرام', لتر: 'لتر', سنه: 'سنة', سنوات: 'سنة', سنة: 'سنة', يوم: 'يوم', ايام: 'يوم', ساعه: 'ساعة', ساعات: 'ساعة', دقيقه: 'دقيقة', درجه: 'درجة', بوصه: 'بوصة', انش: 'بوصة', قدم: 'قدم', ذراع: 'ذراع', شبر: 'شبر', باع: 'باع' };
// figure key ← the nouns that name it (with the plural / variant spellings); the article is removed before the lookup
const NOUNS: Record<string, string> = {};
const add = (icon: string, names: string) => names.split(' ').forEach((n) => { NOUNS[n] = icon; });
add('ring', 'خاتم خواتم دبله دبلة'); add('horse', 'حصان خيل فرس جواد افراس خيول مهر'); add('sun', 'شمس'); add('moon', 'قمر هلال بدر'); add('star', 'نجم نجمه نجوم كوكب'); add('ball', 'كره كرة بلونه بالون');
add('bell', 'جرس اجراس'); add('dress', 'فستان ثوب جلباب عباءه عباية رداء'); add('shirt', 'قميص تيشرت'); add('key', 'مفتاح مفاتيح'); add('crown', 'تاج اكليل'); add('book', 'كتاب مصحف دفتر'); add('house', 'بيت دار منزل غرفه قصر');
add('tree', 'شجره شجرة نخله نخلة اشجار'); add('sword', 'سيف خنجر سكين'); add('apple', 'تفاح تفاحه تفاحة'); add('egg', 'بيض بيضه بيضة'); add('fish', 'سمك سمكه حوت'); add('bird', 'طير طائر عصفور حمامه حمامة غراب صقر'); add('car', 'سياره سيارة عربه');
add('ship', 'سفينه سفينة مركب قارب'); add('clock', 'ساعه ساعة'); add('door', 'باب'); add('mountain', 'جبل جبال'); add('cloud', 'سحاب سحابه غيم'); add('flower', 'وردة ورده زهره زهرة'); add('lock', 'قفل'); add('eye', 'عين');
add('hand', 'يد كف'); add('heart', 'قلب'); add('flame', 'نار لهب شعله'); add('drop', 'ماء قطره قطرة مطر دمع'); add('pen', 'قلم'); add('gem', 'جوهره جوهرة ماس الماس لؤلؤ'); add('rabbit', 'ارنب'); add('cat', 'قطه قطة هر');
add('dog', 'كلب'); add('snake', 'ثعبان حيه حية افعى'); add('turtle', 'سلحفاه'); add('grape', 'عنب'); add('banana', 'موز'); add('cherry', 'كرز'); add('carrot', 'جزر'); add('wheat', 'قمح سنبله'); add('bed', 'سرير فراش');
add('lamp', 'مصباح سراج'); add('umbrella', 'مظله'); add('glasses', 'نظاره'); add('bag', 'حقيبه شنطه كيس'); add('foot', 'قدم'); add('anchor', 'مرساه'); add('axe', 'فاس'); add('hammer', 'مطرقه'); add('scissors', 'مقص');
add('feather', 'ريشه'); add('leaf', 'ورقه ورق'); add('palm', 'نخيل'); add('cup', 'كاس كأس'); add('coffee', 'قهوه فنجان'); add('drum', 'طبل'); add('trophy', 'كاس كأس'); add('flag', 'علم راية'); add('tent', 'خيمه');
add('bike', 'دراجه'); add('plane', 'طياره طائره'); add('train', 'قطار'); add('scroll', 'رسالة رساله'); add('candy', 'حلوى'); add('skull', 'جمجمه'); add('baby', 'طفل رضيع مولود'); add('snow', 'ثلج'); add('wind', 'ريح هواء');
add('wave', 'موج بحر'); add('box', 'صندوق'); add('gift', 'هديه'); add('shield', 'درع ترس'); add('coin', 'مال دينار درهم ريال عمله'); add('bone', 'عظم'); add('lightbulb', 'فكره'); add('rocket', 'صاروخ'); add('brain', 'عقل');
add('ear', 'اذن'); add('fingerprint', 'بصمه'); add('smile', 'وجه'); add('crescent', 'هلال'); add('zap', 'برق صاعقه'); add('rainbow', 'قوس'); add('ghost', 'شبح'); add('bomb', 'قنبله'); add('anchor', 'مرساه');
const stem = (w: string) => { const n = normalize(w); return queryStem(n); };
const isNum = (t: string) => /^[0-9٠-٩]+(?:[.,٫][0-9٠-٩]+)?$/.test(t);
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const toWest = (s: string) => s.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d))).replace('٫', '.');
const STOP = new Set(['ذو', 'ذات', 'فيه', 'له', 'لها', 'بحجم', 'حجمه', 'حجمها', 'بطول', 'بعرض', 'بارتفاع', 'وبطول', 'من', 'في', 'على', 'مع', 'بلون', 'لونه', 'لونها', 'شكله', 'شكلها', 'ال', 'شكل']);
/** the figures of what was written, in the order of writing */
export function figures(raw: string): Figure[] {
  const out: Figure[] = []; let cur: { noun: string[]; icon: string; color: string; colorName: string; shape: string; measure: string; attr: [string, string] | null } | null = null;
  const start = () => { cur = { noun: [], icon: '', color: '', colorName: '', shape: '', measure: '', attr: null }; };
  const flush = () => { if (cur && (cur.noun.length || cur.icon)) out.push({ noun: cur.noun.join(' '), icon: cur.icon, color: cur.color, colorName: cur.colorName, shape: cur.shape, measure: cur.measure }); cur = null; };
  const parts = raw.split(/[\n\r،,؛;/|]+|\s+ـ\s+|\s-\s|\s+–\s|\s+—\s/);
  for (const part of parts) {
    const ws = part.replace(/[()«»"]/g, ' ').trim().split(/\s+/).filter(Boolean); if (!ws.length) continue; flush(); start();
    for (let i = 0; i < ws.length; i++) {
      const raw0 = ws[i]; const conj = raw0.length > 1 && raw0.startsWith('و') && !COLORS[stem(raw0)] && !NOUNS[stem(raw0)] && (NOUNS[stem(raw0.slice(1))] !== undefined);
      const w = conj ? raw0.slice(1) : raw0; const s = stem(w); const n = normalize(w);
      if (raw0 === 'و' || (conj && cur!.noun.length)) { if (cur!.noun.length && (raw0 !== 'و' || (ws[i + 1] && NOUNS[stem(ws[i + 1])]))) { flush(); start(); } if (raw0 === 'و') continue; }
      // a number (with its unit and the attribute word before it)
      if (isNum(w)) { const unitTok = ws[i + 1] ? UNITS[stem(ws[i + 1])] ?? UNITS[normalize(ws[i + 1])] : undefined; const unit = unitTok ?? cur!.attr?.[1] ?? ''; if (unitTok) i++; cur!.measure = `${toWest(w)}${unit ? ' ' + unit : ''}`; cur!.attr = null; continue; }
      if (!n) continue;
      const attr = ATTR[n.replace(/(?:ه|ها|هما|هم)$/, '')] ?? ATTR[n]; if (attr) { cur!.attr = attr; continue; }
      if (STOP.has(n)) continue;
      const colorKey = COLORS[n] ? n : COLORS[s] ? s : (n === 'بيضه' || n === 'بيضة') && cur!.noun.length ? 'بيضاء' : '';
      if (colorKey) { cur!.color = COLORS[colorKey]; cur!.colorName = w; continue; }
      if (SHAPES[n]) { cur!.shape = SHAPES[n]; continue; }
      if (NOUNS[s] && !cur!.icon) { cur!.icon = NOUNS[s]; cur!.noun.push(w); continue; }
      if (NOUNS[s] && cur!.icon && cur!.noun.length) { flush(); start(); cur!.icon = NOUNS[s]; cur!.noun.push(w); continue; }
      cur!.noun.push(w);
    }
  }
  flush(); return out;
}
void tokens;
