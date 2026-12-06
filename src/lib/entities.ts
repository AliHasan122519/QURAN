/**
 * What the strip of symbols knows by NAME and draws as a flag: the countries (their Arabic names come from the system's own names of regions, with the usual short and colloquial names added),
 * the cities (of a country: its flag, the city and the country written under it), the currencies (the flag of the country that issues it, the name and the sign of the currency), and the banks
 * (the flag of the country of the bank, its name under it — a bank's logo is not drawn: logos are marks that are not ours to copy).
 */
import { normalize, tokens, queryStem } from './arabic';
export type Kind = 'country' | 'city' | 'currency' | 'bank' | 'brand';
export interface Entity { kind: Kind; code: string; label: string; sub?: string; symbol?: string; query?: string }
const key = (t: string) => tokens(normalize(t)).map(queryStem).join(' ');
let MAP: Map<string, Entity> | null = null; let NAMES: Map<string, string> | null = null;
const regionName = (c: string): string => { try { return new Intl.DisplayNames(['ar'], { type: 'region' }).of(c) ?? c; } catch { return c; } };
const ALIAS: [string, string][] = [['السعودية', 'SA'], ['المملكة', 'SA'], ['الامارات', 'AE'], ['امريكا', 'US'], ['أمريكا', 'US'], ['اميركا', 'US'], ['بريطانيا', 'GB'], ['انجلترا', 'GB'], ['إنجلترا', 'GB'], ['المتحدة', 'GB'], ['روسيا', 'RU'], ['ايران', 'IR'], ['كوريا', 'KR'], ['تشيك', 'CZ'], ['التشيك', 'CZ'], ['هولندا', 'NL'], ['سويسرا', 'CH'], ['اسبانيا', 'ES'], ['ألمانيا', 'DE'], ['المانيا', 'DE'], ['فرنسا', 'FR'], ['ايطاليا', 'IT'], ['اليابان', 'JP'], ['الصين', 'CN'], ['الهند', 'IN'], ['باكستان', 'PK'], ['تركيا', 'TR'], ['مصر', 'EG'], ['السودان', 'SD'], ['اليمن', 'YE'], ['العراق', 'IQ'], ['سوريا', 'SY'], ['لبنان', 'LB'], ['الاردن', 'JO'], ['فلسطين', 'PS'], ['الكويت', 'KW'], ['قطر', 'QA'], ['البحرين', 'BH'], ['عمان', 'OM'], ['ليبيا', 'LY'], ['تونس', 'TN'], ['الجزائر', 'DZ'], ['المغرب', 'MA'], ['موريتانيا', 'MR'], ['الصومال', 'SO'], ['جيبوتي', 'DJ'], ['كندا', 'CA'], ['استراليا', 'AU'], ['البرازيل', 'BR'], ['الارجنتين', 'AR'], ['المكسيك', 'MX'], ['اندونيسيا', 'ID'], ['ماليزيا', 'MY'], ['سنغافورة', 'SG'], ['تايلاند', 'TH'], ['الفلبين', 'PH'], ['افغانستان', 'AF'], ['بنغلاديش', 'BD'], ['جنوب افريقيا', 'ZA'], ['نيجيريا', 'NG'], ['اثيوبيا', 'ET'], ['اوكرانيا', 'UA'], ['بولندا', 'PL'], ['اليونان', 'GR'], ['السويد', 'SE'], ['النرويج', 'NO'], ['الدنمارك', 'DK'], ['فنلندا', 'FI'], ['البرتغال', 'PT'], ['بلجيكا', 'BE'], ['النمسا', 'AT'], ['ايرلندا', 'IE'], ['اوروبا', 'EU'], ['الاتحاد الاوروبي', 'EU']];
const CITIES: Record<string, string> = {
  SA: 'الرياض جدة مكة المكرمة المدينة المنورة الدمام الخبر الظهران الطائف تبوك أبها خميس مشيط بريدة حائل جازان نجران الجبيل ينبع القطيف الأحساء الهفوف عرعر سكاكا الباحة الخرج نيوم رابغ', AE: 'دبي أبوظبي الشارقة عجمان', QA: 'الدوحة', BH: 'المنامة', OM: 'مسقط صلالة', KW: 'مدينة الكويت',
  IQ: 'بغداد البصرة الموصل أربيل', SY: 'دمشق حلب حمص', LB: 'بيروت', JO: 'عمّان', EG: 'القاهرة الإسكندرية الجيزة', SD: 'الخرطوم', YE: 'صنعاء عدن', TN: 'تونس', MA: 'الرباط الدار البيضاء مراكش فاس', DZ: 'الجزائر العاصمة', MR: 'نواكشوط', SO: 'مقديشو', LY: 'بنغازي',
  GB: 'لندن مانشستر ليفربول برمنغهام', FR: 'باريس مرسيليا ليون', DE: 'برلين ميونخ فرانكفورت هامبورغ', IT: 'روما ميلانو البندقية نابولي', ES: 'مدريد برشلونة إشبيلية', RU: 'موسكو', TR: 'إسطنبول أنقرة إزمير', IR: 'طهران مشهد أصفهان',
  US: 'نيويورك واشنطن لوس أنجلوس شيكاغو هيوستن ميامي لاس فيغاس', JP: 'طوكيو أوساكا كيوتو', CN: 'بكين شنغهاي هونغ كونغ', IN: 'نيودلهي مومباي بنغالور', PK: 'إسلام آباد كراتشي لاهور', BD: 'دكا', ID: 'جاكرتا', MY: 'كوالالمبور', SG: 'سنغافورة', AU: 'سيدني ملبورن', CA: 'تورنتو أوتاوا فانكوفر مونتريال',
  GR: 'أثينا', AT: 'فيينا', NL: 'أمستردام', BE: 'بروكسل', CH: 'جنيف زيورخ', SE: 'ستوكهولم', NO: 'أوسلو', AF: 'كابول', KR: 'سيول', TH: 'بانكوك', PH: 'مانيلا', BR: 'ساو باولو ريو دي جانيرو برازيليا', AR: 'بوينس آيرس', MX: 'مكسيكو سيتي', ZA: 'جوهانسبرغ كيب تاون', NG: 'لاغوس', ET: 'أديس أبابا', UA: 'كييف', PL: 'وارسو', PT: 'لشبونة', IE: 'دبلن', DK: 'كوبنهاغن', FI: 'هلسنكي',
};
const CURRENCIES: [string, string][] = [['SAR', 'SA'], ['USD', 'US'], ['EUR', 'EU'], ['GBP', 'GB'], ['AED', 'AE'], ['KWD', 'KW'], ['BHD', 'BH'], ['OMR', 'OM'], ['QAR', 'QA'], ['EGP', 'EG'], ['JOD', 'JO'], ['LBP', 'LB'], ['SYP', 'SY'], ['IQD', 'IQ'], ['TRY', 'TR'], ['JPY', 'JP'], ['CNY', 'CN'], ['INR', 'IN'], ['RUB', 'RU'], ['KRW', 'KR'], ['CHF', 'CH'], ['CAD', 'CA'], ['AUD', 'AU'], ['PKR', 'PK'], ['MAD', 'MA'], ['DZD', 'DZ'], ['TND', 'TN'], ['LYD', 'LY'], ['SDG', 'SD'], ['YER', 'YE'], ['IRR', 'IR'], ['BRL', 'BR'], ['MXN', 'MX'], ['ZAR', 'ZA'], ['IDR', 'ID'], ['MYR', 'MY'], ['SGD', 'SG'], ['THB', 'TH'], ['BDT', 'BD'], ['NGN', 'NG'], ['SEK', 'SE'], ['NOK', 'NO'], ['DKK', 'DK'], ['PLN', 'PL'], ['UAH', 'UA'], ['AFN', 'AF']];
const CUR_SHORT: [string, string][] = [['ريال', 'SAR'], ['دولار', 'USD'], ['يورو', 'EUR'], ['جنيه', 'EGP'], ['استرليني', 'GBP'], ['باوند', 'GBP'], ['درهم', 'AED'], ['دينار', 'KWD'], ['ين', 'JPY'], ['يوان', 'CNY'], ['روبيه', 'INR'], ['ليره', 'TRY'], ['فرنك', 'CHF'], ['روبل', 'RUB'], ['وون', 'KRW'], ['ريال سعودي', 'SAR'], ['ريال قطري', 'QAR'], ['ريال عماني', 'OMR'], ['ريال يمني', 'YER'], ['ريال ايراني', 'IRR'], ['دينار كويتي', 'KWD'], ['دينار بحريني', 'BHD'], ['دينار اردني', 'JOD'], ['دينار عراقي', 'IQD'], ['دينار تونسي', 'TND'], ['دينار جزائري', 'DZD'], ['دينار ليبي', 'LYD'], ['درهم اماراتي', 'AED'], ['درهم مغربي', 'MAD'], ['جنيه مصري', 'EGP'], ['جنيه سوداني', 'SDG'], ['جنيه استرليني', 'GBP'], ['ليره تركيه', 'TRY'], ['ليره لبنانيه', 'LBP'], ['ليره سوريه', 'SYP'], ['دولار امريكي', 'USD'], ['دولار كندي', 'CAD'], ['دولار استرالي', 'AUD'], ['فرنك سويسري', 'CHF'], ['هللة', 'SAR'], ['هلله', 'SAR']];
const BANKS: [string, string, string][] = [
  ['SA', 'مصرف الراجحي', 'الراجحي الراجحي'], ['SA', 'البنك الأهلي السعودي', 'الاهلي السعودي الاهلي snb'], ['SA', 'بنك الرياض', 'بنك الرياض'], ['SA', 'البنك السعودي البريطاني (ساب)', 'ساب البنك السعودي البريطاني'], ['SA', 'مصرف الإنماء', 'الانماء'], ['SA', 'بنك البلاد', 'بنك البلاد'], ['SA', 'بنك الجزيرة', 'بنك الجزيره'],
  ['SA', 'البنك السعودي الفرنسي', 'بنك السعودي الفرنسي الفرنسي'], ['SA', 'البنك العربي الوطني', 'العربي الوطني'], ['SA', 'البنك السعودي للاستثمار', 'السعودي للاستثمار'], ['SA', 'البنك المركزي السعودي (ساما)', 'ساما البنك المركزي السعودي مؤسسه النقد'], ['SA', 'بنك الأول', 'بنك الاول'], ['SA', 'اس تي سي باي', 'stc pay'],
  ['AE', 'بنك الإمارات دبي الوطني', 'الامارات دبي الوطني'], ['AE', 'بنك أبوظبي الأول', 'ابوظبي الاول'], ['AE', 'بنك دبي الإسلامي', 'دبي الاسلامي'], ['QA', 'بنك قطر الوطني', 'قطر الوطني'], ['KW', 'بنك الكويت الوطني', 'الكويت الوطني'], ['KW', 'بيت التمويل الكويتي', 'بيتك'], ['EG', 'البنك الأهلي المصري', 'الاهلي المصري'], ['EG', 'بنك مصر', 'بنك مصر'], ['JO', 'البنك العربي', 'البنك العربي'],
  ['GB', 'إتش إس بي سي', 'hsbc اتش اس بي سي'], ['GB', 'باركليز', 'باركليز'], ['GB', 'ستاندرد تشارترد', 'ستاندرد تشارترد'], ['US', 'سيتي بنك', 'سيتي بنك ستي بنك'], ['US', 'جي بي مورغان', 'جي بي مورغان'], ['US', 'بنك أوف أمريكا', 'بنك اوف امريكا'], ['US', 'ويلز فارغو', 'ويلز فارغو'], ['US', 'غولدمان ساكس', 'غولدمان ساكس'], ['US', 'مورغان ستانلي', 'مورغان ستانلي'],
  ['DE', 'دويتشه بنك', 'دويتشه بنك'], ['CH', 'يو بي إس', 'يو بي اس ubs'], ['CH', 'كريدي سويس', 'كريدي سويس'], ['FR', 'بي إن بي باريبا', 'بي ان بي باريبا'], ['FR', 'سوسيتيه جنرال', 'سوسيتيه جنرال'], ['ES', 'سانتاندير', 'سانتاندير'], ['CN', 'البنك الصناعي والتجاري الصيني', 'icbc البنك الصناعي والتجاري الصيني'], ['CN', 'بنك الصين', 'بنك الصين'], ['JP', 'ميتسوبيشي يو إف جي', 'ميتسوبيشي'], ['IN', 'بنك الهند الحكومي', 'بنك الهند'], ['TR', 'بنك زراعات', 'زراعات'],
];
const flagCodes = (): string[] => { const out: string[] = []; for (let a = 65; a <= 90; a++) for (let b = 65; b <= 90; b++) { const c = String.fromCharCode(a, b); if (regionName(c) !== c) out.push(c); } return out; };
const currencyName = (c: string): string => { try { return new Intl.DisplayNames(['ar'], { type: 'currency' }).of(c) ?? c; } catch { return c; } };
const currencySign = (c: string): string => { try { return new Intl.NumberFormat('ar', { style: 'currency', currency: c, currencyDisplay: 'narrowSymbol' }).formatToParts(1).find((p) => p.type === 'currency')?.value.replace(/[‏‎]/g, '').trim() ?? c; } catch { return c; } };
function build(): Map<string, Entity> {
  const m = new Map<string, Entity>(); const put = (name: string, e: Entity) => { const k = key(name); if (k && !m.has(k)) m.set(k, e); };
  const cn = new Map<string, string>(); for (const c of flagCodes()) cn.set(c, regionName(c)); NAMES = cn;
  for (const [alias, code] of ALIAS) if (cn.has(code)) put(alias, { kind: 'country', code, label: cn.get(code)! });
  for (const [code, name] of cn) put(name, { kind: 'country', code, label: name });
  for (const [code, list] of Object.entries(CITIES)) for (const city of splitCities(list)) put(city, { kind: 'city', code, label: city, sub: cn.get(code) });
  for (const [cur, code] of CURRENCIES) put(currencyName(cur), { kind: 'currency', code, label: currencyName(cur), symbol: currencySign(cur) });
  for (const [alias, cur] of CUR_SHORT) { const code = CURRENCIES.find((x) => x[0] === cur)?.[1]; if (code) put(alias, { kind: 'currency', code, label: currencyName(cur), symbol: currencySign(cur) }); }
  const SKIP = new Set(['الاول', 'الوطني', 'بنك', 'البنك', 'العربي', 'مصر', 'الصين', 'الهند', 'قطر', 'الكويت', 'الامارات', 'دبي', 'ابوظبي', 'السعودي']);
  for (const [code, label, names] of BANKS) {                                                    // a bank: its full name, the name without «بنك/مصرف», the name in the brackets, and its one-word names
    const al = new Set<string>([label, label.replace(/^(?:ال)?(?:بنك|مصرف)\s+/, ''), label.replace(/\s*\(.*\)\s*/, ''), (/\((.+)\)/.exec(label) ?? [])[1] ?? '']);
    for (const w of names.split(' ')) if (w.length >= 3 && !SKIP.has(key(w))) al.add(w);
    const base = label.replace(/\s*\(.*\)\s*/, '').replace(/^(?:ال)?(?:بنك|مصرف)\s+/, ''); for (const p of ['بنك', 'مصرف', 'البنك', 'المصرف']) al.add(`${p} ${base}`);
    for (const nm of al) if (nm && !SKIP.has(key(nm))) put(nm, { kind: 'bank', code, label, sub: cn.get(code) });
  }
  return m;
}
/** the cities of the list, the two-word ones kept together (a city's name is written with spaces: «مكة المكرمة»، «خميس مشيط») */
const TWO = ['مكة المكرمة', 'المدينة المنورة', 'خميس مشيط', 'لوس أنجلوس', 'لاس فيغاس', 'هونغ كونغ', 'نيو دلهي', 'نيودلهي', 'الدار البيضاء', 'الجزائر العاصمة', 'مدينة الكويت', 'ساو باولو', 'ريو دي جانيرو', 'بوينس آيرس', 'مكسيكو سيتي', 'كيب تاون', 'أديس أبابا', 'إسلام آباد', 'كوالالمبور'];
function splitCities(list: string): string[] { let s = list; const out: string[] = []; for (const t of TWO) if (s.includes(t)) { out.push(t); s = s.replace(t, ' '); } return [...out, ...s.split(/\s+/).filter(Boolean)]; }
/** an entity named by 1–4 words starting at `i` of `ws`: the longest name first; returns it and how many words it took */
export function entityAt(ws: string[], i: number): { e: Entity; n: number } | null {
  if (!MAP) MAP = build();
  let max = Math.min(4, ws.length - i); for (let k = 0; k < max; k++) if (/[0-9٠-٩]/.test(ws[i + k])) { max = k; break; }          // a number is never part of a name
  for (let n = max; n >= 1; n--) { const e = MAP.get(key(ws.slice(i, i + n).join(' '))); if (e) return { e, n }; }
  return null;
}
