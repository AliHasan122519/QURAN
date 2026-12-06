/**
 * «شريط الرموز» (the box above the tabs): the user writes symbols with their colours and measures («خاتم أحمر، حصان أخضر، فستان أحمر طوله 180»), and each one is drawn as a figure with that description.
 * This file only reads what was written: the noun (which figure), the colour, the shape word, the measure with its unit. Nothing is interpreted and no text is added except the unit the user wrote
 * (or the one that goes with «طول/عرض/ارتفاع» = سنتيمتر, «وزن» = كيلوغرام, «عمر» = سنة).
 */
import { normalize, tokens, queryStem } from './arabic';
import { entityAt, type Entity } from './entities';
import { brandAt } from './brands';
import { dialectVariants } from './dialect';
export interface Figure { noun: string; icon: string; color: string; colorName: string; shape: string; measure: string; count: number; scale: number; tags: string[]; entity?: Entity; word?: string }
const COLORS: Record<string, string> = {
  احمر: '#d62f2f', حمراء: '#d62f2f', حمرا: '#d62f2f', احمره: '#d62f2f', اخضر: '#2e9e4f', خضراء: '#2e9e4f', خضرا: '#2e9e4f', ابيض: '#ffffff', بيضاء: '#ffffff', بيضا: '#ffffff', ازرق: '#2f6fd6', زرقاء: '#2f6fd6', زرقا: '#2f6fd6',
  اصفر: '#f2c200', صفراء: '#f2c200', صفرا: '#f2c200', اسود: '#1b1b1b', سوداء: '#1b1b1b', سودا: '#1b1b1b', برتقالي: '#f28a1c', برتقاليه: '#f28a1c', بنفسجي: '#8a45c8', بنفسجيه: '#8a45c8', وردي: '#f06aa6', ورديه: '#f06aa6',
  بني: '#8a5a33', بنيه: '#8a5a33', رمادي: '#9a9a9a', رماديه: '#9a9a9a', ذهبي: '#d4a017', ذهبيه: '#d4a017', فضي: '#c4c8cc', فضيه: '#c4c8cc', سماوي: '#5ec8f2', تركوازي: '#1fb5a8', كحلي: '#1c2f6b', ارجواني: '#7b1fa2', بيج: '#e0c9a6',
  حديدي: '#8a9097', حديد: '#8a9097', خشبي: '#8a5a33', خشب: '#8a5a33', زجاجي: '#bfe6f2', زجاج: '#bfe6f2', نحاسي: '#b87333', نحاس: '#b87333', لؤلؤي: '#f3efe6', ذهب: '#d4a017', فضه: '#c4c8cc', ماسي: '#b9f2ff', حجري: '#9b9486', ترابي: '#9c7a54', دموي: '#8b0000', قرمزي: '#b3123c', عنابي: '#7b1e3a', زيتوني: '#7a8a2b', خردلي: '#d4a017', نيلي: '#2c3e9e', فيروزي: '#1fb5a8', كاكي: '#b5a642', شفاف: '#e9f3f6', ملون: '#e76f51',
  زهري: '#f48fb1', بمبي: '#f06aa6', لبني: '#5ec8f2', ازرك: '#2f6fd6', كحلى: '#1c2f6b', بنفسج: '#8a45c8', برتقال: '#f28a1c', قهوائي: '#6f4e37', شكلاتي: '#5a3825', عسلي: '#c68e17', زيتي: '#6b6b2a', فسفوري: '#b6ff00', لامع: '#e9e3c9', غامق: '#3a3a3a', اخضرا: '#2e9e4f', ليموني: '#d4e157',
};
const SHAPES: Record<string, string> = { دائري: 'circle', دائره: 'circle', مدور: 'circle', مدورة: 'circle', دايري: 'circle', مربع: 'square', مربعة: 'square', مستطيل: 'rect', مستطيله: 'rect', مثلث: 'triangle', مثلثه: 'triangle', بيضاوي: 'oval', بيضاويه: 'oval', نجمي: 'star' };
const ATTR: Record<string, [string, string]> = { طول: ['طول', 'سنتيمتر'], عرض: ['عرض', 'سنتيمتر'], ارتفاع: ['ارتفاع', 'سنتيمتر'], عمق: ['عمق', 'سنتيمتر'], قطر: ['قطر', 'سنتيمتر'], سمك: ['سمك', 'سنتيمتر'], وزن: ['وزن', 'كيلوغرام'], عمر: ['عمر', 'سنة'], مساحه: ['مساحة', 'متر مربع'] };
const UNITS: Record<string, string> = { سم: 'سنتيمتر', سنتيمتر: 'سنتيمتر', سنتي: 'سنتيمتر', سنتمتر: 'سنتيمتر', متر: 'متر', م: 'متر', امتار: 'متر', مم: 'مليمتر', ملم: 'مليمتر', مليمتر: 'مليمتر', كم: 'كيلومتر', كيلومتر: 'كيلومتر', كيلو: 'كيلوغرام', كجم: 'كيلوغرام', كغ: 'كيلوغرام', كيلوغرام: 'كيلوغرام', كيلوجرام: 'كيلوغرام', جرام: 'غرام', غرام: 'غرام', جم: 'غرام', لتر: 'لتر', سنه: 'سنة', سنوات: 'سنة', سنة: 'سنة', يوم: 'يوم', ايام: 'يوم', ساعه: 'ساعة', ساعات: 'ساعة', دقيقه: 'دقيقة', درجه: 'درجة', بوصه: 'بوصة', انش: 'بوصة', قدم: 'قدم', ذراع: 'ذراع', شبر: 'شبر', باع: 'باع' };
const SIZES: Record<string, number> = { كبير: 1.35, كبيره: 1.35, ضخم: 1.45, ضخمه: 1.45, عملاق: 1.55, عظيم: 1.4, عظيمه: 1.4, طويل: 1.3, طويله: 1.3, صغير: .72, صغيره: .72, دقيق: .65, دقيقه: .65, قصير: .8, قصيره: .8, قزم: .6, ضئيل: .6, صغنون: .65, زغير: .7, زغيره: .7, جامبو: 1.5, واسع: 1.3, عريض: 1.25 };
const COUNTS: Record<string, number> = { واحد: 1, واحده: 1, اثنان: 2, اثنين: 2, اثنتان: 2, زوج: 2, ثلاث: 3, ثلاثه: 3, اربع: 4, اربعه: 4, خمس: 5, خمسه: 5, ست: 6, سته: 6, سبع: 7, سبعه: 7, ثمان: 8, ثمانيه: 8, تسع: 9, تسعه: 9, عشر: 10, عشره: 10, تلات: 3, تلاته: 3, ثنتين: 2, زوجين: 2, دزينه: 12 };
// figure key ← the nouns that name it (with the plural / variant spellings); the article is removed before the lookup
const NOUNS: Record<string, string> = {};
const add = (icon: string, names: string) => names.split(' ').forEach((n) => { if (!(n in NOUNS)) NOUNS[n] = icon; });          // the first name wins (a word of two figures belongs to the first)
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
add('pizza', 'بيتزا'); add('cookie', 'كعك كعكه بسكويت خبز رغيف'); add('ice', 'بوظه'); add('soup', 'شوربه حساء مرق'); add('plate', 'صحن طعام وليمه مائده'); add('meat', 'لحم ذبيحه'); add('milk', 'لبن حليب'); add('bath', 'حمام'); add('sofa', 'اريكه كنبه'); add('chair', 'كرسي عرش'); add('backpack', 'ظهر');
add('briefcase', 'محفظه');  add('ruler', 'مسطره'); add('pencil', 'رصاص'); add('paperclip', 'مشبك'); add('magnet', 'مغناطيس'); add('pill', 'دواء حبه'); add('syringe', 'ابره حقنه'); add('doctor', 'طبيب'); add('dice', 'نرد زهر');
add('puzzle', 'لغز'); add('gavel', 'قاضي حكم'); add('scale', 'ميزان'); add('telescope', 'منظار'); add('flask', 'قارورة قنينه زجاجه'); add('atom', 'ذره'); add('dna', 'جينات'); add('castle', 'قلعه حصن'); add('church', 'كنيسه معبد'); add('mosque', 'مسجد جامع'); add('bus', 'حافله باص');
add('truck', 'شاحنه'); add('cog', 'مسنن'); add('phone', 'هاتف جوال'); add('mail', 'مظروف'); add('wallet', 'محفظة نقود'); add('banknote', 'ورقه نقديه'); add('medal', 'وسام ميدالية'); add('ribbon', 'شريط حبل خيط'); add('squirrel', 'سنجاب'); add('rat', 'فار جرذ');
add('bug', 'حشره ذبابه نمله'); add('snail', 'حلزون'); add('worm', 'دوده دود'); add('bee', 'نحله'); add('spider', 'عنكبوت'); add('lion', 'اسد سبع'); add('cow', 'بقره ثور'); add('sheep', 'خروف غنم شاه'); add('camel', 'جمل ناقه بعير ابل'); add('wolf', 'ذئب'); add('fox', 'ثعلب'); add('elephant', 'فيل');
add('monkey', 'قرد'); add('dove', 'حمام'); add('fire', 'حريق'); add('road', 'طريق درب'); add('bridge', 'جسر'); add('city', 'مدينه'); add('well', 'بئر'); add('river', 'نهر وادي'); add('sea', 'يم'); add('rain', 'غيث'); add('night', 'ليل'); add('hair', 'شعر'); add('tooth', 'سن اسنان ضرس');
add('mouth', 'فم'); add('nose', 'انف'); add('head', 'رأس راس'); add('bone', 'عظام'); add('water', 'بركه'); add('garden', 'بستان حديقه'); add('fruit', 'فاكهه ثمره'); add('bread', 'عيش'); add('honey', 'عسل'); add('salt', 'ملح'); add('wine2', 'خمر');
add('laptop', 'لابتوب لاب حاسوب كمبيوتر حاسب كمبيوترات');
add('tv', 'تلفزيون تلفاز تلفزيونات تلفزة تلفزيون شاشه');
add('monitor', 'شاشة مونيتور');
add('camera', 'كاميرا كاميرات تصوير مصور');
add('headphones', 'سماعه سماعات هيدفون');
add('battery', 'بطاريه بطاريات');
add('radio', 'راديو مذياع');
add('mic', 'ميكروفون مايك');
add('printer', 'طابعه');
add('wifi', 'واي فاي شبكه انترنت');
add('fridge', 'ثلاجه براد فريزر ثلاجات');
add('washer', 'غساله غسالات');
add('ac', 'مكيف تكييف سبلت مكيفات');
add('fan', 'مروحه مراوح');
add('microwave', 'مايكرويف ميكروويف');
add('gamepad', 'لعبه بلايستيشن');
add('keyboard', 'كيبورد لوحه');
add('mouse', 'ماوس فاره');
add('speaker', 'مكبر سماعه');
add('plug', 'فيش قابس');
add('cable', 'سلك كيبل');
add('usb', 'فلاشه');
add('harddrive', 'هارد قرص');
add('cpu', 'معالج');
add('server', 'سيرفر خادم');
add('tablet', 'تابلت ايباد');
add('smartphone', 'موبايل جوال تلفون هاتف جهاز جوالات هواتف');
add('video', 'فيديو مقطع');
add('film', 'فلم فيلم سينما');
add('ticket', 'تذكره بطاقه');
add('tractor', 'تراكتور جرار');
add('forklift', 'رافعه');
add('ambulance', 'اسعاف سيارة اسعاف');
add('sailboat', 'شراع');
add('taxi', 'تاكسي اجره');
add('tram', 'ترام مترو');
add('shovel', 'مجرفه جاروف مسحاه');
add('pickaxe', 'معول كريك');
add('wrench', 'ربط');
add('drill', 'مثقاب دريل');
add('paintbrush', 'فرشاه');
add('palette', 'لوحه الوان');
add('flashlight', 'كشاف');
add('binoculars', 'دربيل');
add('compass', 'بوصله');
add('map', 'خريطه');
add('globe', 'كره ارضيه عالم دنيا');
add('luggage', 'شنطه سفر حقائب');
add('cake', 'كيكه كيك');
add('croissant', 'كرواسون');
add('sandwich', 'ساندويش شاورما');
add('drumstick', 'دجاجه فرخ');
add('nut', 'جوز لوز');
add('citrus', 'ليمون برتقال برتقاله');
add('beer', 'بيره');
add('martini', 'كاس شراب');
add('glass', 'كوب كاسه استكانه');
add('soda', 'عصير مشروب');
add('lollipop', 'مصاصه');
add('paw', 'اثر');
add('shell', 'صدفه محار');
add('hotel', 'فندق نزل');
add('school', 'مدرسه جامعه');
add('hospital', 'مستشفى مصحه');
add('store', 'دكان محل سوق متجر بقاله');
add('factory', 'مصنع');
add('building', 'عمارة عماره برج مبنى ناطحه');
add('fence', 'سور');
add('signpost', 'لافته');
add('lampdesk', 'سراج');
add('toilet', 'مرحاض');
add('cigarette', 'سيجاره');
add('radar', 'رادار');
add('antenna', 'هوائي');
add('disc', 'اسطوانه');
add('piano', 'بيانو');
add('guitar', 'قيثاره');
add('calculator', 'آله حاسبه');
add('calendar', 'تقويم');
add('newspaper', 'جريده');
add('notebook', 'دفتر');
add('eraser', 'ممحاه');
add('stamp', 'ختم');
add('thermo', 'حراره');
add('sprout', 'نبته براعم');
add('clover', 'برسيم');
add('shrub', 'شجيره');
add('trees', 'غابه اشجار');
add('popcorn', 'فشار');
add('friedegg', 'بيضه مقليه');
add('salad', 'سلطه');
add('bean', 'فول حمص');
add('dessert', 'حلويات');
add('pot', 'قدر طنجره');
add('heater', 'مدفاه دفاية');
add('blinds', 'ستاره');
add('bed2', 'سرير');
add('table', 'طاوله ترابيزه');
add('dumbbell', 'دمبل');
add('swords', 'سيوف');
add('crosshair', 'هدف');
add('siren', 'انذار');
add('anvil', 'سندان');
add('tentt', 'مخيم');
add('snowm', 'جبل ثلجي');
add('sunrise', 'شروق فجر');
add('sunset', 'غروب مغرب');
add('rainc', 'مطره');
add('lightning', 'رعد');
add('tornado', 'اعصار');
add('truck', 'لوري تريلا وانيت دينا'); add('car', 'كار مركبه مركبات عربيه'); add('bike', 'سيكل بسكليت'); add('ship', 'باخره'); add('plane', 'جت'); add('tractor', 'بلدوزر'); add('smartphone', 'سمارت'); add('laptop', 'نوت بوك');
/** nouns of two or three words that mean something else than their first word («كرة أرضية» is not a ball): the whole phrase names the figure, and the encyclopedia is asked for the whole phrase */
const PHRASES: Record<string, string> = {};
const phrase = (icon: string, names: string) => names.split('،').forEach((n) => { PHRASES[normalize(n)] = icon; });
phrase('globe', 'كره ارضيه،الكره الارضيه،كوكب الارض،خريطه العالم،مجسم الارض'); phrase('ball', 'كره قدم،كره سله،كره طائره،كره يد،كره تنس،كره بلياردو،كره غولف،كره الثلج'); phrase('fire', 'كره نار،كره لهب');
phrase('eye', 'عين ماء،عين فرن،عين الشمس،عين الحسود'); phrase('house', 'بيت شعر،بيت عنكبوت،بيت ابيض'); phrase('drop', 'ماء الورد،ماء زمزم،ماء البحر'); phrase('plane', 'طياره ورق،طياره حربيه،طائره ورقيه');
phrase('car', 'سياره اسعاف،سياره شرطه،سياره اجره،سياره رياضيه،سياره دفع رباعي'); phrase('smartphone', 'جوال ذكي،هاتف ذكي،هاتف محمول،جهاز جوال'); phrase('cigarette', 'سيجاره الكترونيه،سجاره،شيشه،نارجيله،معسل،فيب،ارجيله');
phrase('scale', 'ميزان عدل،ميزان حراره'); phrase('moon', 'قمر صناعي،هلال رمضان،بدر التمام'); phrase('coin', 'عمله معدنيه،عمله ذهبيه،قطعه نقديه'); phrase('flag', 'علم السعوديه،رايه بيضاء');
const phraseAt = (ws: string[], i: number): { icon: string; n: number } | null => { for (let n = Math.min(3, ws.length - i); n >= 2; n--) { const k = normalize(ws.slice(i, i + n).map((x) => x.replace(/^ال(?=.{3})/, '')).join(' ')); const icon = PHRASES[k]; if (icon) return { icon, n }; } return null; };
/** a word the lists do not know, read in the way the user speaks: the standard word of the same meaning that the dictionary of dialects gives, if it names a figure */
const viaDialect = (w: string): string => { try { for (const v of dialectVariants(w, true).variants.slice(1)) for (const t of normalize(v).split(' ')) { const ic = NOUNS[baseStem(t)]; if (ic) return ic; } } catch { /* none */ } return ''; };
const baseStem = (w: string) => queryStem(normalize(w));
/** the form of the word the dictionary knows: itself, then without a plural / pronoun ending, then the feminine form */
const stem = (w: string): string => { const b = baseStem(w); if (NOUNS[b] !== undefined || COLORS[b] !== undefined || SHAPES[b] !== undefined || SIZES[b] !== undefined) return b; for (const e of ['ات', 'ون', 'ين', 'ان', 'ها', 'هم', 'ه', 'ي', 'ا']) if (b.length - e.length >= 3 && b.endsWith(e)) { const r = b.slice(0, -e.length); for (const c of [r, r + 'ه']) if (NOUNS[c] !== undefined) return c; } return b; };
const isNum = (t: string) => /^[0-9٠-٩]+(?:[.,٫][0-9٠-٩]+)?$/.test(t);
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const toWest = (s: string) => s.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d))).replace('٫', '.');
const STOP = new Set(['ذو', 'ذات', 'فيه', 'له', 'لها', 'بحجم', 'حجمه', 'حجمها', 'بطول', 'بعرض', 'بارتفاع', 'وبطول', 'من', 'في', 'على', 'مع', 'بلون', 'لونه', 'لونها', 'شكله', 'شكلها', 'ال', 'شكل']);
/** the figures of what was written, in the order of writing */
export function figures(raw: string): Figure[] {
  const out: Figure[] = []; type Cur = { noun: string[]; icon: string; color: string; colorName: string; shape: string; measure: string; attr: [string, string] | null; count: number; scale: number; tags: string[] };
  let cur: Cur | null = null;
  const start = () => { cur = { noun: [], icon: '', color: '', colorName: '', shape: '', measure: '', attr: null, count: 1, scale: 1, tags: [] }; };
  const flush = () => { if (cur && (cur.noun.length || cur.icon)) out.push({ noun: cur.noun.join(' '), icon: cur.icon, color: cur.color, colorName: cur.colorName, shape: cur.shape, measure: cur.measure, count: cur.count, scale: cur.scale, tags: cur.tags }); cur = null; };
  const parts = raw.split(/[\n\r،,؛;/|]+|\s+ـ\s+|\s-\s|\s+–\s|\s+—\s/);
  for (const part of parts) {
    const ws = part.replace(/[()«»"]/g, ' ').trim().split(/\s+/).filter(Boolean); if (!ws.length) continue; flush(); start();
    const nounAt = (k: number) => !!ws[k] && NOUNS[stem(ws[k])] !== undefined;
    for (let i = 0; i < ws.length; i++) {
      if (['بنك', 'مصرف', 'البنك', 'المصرف', 'مدينه', 'مدينة', 'دوله', 'دولة', 'عمله', 'عملة', 'علم', 'شعار', 'شعارات', 'فرع'].includes(ws[i]) && ws[i + 1] && entityAt(ws, i + 1)) continue;
      const bh = brandAt(ws, i); const sw = stem(ws[i]);
      if (bh && !isNum(ws[i]) && !entityAt(ws, i) && !(bh.n === 1 && (NOUNS[sw] !== undefined || COLORS[sw] !== undefined || SHAPES[sw] !== undefined || SIZES[sw] !== undefined))) { flush(); out.push({ noun: bh.e.label, icon: '', color: '', colorName: '', shape: '', measure: '', count: 1, scale: 1, tags: bh.model ? [bh.model] : [], entity: bh.e, word: ws.slice(i, i + bh.n - (bh.model ? bh.model.split(' ').length : 0)).join(' ') }); i += bh.n - 1; start(); continue; }
      const ph = phraseAt(ws, i); if (ph) { const c0 = cur!; if (c0.icon && c0.noun.length) { flush(); start(); } cur!.icon = ph.icon; cur!.noun.push(ws.slice(i, i + ph.n).join(' ')); i += ph.n - 1; continue; }
      const hit = entityAt(ws.map((x) => (x.length > 2 && x.startsWith('و') && !entityAt([x], 0) ? x.slice(1) : x)), i);
      if (hit && !isNum(ws[i])) { flush(); out.push({ noun: hit.e.label, icon: '', color: '', colorName: '', shape: '', measure: '', count: 1, scale: 1, tags: [], entity: hit.e, word: ws.slice(i, i + hit.n).join(' ') }); i += hit.n - 1; start(); continue; }
      const raw0 = ws[i]; const conj = raw0.length > 1 && raw0.startsWith('و') && !COLORS[stem(raw0)] && !NOUNS[stem(raw0)] && (NOUNS[stem(raw0.slice(1))] !== undefined);
      const w = conj ? raw0.slice(1) : raw0; const s = stem(w); const n = normalize(w); const c = cur!;
      if (raw0 === 'و' || (conj && c.noun.length)) { if (c.noun.length && (raw0 !== 'و' || nounAt(i + 1))) { flush(); start(); } if (raw0 === 'و') continue; }
      const c2 = cur!;
      if (isNum(w)) {                                                                       // a measure (with its unit, or the unit of the attribute before it) or a count (a number before a noun)
        const unitTok = ws[i + 1] ? UNITS[stem(ws[i + 1])] ?? UNITS[normalize(ws[i + 1])] : undefined;
        if (!unitTok && !c2.attr && nounAt(i + 1)) { c2.count = Math.min(12, Math.max(1, Math.round(Number(toWest(w))))) || 1; continue; }
        const last = out[out.length - 1]; if (!c2.noun.length && last?.entity) { last.measure = `${toWest(w)}${unitTok ? ' ' + unitTok : ''}`; if (unitTok) i++; continue; }          // «100 ريال»: the number belongs to the money before it
        const unit = unitTok ?? c2.attr?.[1] ?? ''; if (unitTok) i++; c2.measure = `${toWest(w)}${unit ? ' ' + unit : ''}`; c2.attr = null; continue;
      }
      if (!n) continue;
      if (COUNTS[n] && (nounAt(i + 1) || (ws[i + 1] && ws[i + 1].length > 1))) { c2.count = COUNTS[n]; continue; }
      const attr = ATTR[n.replace(/(?:ه|ها|هما|هم)$/, '')] ?? ATTR[n]; if (attr) { c2.attr = attr; continue; }
      if (STOP.has(n)) continue;
      if (SIZES[n]) { c2.scale = SIZES[n]; continue; }
      const colorKey = COLORS[n] ? n : COLORS[s] ? s : (n === 'بيضه' || n === 'بيضة') && c2.noun.length ? 'بيضاء' : '';
      if (colorKey) { c2.color = COLORS[colorKey]; c2.colorName = w; continue; }
      if (SHAPES[n]) { c2.shape = SHAPES[n]; continue; }
      if (NOUNS[s] && !c2.icon) { c2.icon = NOUNS[s]; c2.noun.push(w); continue; }
      if (NOUNS[s] && c2.icon && c2.noun.length) { flush(); start(); cur!.icon = NOUNS[s]; cur!.noun.push(w); continue; }
      if (!c2.icon && !c2.noun.length) { const dv = viaDialect(w); if (dv) { c2.icon = dv; c2.noun.push(w); continue; } }
      if (c2.icon) c2.tags.push(w); else c2.noun.push(w);                                  // after the noun: a detail the user gave (kept as a word under the figure); before it: part of the name
    }
  }
  flush(); return out;
}
void tokens;
