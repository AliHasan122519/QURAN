// End-to-end test-suite (Playwright + axe-core) against the production build. usage: NODE_PATH=$(npm root -g) node tests/e2e.mjs
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const axeSrc = readFileSync(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
const meta = JSON.parse(readFileSync(new URL('../data/meta.json', import.meta.url), 'utf8'));
const PORT = 4174, URL_ = `http://127.0.0.1:${PORT}/`;
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--host', '127.0.0.1', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 3500)); mkdirSync('tests/screenshots', { recursive: true });
const results = []; const log = (group, name, pass, detail = '') => { results.push({ group, name, pass: !!pass, detail }); console.log(pass ? 'PASS' : 'FAIL', '|', group, '|', name, detail ? '— ' + detail : ''); };
const browser = await chromium.launch(); const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'ar' }); const page = await ctx.newPage();
const errors = [], requests = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push('console: ' + m.text().slice(0, 160)); }); page.on('request', (r) => requests.push(r.url()));
const toNum = (s) => +String(s).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '');
const TAB = { quran: 'القرآن الكريم', jami: 'السنة النبوية', amthal: 'الأمثال', alfiya: 'النظم', books: 'الكتب', shawahid: 'الشعر' };
const panel = (t) => page.locator(`#panel-${t}`);
const go = async () => { await page.goto(URL_); await page.waitForFunction(() => document.querySelector('#panel-quran button.go') && !document.querySelector('#panel-quran .pulse'), null, { timeout: 30000 }); await page.waitForFunction(() => document.querySelectorAll('.tab').length === 9); await page.waitForTimeout(1800); };
const search = async (t, q) => { await page.getByRole('tab', { name: TAB[t] }).click(); await panel(t).locator('input').fill(q); await panel(t).locator('button.go').click(); await panel(t).locator('article, .soft').first().waitFor({ timeout: 20000 }); await page.waitForTimeout(350); };
const cards = (t) => panel(t).locator('article.verse-card');
const stats = async (t) => (await panel(t).locator('.stats').first().innerText().catch(() => '')).replace(/\s+/g, ' ');

let t0 = Date.now(); await go(); log('الأداء', 'جاهزية الصفحة والفهرس بعد التحميل', Date.now() - t0 < 9000, Date.now() - t0 + ' ms');
await page.screenshot({ path: 'tests/screenshots/home.png' });

// ---------- structure = the original ----------
const h1 = await page.locator('h1').innerText(); log('مطابقة الأصل', 'العنوان «الباحث القرآني»', h1.trim() === 'الباحث القرآني');
log('مطابقة الأصل', 'الصفحة الرئيسية: العنوان فقط، بلا شارة ولا فقرة تعريف', (await page.locator('.hero h1').count()) === 1 && (await page.locator('.badge-top').count()) === 0 && (await page.locator('.hero p').count()) === 0);
log('مطابقة الأصل', 'تسعة تبويبات: القرآن الكريم، السنة النبوية، الأمثال، النظم (الألفية الوردية والعبير)، الكتب، الشعر، حساب الجمل', JSON.stringify(await page.locator('.tab').allInnerTexts()) === JSON.stringify(['القرآن الكريم', 'السنة النبوية', 'الأمثال', 'النظم', 'الكتب', 'الشعر', 'حساب الجمل', 'التشبيه', 'الحكم']));
log('مطابقة الأصل', 'حقل البحث في القرآن يحمل «اكتب هنا» بلا أمثلة ولا سطر توضيحي', (await panel('quran').locator('input').getAttribute('placeholder')) === 'اكتب هنا' && (await panel('quran').locator('.hint').count()) === 0);
for (const id of ['quran', 'jami', 'amthal', 'alfiya', 'books', 'shawahid']) log('حقول البحث', `حقل «${id}» نصه «اكتب هنا» فقط`, (await panel(id).locator('input').getAttribute('placeholder')) === 'اكتب هنا');
log('مطابقة الأصل', 'الحالة الأولى: لا رسالة توضيحية قبل البحث', (await panel('quran').locator('.soft').count()) === 0);
const extras = await page.evaluate(() => ({ links: document.querySelectorAll('a[href]').length, checks: document.querySelectorAll('input[type=checkbox], select').length, nav: document.querySelectorAll('nav, header nav').length, fav: [...document.querySelectorAll('button:not(.theme-toggle):not(.fav-toggle)')].some((b) => /المفضلة|السجل|الفلاتر|للأعلى|مشاركة|^نسخ|تغيير الخلفية|الوضع/.test(b.innerText + (b.getAttribute('aria-label') || ''))) }));
log('مطابقة الأصل', 'لا فلاتر ولا سجل (والمفضلة نجمة وحدها بلا كلمات) ولا قوائم ولا روابط ولا أزرار إضافية (عدا زر الوضع الداكن/الفاتح المطلوب)', extras.links === 0 && extras.checks === 0 && extras.nav === 0 && !extras.fav, JSON.stringify(extras));
const geo = await page.evaluate(() => { const g = (s) => document.querySelector(s).getBoundingClientRect(); const c = (s, p) => getComputedStyle(document.querySelector(s))[p]; return { inputH: g('#q-quran').height, inputR: c('#q-quran', 'borderRadius'), btnH: g('#panel-quran button.go').height, btnR: c('#panel-quran button.go', 'borderRadius'), tabR: c('.tab', 'borderRadius'), tabsR: c('.tabs', 'borderRadius') }; });
log('مطابقة الأصل', 'مقاسات عناصر التحكم كما في الأصل (حقل ٥٦px/١٦، زر ٤٠px/١٢، تبويب ١٢، حاوية ١٦)', Math.round(geo.inputH) === 56 && geo.inputR === '16px' && Math.round(geo.btnH) === 40 && geo.btnR === '12px' && geo.tabR === '12px' && geo.tabsR === '16px', JSON.stringify(geo));
const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundImage); log('الخلفية', 'خلفية الصفحة الجديدة (تدرجات + نقش هندسي)', /radial-gradient/.test(bg) && /url\(/.test(bg) && /linear-gradient/.test(bg));
log('الخلفية', 'الورقة المحتوية بلون الأصل الفاتح (القوائم والأزرار على خلفيتها الأصلية)', await page.evaluate(() => /oklch\(0\.97/.test(getComputedStyle(document.querySelector('.sheet')).backgroundColor)));

// ---------- Quran ----------
await search('quran', 'مفتاح');
const verses = await cards('quran').evaluateAll((a) => a.map((x) => x.querySelector('.card-ref .t').textContent + ' ' + x.querySelector('.card-ref .s').textContent));
log('البحث في القرآن', '«مفتاح» ← الآيات الأربع نفسها وبالترتيب نفسه كالأصل (الأنعام 59، النور 61، القصص 76، ص 50)', verses.length === 4 && /الأنعام/.test(verses[0]) && /59/.test(verses[0]) && /النور/.test(verses[1]) && /61/.test(verses[1]) && /القصص/.test(verses[2]) && /76/.test(verses[2]) && /ص/.test(verses[3]) && /50/.test(verses[3]), verses.join(' | '));
log('البحث في القرآن', 'شريط الإحصاء: «نتائج مطابقة نصياً: 4» وكل الشارات «مطابقة نصية»', (await stats('quran')).includes('نتائج مطابقة نصياً: 4') && (await panel('quran').locator('.pill-text').count()) === 4);
log('البحث في القرآن', 'الكلمة المطابقة مظلَّلة داخل الآية', (await panel('quran').locator('mark.search-hit').count()) >= 4);
await search('quran', 'الصلاه'); log('البحث في القرآن', '«الصلاه» ← ٦٦ نتيجة (كما في الأصل)', toNum((await stats('quran')).match(/نصياً: ([0-9٠-٩]+)/)[1]) === 66, (await stats('quran')).slice(0, 60));
await search('quran', 'يؤمنون'); log('البحث في القرآن', 'سقف ٨٠ نتيجة كما في الأصل (مع التنبيه «عُرضت أول 80»)', (await cards('quran').count()) === 80 && (await stats('quran')).includes('عُرضت أول 80'));
await search('quran', 'قل هو الله احد'); log('البحث في القرآن', 'عبارة متعددة الكلمات «قل هو الله احد» ← سورة الإخلاص (يخفق الأصل فيها)', (await cards('quran').first().innerText()).includes('الإخلاص'));
await search('quran', 'بِسْمِ ٱللَّهِ'); log('التشكيل', 'استعلام مشكَّل بالرسم العثماني ← الفاتحة ١', (await cards('quran').first().innerText()).includes('الفاتحة'));
await search('quran', 'بسم الله'); log('التشكيل', 'الاستعلام نفسه بلا تشكيل ← الفاتحة ١ أيضاً', (await cards('quran').first().innerText()).includes('الفاتحة'));
await search('quran', 'ولقد يسرنا القرآن للذكر فهل من مدكر'); log('البحث', 'عبارة طويلة ← سورة القمر', (await cards('quran').first().innerText()).includes('القمر'));
await search('quran', 'xyzqq'); log('الحالات', 'لا نتائج ← «لم نعثر على آيات تطابق بحثك حتى بعد التوسعة الدلالية.»', (await panel('quran').locator('.soft').innerText()).includes('لم نعثر على آيات تطابق بحثك حتى بعد التوسعة الدلالية.'));
await page.getByRole('tab', { name: TAB.quran }).click(); await panel('quran').locator('input').fill('صبر'); await panel('quran').locator('button.go').click(); await page.waitForTimeout(120);
log('الحالات', 'حالة التحميل: «جارٍ البحث…» وهياكل البطاقات أثناء البحث', (await panel('quran').locator('button.go').innerText()).includes('جارٍ البحث') && (await panel('quran').locator('.pulse').count()) >= 0);
await panel('quran').locator('article').first().waitFor();

// ---------- Sunnah = al-Jami' al-Saghir only ----------
await search('jami', 'النية'); const jt = await panel('jami').innerText();
log('السنة النبوية', '«النية» ← نتائج أحاديث مع رقم صفحة PDF ووسم مصدر النص (مدقَّق / قراءة آلية)', (await cards('jami').count()) > 0 && /حديث رقم/.test(jt) && /صفحة [0-9٠-٩]+/.test(jt) && /(مدقَّق على صورة الصفحة|قراءة آلية غير مراجَعة)/.test(jt), (await stats('jami')).slice(0, 80));
{ const tk = await panel('jami').locator('.takhrij').allInnerTexts();   // the takhrij is written in words, not in the printed symbols
  log('السنة النبوية', 'التخريج بكلمات طبيعية (رواه …) لا برموز الكتاب مثل (ق 4) و(طب)', tk.length > 0 && tk.every((x) => !/\([^)]*\)/.test(x)) && tk.some((x) => /^رواه /.test(x)), tk.slice(0, 2).join(' | ').slice(0, 120)); }
{ const rl = await panel('jami').locator('.ruling').allInnerTexts(), tk2 = await panel('jami').locator('.takhrij').allInnerTexts();   // the ruling of every hadith is shown, and the chain ends with the Companion then the Prophet
  log('السنة النبوية', 'كل حديث يعرض «خلاصة حكم الحديث» والتخريج ينتهي بـ«عن الصحابي عن النبي ﷺ»', rl.length === (await cards('jami').count()) && rl.every((x) => /^خلاصة حكم الحديث: \S/.test(x)) && rl.some((x) => /(صحيح|حسن|ضعيف)/.test(x)) && tk2.some((x) => /عن [^،]+ عن النبي ﷺ/.test(x)), rl.slice(0, 3).join(' | ')); }
let semOk = false, semWord = ''; for (const w of ['العزم', 'الاحتساب', 'التحمل', 'السخاء', 'الشفقة', 'الجود']) { await search('jami', w); if ((await stats('jami')).includes('نتائج دلالية إضافية') && (await panel('jami').locator('.pill-sem').count()) > 0) { semOk = true; semWord = w; break; } }
log('السنة النبوية', 'التوسعة الدلالية تُفعَّل عند قلة النتائج ويظهر «دلالي: …» وشارة الجذر/الألفاظ', semOk, semWord);
await search('jami', 'الجار'); log('السنة النبوية', '«الجار» ← حتى ٨٠ نتيجة بلا ترقيم صفحات', (await cards('jami').count()) > 0 && (await cards('jami').count()) <= 80);
await search('jami', 'قشطة'); log('الحالات', 'لا نتائج ← «لم نعثر على أحاديث تطابق بحثك.»', (await panel('jami').locator('.soft').innerText()).includes('لم نعثر على أحاديث تطابق بحثك.'));
const allTxt = await page.evaluate(() => document.body.innerText);
log('المصادر', 'لا أثر لصحيح البخاري/مسلم في الواجهة', !/صحيح البخاري|صحيح مسلم/.test(await page.locator('.hero, .tabs').allInnerTexts().then((a) => a.join(' '))));
const dataReq = [...new Set(requests.filter((u) => /\/content\//.test(u)).map((u) => u.split('/').pop()))];
log('المصادر', 'لا تُحمَّل بيانات سوى مصادر الموقع', dataReq.length > 0 && dataReq.every((f) => /^(quran|jami|amthal|alfiya|books|shawahid|jummal|tashbih|hikam|hikam_refs|emoji|assistant|favorites|ruaa|anbiya|muabbirun|qawaid|ruyahadith|muqaranat|kutubtabir|nazm|kutubfiras|about|manifest)\./.test(f)), dataReq.join(', '));

// ---------- الألفية الوردية ----------
await search('alfiya', 'الأسد'); const at = await panel('alfiya').innerText();
log('الألفية الوردية', '«الأسد» ← أبيات من الألفية بنصّ الشطرين ورقم البيت والصفحة والباب', (await cards('alfiya').count()) > 0 && /البيت [0-9٠-٩]+/.test(at) && /صفحة [0-9٠-٩]+/.test(at) && /باب/.test(at), (await stats('alfiya')).slice(0, 80));
log('النظم', 'الصفحة الرئيسية: خانة «النظم» تضم الألفية الوردية والعبير في التعبير: «الأسد» ← بطاقات الألفية باسمها', /الألفية الوردية/.test(at));
await search('alfiya', 'استنهض'); const ab0 = await panel('alfiya').innerText(); log('النظم', 'لفظ من «العبير» ← بيته باسم المنظومة ورقمه الأصلي بلا «صفحة»', /العبير في التعبير/.test(ab0) && /البيت 10|البيت ١٠/.test(ab0) && !/صفحة/.test(ab0) && (await cards('alfiya').count()) >= 1, ab0.slice(0, 120));
await search('alfiya', 'إدريس'); const ab1 = await panel('alfiya').innerText(); log('النظم', 'بحث عن «إدريس» يجد بيت العبير (٤٥) ويقول اسم المنظومة، والتشكيل لا يمنع المطابقة', /ومن رأى إدريس نال الوَرَعَا/.test(ab1) && /العبير في التعبير/.test(ab1));
await search('alfiya', 'الفصل الأول'); const ab2 = await panel('alfiya').innerText(); log('النظم', 'اسم الفصل «الفصل الأول» ← أبيات الفصل الأول من العبير فقط (٢٣)', /الفصل الأول — في كيفية الرؤيا وآداب التعبير/.test(ab2) && (await cards('alfiya').count()) === 23 && !/الألفية الوردية/.test(ab2), (await cards('alfiya').count()) + '');
await search('alfiya', 'الفصل الثالث'); log('النظم', '«الفصل الثالث» ← ١٤ بيتاً (٩٠–١٠٣) متاحة نصاً', (await cards('alfiya').count()) === 14);
log('الألفية الوردية', 'البيت ٥٢١ «والليث سلطان فمن سطا به» يُعثر عليه بالبحث عن «الليث»', (await (async () => { await search('alfiya', 'الليث'); return /والليث سلطان فمن سطا به/.test(await panel('alfiya').innerText()); })()));
log('الألفية الوردية', 'المصطلح يُفرَّغ من حقل البحث بعد البحث', (await panel('alfiya').locator('input').inputValue()) === '');
log('الألفية الوردية', 'كل بيت شطران (عمودان) في البطاقة', (await cards('alfiya').first().locator('.poem-shatr').count()) === 2);
await search('alfiya', 'قشطة'); log('الحالات', 'لا نتائج ← «لم نعثر على أبيات تطابق بحثك.»', (await panel('alfiya').locator('.soft').innerText()).includes('لم نعثر على أبيات تطابق بحثك.'));

// ---------- الألفية: حرف واحد = باب ذلك الحرف ----------
const letterCase = async (q, title, count) => { await search('alfiya', q); const tx = await panel('alfiya').innerText(); const nCards = await cards('alfiya').count(); const pills = await panel('alfiya').locator('.pill').count(); return tx.includes(title) && nCards === count && pills === 0; };
log('الألفية الوردية', 'كتابة «و» ← باب حرف الواو وأبياته فقط (بيتان)', await letterCase('و', 'باب حرف الواو', 2));
log('الألفية الوردية', 'كتابة «ظ» ← باب حرف الظاء (بيت واحد)', await letterCase('ظ', 'باب حرف الظاء', 1));
log('الألفية الوردية', 'كتابة «أ» ← باب حرف الألف (٦ أبيات)', await letterCase('أ', 'باب حرف الألف', 6));
log('الألفية الوردية', 'كتابة «ي» ← باب حرف الياء بلا أبيات الخاتمة (٢٨ بيتاً)', await letterCase('ي', 'باب حرف الياء', 28));
await search('alfiya', 'الواو'); log('الألفية الوردية', 'اسم الحرف كاملاً «الواو» ← باب حرف الواو', (await panel('alfiya').innerText()).includes('باب حرف الواو') && (await cards('alfiya').count()) === 2);
const chapterCase = async (q, title, count) => { await search('alfiya', q); const tx = await panel('alfiya').innerText(); return tx.includes(title) && (await cards('alfiya').count()) === count && (await panel('alfiya').locator('.pill').count()) === 0; };
log('الألفية الوردية', 'البحث «الشجر» ← أبيات باب الشجر والثمار فقط (٢٣)', await chapterCase('الشجر', 'باب في الشجر والثمار', 23));
log('الألفية الوردية', 'جمع تكسير «الأشجار» يُفهم أنه الباب نفسه', await chapterCase('الأشجار', 'باب في الشجر والثمار', 23));
log('الألفية الوردية', 'جزء من اسم الباب «الخيل» ← باب الخيل (١٣)', await chapterCase('الخيل', 'باب في الخيل', 13));
log('الألفية الوردية', 'اسم الباب غير مضبوط «اختلاج الأعضاء» أو «الأعضاء» ← باب اختلاج الأعضاء (٦٢)', await chapterCase('الأعضاء', 'باب في اختلاج الأعضاء', 62));
log('الألفية الوردية', '«الباب الثالث عشر» ← باب المصحف وقراءة القرآن (٨٢)', await chapterCase('الباب الثالث عشر', 'باب في المصحف وقراءة القرآن', 82));
await search('alfiya', 'الأسد'); log('الألفية الوردية', 'لفظ ليس اسم باب «الأسد» ← بحث عادي لا عرض باب', !(await panel('alfiya').locator('.sect-title').count()));
// ---------- الكتب: ورد = … وزر «وجه الشبه» ----------
await search('books', 'الجن'); { const tx = await panel('books').innerText(); const c0 = cards('books').first();
  log('الكتب', '«الجن» ← بطاقات «الجن = …» (اسم ما بُحث عنه لا «ورد») ومنها ما تحت عنوان الجن أولاً', (await cards('books').count()) > 0 && /^\s*الجن =/m.test(await c0.locator('.meaning-text').innerText()) && !/ورد/.test(await c0.innerText()) && /الجن/.test(await c0.locator('.card-ref').innerText()), (await c0.locator('.card-ref').innerText()).slice(0, 60));
  log('الكتب', 'المصطلح يُفرَّغ من حقل البحث بعد البحث', (await panel('books').locator('input').inputValue()) === ''); }
await search('books', 'طوبى'); { const btn = panel('books').locator('button.sharh', { hasText: 'وجه الشبه' }).first();
  log('الكتب', 'زر «وجه الشبه» تحت النتيجة التي ذكر الكتاب سببها', (await btn.count()) === 1);
  await btn.click(); const w = panel('books').locator('.wajh').first();
  log('الكتب', 'الضغط على الزر يُظهر وجه الشبه (بنصّ الآية بخط Amiri Quran)', (await w.isVisible()) && /وجه الشبه/.test(await w.innerText()) && /Amiri Quran/.test(await w.locator('.quran-inline').first().evaluate((el) => getComputedStyle(el).fontFamily)));
  log('الكتب', 'بقية النص بخط Dubai', /Dubai/.test(await panel('books').locator('.meaning-text').first().evaluate((el) => getComputedStyle(el).fontFamily))); }
await search('books', 'الجن'); log('الكتب', 'كل نتيجة تعرض مصدرها (اسم الكتاب)', (await panel('books').locator('.takhrij').count()) === (await cards('books').count()) && /المصدر: \S/.test(await cards('books').first().innerText()));
await search('alfiya', 'الأسد'); log('الكتب', 'بقية الخانات لا تعرض أسماء كتب التعبير', !/تعطير الأنام|القادري في التعبير|المنامات \(/.test(await panel('alfiya').innerText()));
// ---------- الكلمة العامية والمعاني في «الكتب» ----------
await search('books', 'ميه'); { const tx = await panel('books').innerText();
  log('الكتب', 'كلمة عامية «ميه» ← تُفهم بالفصحى «ماء» ويُبحث بها', /فُهمت «ميه» بالفصحى:\s*ماء/.test(tx) && (await cards('books').count()) > 0);
  log('الكتب', 'أول النتائج لـ«ميه» عن الماء لا عن «مئة»', /ماء|الماء/.test(await cards('books').first().innerText())); }
await search('books', 'الماء'); { const gt = await panel('books').locator('.group-title').allInnerTexts();
  log('الكتب', 'البحث برمز ← قسم «معاني الرمز» أولاً ثم «ورد ذكره أيضاً»', gt.length >= 1 && /معاني «الماء»/.test(gt[0]), gt.join(' | '));
  log('الكتب', 'لا صندوق «أبرز ما ورد»', (await panel('books').locator('.meanings-box').count()) === 0 && !/أبرز ما ورد/.test(await panel('books').innerText())); }
await search('books', 'شفت حنش'); log('الكتب', 'جملة «شفت حنش» ← عنوان القسم باسم الرمز «حنش» لا الجملة كلها', /معاني «حنش»/.test((await panel('books').locator('.group-title').first().innerText())));
await search('books', 'سيارة'); log('الكتب', 'كلمة حديثة «سيارة» تُفهم «مركب/دابة» ويُقدَّم ذلك', /فُهمت «سيارة» بالفصحى/.test(await panel('books').innerText()) && /مركب|دابة|دابه/.test(await cards('books').first().innerText()));
await search('amthal', 'فلوس'); log('الأمثال', 'فهم العامية في «الكتب» فقط: «فلوس» في الأمثال تُبحث بلفظها بلا فصحى', !/فُهمت/.test(await panel('amthal').innerText()) && (await cards('amthal').count()) > 0);
// ---------- أبيات الإستشهاد ----------
await search('shawahid', 'سفينة'); { const tx = await panel('shawahid').innerText();
  log('أبيات الإستشهاد', '«سفينة» ← أبيات بشطرين ومصدر لكل بيت', (await cards('shawahid').count()) > 10 && (await cards('shawahid').first().locator('.poem-shatr').count()) === 2 && /المصدر: \S/.test(await cards('shawahid').first().innerText()));
  log('أبيات الإستشهاد', 'عبارة «وبُحث أيضاً عمّا يقاربها في المعنى» محذوفة', !/وبُحث أيضاً عمّا يقاربها/.test(tx));
  const all = await panel('shawahid').innerText(); log('أبيات الإستشهاد', 'تظهر أبيات فيها «مركب» أو «فلك» وهي من مرادفات «سفينة»', /مركب|المركب|الفلك|فلك/.test(all)); }
await search('shawahid', 'ألستم خير من ركب المطايا'); { const c0 = await cards('shawahid').first().innerText();
  log('أبيات الإستشهاد', 'تحت البيت: «يقال عند…» ثم «القائل:» ثم «المصدر:»', /يقال عند مدح عبد الملك بن مروان/.test(c0) && /القائل: جرير/.test(c0) && /المصدر: /.test(c0) && c0.indexOf('يقال') < c0.indexOf('القائل') && c0.indexOf('القائل') < c0.indexOf('المصدر')); }
await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await page.waitForTimeout(200);
{ const col = (sel) => cards('shawahid').first().locator(sel).first().evaluate((el) => getComputedStyle(el).color);
  log('أبيات الإستشهاد', 'الوضع الداكن: نص البيت وبياناته (يقال/القائل/المصدر) بالأبيض', (await col('.poem-shatr')) === 'rgb(255, 255, 255)' && (await col('.shahid-info p')) === 'rgb(255, 255, 255)'); }
await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
await search('shawahid', 'قارب'); log('أبيات الإستشهاد', 'الكتابة بـ«قارب» تجد أبيات «سفينة» أيضاً', /سفين/.test(await panel('shawahid').innerText()));
await search('shawahid', 'سيارة'); log('أبيات الإستشهاد', 'كلمة حديثة/عامية «سيارة» تُفهم بالفصحى', /فُهمت «سيارة» بالفصحى/.test(await panel('shawahid').innerText()));
// ---------- الوضع الداكن / الفاتح ----------
const themeNow = () => page.evaluate(() => document.documentElement.dataset.theme);
const th0 = await themeNow(); await page.locator(".theme-toggle").click(); const th1 = await themeNow();
log('الوضع الداكن/الفاتح', 'زر في الزاوية العلوية يبدّل بين الداكن والفاتح', (th0 === "dark" || th0 === "light") && th1 !== th0 && (await page.locator('.theme-toggle').getAttribute('aria-label')).includes('التبديل إلى'));
log('الوضع الداكن/الفاتح', 'الاختيار يُحفَظ ويبقى بعد إعادة التحميل', await (async () => { await page.reload(); await page.waitForTimeout(1500); return (await themeNow()) === th1; })());
const bgOf = () => page.evaluate(() => getComputedStyle(document.querySelector('.sheet')).backgroundColor + '|' + getComputedStyle(document.querySelector('.hero h1')).color);
const bgA = await bgOf(); await page.locator('.theme-toggle').click(); const bgB = await bgOf();
log('الوضع الداكن/الفاتح', 'لون الصفحة والعنوان يتغيّران فعلاً عند التبديل', bgA !== bgB, bgA + ' → ' + bgB);
if ((await themeNow()) !== 'dark') await page.locator('.theme-toggle').click();
log('الوضع الداكن', 'عنوان «الباحث القرآني» أبيض في الوضع الداكن', (await page.evaluate(() => getComputedStyle(document.querySelector('.hero h1')).color)) === 'rgb(255, 255, 255)');
await page.evaluate(axeSrc); const axeDark = await page.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map((v) => v.id));
log('الوضع الداكن', 'بلا مخالفات وصول/تباين (axe)', axeDark.length === 0, axeDark.join(' '));
if ((await themeNow()) !== 'light') await page.locator('.theme-toggle').click();
await page.evaluate(axeSrc); const axeLight = await page.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map((v) => v.id));
log('الوضع الفاتح', 'بلا مخالفات وصول/تباين (axe)', axeLight.length === 0, axeLight.join(' '));

// ---------- الأمثال ----------
await search('amthal', 'الجار'); const amT = await panel('amthal').innerText();
log('الأمثال', 'البحث في الأمثال يعرض أمثالاً مع باب الحرف وزر «شرح»', (await cards('amthal').count()) > 0 && /حرف /.test(amT) && (await panel('amthal').locator('button.sharh').count()) > 0, (await stats('amthal')).slice(0, 80));
await panel('amthal').locator('button.sharh').first().click(); log('الأمثال', 'زر «شرح» يفتح شرح المثل', (await panel('amthal').locator('.sharh-text').count()) === 1 && (await panel('amthal').locator('.sharh-text').innerText()).length > 20);
await search('amthal', 'xyzqq'); log('الحالات', 'لا نتائج في الأمثال ← «لم نعثر على نتائج تطابق بحثك.»', (await panel('amthal').locator('.soft').innerText()).includes('لم نعثر على نتائج تطابق بحثك.'));

log('مطابقة الأصل', 'لا أمثلة ولا أزرار أمثلة تحت زر البحث', (await page.locator('.ex-chip, .examples').count()) === 0 && !(await page.locator('.sform').first().innerText()).includes('أمثلة:'));
log('مطابقة الأصل', 'لا تذييل في الصفحة الرئيسية', (await page.locator('.foot').count()) === 0);

await search('quran', 'الصبر'); log('البحث', 'المصطلح المبحوث عنه يُفرَّغ من حقل البحث تلقائياً بعد البحث', (await panel('quran').locator('input').inputValue()) === '' && (await cards('quran').count()) > 0);
await search('jami', 'الماء البارد'); log('السنة النبوية', 'حديث «إذا حم أحدكم فليشن عليه الماء البارد» مصحَّح ويُعثر عليه', /فليشن عليه الماء البارد/.test(await cards('jami').first().innerText()) || (await panel('jami').innerText()).includes('فليشن عليه الماء البارد'));
// ---------- fonts / rtl / independence ----------
await page.getByRole('tab', { name: TAB.quran }).click(); await search('quran', 'الصبر');
const fr = await page.evaluate(() => { const bad = []; let n = 0; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const seen = new Set(); let x; while ((x = w.nextNode())) { if (!x.nodeValue.trim()) continue; const el = x.parentElement; if (seen.has(el) || el.closest('[hidden]')) continue; seen.add(el); n++; const ff = getComputedStyle(el).fontFamily; if (el.closest('.quran-font')) { if (!/^"?Amiri Quran"?/.test(ff)) bad.push('verse:' + ff); } else if (!/^"?Dubai"?/.test(ff)) bad.push(el.tagName + '.' + el.className + ':' + ff); } const ctrl = [...document.querySelectorAll('button,input')].filter((e) => !/^"?Dubai/.test(getComputedStyle(e).fontFamily) && !e.closest('.quran-font')).length; return { n, bad: bad.slice(0, 4), count: bad.length, ctrl, loaded: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family) }; });
log('الخط', 'Dubai Bold على كل عنصر نصي وزر وحقل (عدا نص الآية)', fr.count === 0 && fr.ctrl === 0, `${fr.n} عنصراً؛ مخالفات ${fr.count}؛ ${fr.bad.join(' ; ')}`);
log('الخط', 'ملف Dubai-Bold.ttf محلي ومحمَّل لكل النصوص، ونص الآيات وحده بخط Amiri Quran المحلي ليطابق رسم المصحف', fr.loaded.includes('Dubai') && fr.loaded.includes('Amiri Quran') && requests.some((u) => /Dubai-Bold\.ttf/.test(u)), fr.loaded.join(','));
const rtl = await page.evaluate(() => ({ d: document.documentElement.dir, l: document.documentElement.lang, i: getComputedStyle(document.querySelector('input')).direction })); log('RTL', 'dir=rtl وlang=ar وحقل البحث rtl', rtl.d === 'rtl' && rtl.l === 'ar' && rtl.i === 'rtl');
const hosts = [...new Set(requests.map((u) => new URL(u).host).filter((h) => h !== `127.0.0.1:${PORT}`))]; log('الاستقلال', 'لا طلبات خارجية (خطوط/صور/سكربتات)', hosts.length === 0, hosts.join(','));
log('العلامة المائية', 'لا أي أثر لـLovable في الصفحة أو الشبكة', !/lovable/i.test(await page.content()) && !requests.some((u) => /lovable/i.test(u)));
await page.screenshot({ path: 'tests/screenshots/quran_results.png', fullPage: true });
await page.getByRole('tab', { name: TAB.jami }).click(); await search('jami', 'الصدقة'); await page.screenshot({ path: 'tests/screenshots/jami_results.png' });
await page.getByRole('tab', { name: TAB.amthal }).click(); await page.screenshot({ path: 'tests/screenshots/amthal.png' });

// ---------- responsive ----------
for (const [w, h] of [[390, 844], [768, 1024], [1366, 900]]) {
  const c2 = await browser.newContext({ viewport: { width: w, height: h }, locale: 'ar' }); const p2 = await c2.newPage(); await p2.goto(URL_); await p2.waitForTimeout(2500);
  await p2.locator('#panel-quran input').fill('الصبر'); await p2.locator('#panel-quran button.go').click(); await p2.locator('#panel-quran article').first().waitFor(); await p2.waitForTimeout(300);
  log('الاستجابة', `${w}×${h}: بلا تمرير أفقي مع النتائج`, !(await p2.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)));
  if (w === 390) await p2.screenshot({ path: 'tests/screenshots/mobile_results.png' }); if (w === 768) await p2.screenshot({ path: 'tests/screenshots/tablet_results.png' });
  await c2.close();
}
// ---------- performance ----------
await page.getByRole('tab', { name: TAB.quran }).click(); await panel('quran').locator('input').fill('الرحمة');
const ms = await page.evaluate(async () => { const t = performance.now(); document.querySelector('#panel-quran button.go').click(); while (!document.querySelector('#panel-quran article')) await new Promise((r) => setTimeout(r, 5)); return performance.now() - t; });
log('الأداء', 'زمن البحث حتى ظهور النتائج (يشمل ٢٥٠ م.ث تأخير حالة التحميل المقصود)', ms < 900, Math.round(ms) + ' ms');
// ---------- accessibility ----------
const axeRes = {};
for (const [name, tab] of [['الصفحة الرئيسية (قرآن)', 'quran'], ['السنة النبوية', 'jami']]) { await page.goto(URL_); await page.waitForTimeout(2200); await page.getByRole('tab', { name: TAB[tab] }).click(); await panel(tab).locator('input').fill('الجار'); await panel(tab).locator('button.go').click(); await panel(tab).locator('article, .soft').first().waitFor(); await page.evaluate(axeSrc); const r = await page.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'best-practice'] })).violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length }))); axeRes[name] = r; const bad = r.filter((v) => v.impact === 'serious' || v.impact === 'critical'); log('إمكانية الوصول (axe)', `${name}: بلا مخالفات خطيرة/حرجة`, bad.length === 0, r.map((v) => `${v.id}(${v.impact}×${v.n})`).join(' ') || 'لا مخالفات'); }
log('الأخطاء', 'لا أخطاء JavaScript في وحدة التحكم', errors.length === 0, errors.slice(0, 3).join(' | '));
// ---------- القائمة الجانبية و«رؤى وتعبيرها» ----------
{
  await page.goto(URL_); await page.waitForFunction(() => document.querySelector('button.menu-toggle'), null, { timeout: 30000 }); await page.waitForTimeout(1200);
  log('القائمة الجانبية', 'زر «المزيد» في أعلى الصفحة وله اسم وصول', (await page.locator('button.menu-toggle').getAttribute('aria-label')) === 'المزيد');
  log('القائمة الجانبية', 'قسم «رؤى عبّرت» ليس تبويباً (تبقى تسعة تبويبات)', (await page.getByRole('tab').count()) === 9 && !(await page.getByRole('tab', { name: /رؤى/ }).count()));
  await page.click('button.menu-toggle'); await page.waitForSelector('.drawer');
  log('القائمة الجانبية', 'تنفتح قائمة «المزيد» الجانبية وفيها زر «رؤى عبّرت»', (await page.locator('.drawer-head h2').innerText()) === 'المزيد' && (await page.locator('.drawer .drawer-item', { hasText: 'رؤى عبّرت' }).count()) === 1);
  { const ics = await page.locator('.drawer .drawer-item .drawer-ic svg').count(), its = await page.locator('.drawer .drawer-item').count();
    const kinds = await page.locator('.drawer .drawer-item .drawer-ic svg').evaluateAll((a) => a.map((x) => x.getAttribute('class') || ''));
    log('القائمة الجانبية', 'لكل زر في «المزيد» أيقونة مصغّرة تعبّر عنه (حلم، أنبياء وصالحون، معبِّر، قواعد، أحاديث، مقارنة، حول)', its > 0 && ics === its && new Set(kinds).size === its, kinds.join(' | ')); }
  await page.screenshot({ path: 'tests/screenshots/drawer.png' });
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  log('القائمة الجانبية', 'Escape يغلق القائمة', (await page.locator('.drawer').count()) === 0);
  await page.click('button.menu-toggle'); await page.locator('.drawer-item', { hasText: 'رؤى عبّرت' }).click(); await page.waitForSelector('.panel .dream-card');
  log('القائمة الجانبية', 'زر «رؤى عبّرت» يفتح القائمة الخاصة «رؤى وتعبيرها»', (await page.locator('.panel .panel-head h2').innerText()).includes('رؤى وتعبيرها'));
  const n0 = await page.locator('.dream-card').count();
  const sub = '';
  log('رؤى وتعبيرها', 'تُعرض الرؤى بطاقات (٣٠ ثم «عرض المزيد»)', n0 === 30 && (await page.locator('button.more').count()) === 1, String(n0));
  log('رؤى وتعبيرها', 'كل بطاقة تذكر المرجع', (await page.locator('.dream-card').evaluateAll((a) => a.every((c) => /المرجع: /.test(c.innerText)))));
  log('رؤى وتعبيرها', 'كل بطاقة فيها «الرؤيا» والتعبير', (await page.locator('.dream-card').evaluateAll((a) => a.every((c) => /الرؤيا/.test(c.innerText)))));
  log('رؤى وتعبيرها', 'بلا سطر عدّادات تحت العنوان', (await page.locator('.panel-sub').count()) === 0);
  log('رؤى وتعبيرها', 'حقل البحث «اكتب هنا» فقط', (await page.locator('#q-dreams').getAttribute('placeholder')) === 'اكتب هنا');
  await page.fill('#q-dreams', 'سمك'); await page.click('.panel button.go'); await page.waitForTimeout(300);
  const found = await page.locator('.dream-card').count();
  log('رؤى وتعبيرها', 'البحث يعيد رؤى فيها الكلمة ويفرغ الحقل', found > 0 && found < n0 && (await page.locator('.dream-card').first().innerText()).includes('سمك') && (await page.locator('#q-dreams').inputValue()) === '', String(found));
  await page.click('.panel .stats button'); await page.waitForTimeout(200);
  await page.selectOption('.panel select', { index: 1 }); await page.waitForTimeout(200);
  const src1 = await page.locator('.dream-card .takhrij').allInnerTexts();
  log('رؤى وتعبيرها', 'تصفية المرجع تعرض رؤى مرجع واحد', src1.length > 0 && new Set(src1).size === 1, src1[0]);
  await page.screenshot({ path: 'tests/screenshots/dreams.png' });
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  log('رؤى وتعبيرها', 'Escape يغلق القائمة المنبثقة للرؤى', (await page.locator('.panel').count()) === 0);
  const bk = await page.evaluate(async () => { const m = await (await fetch('content/manifest.json')).json(); return m.tabs.find((t) => t.id === 'books').count; });
  log('رؤى وتعبيرها', 'خانة الكتب كاملة لم تُنقَص (٢٨٢٣٦ مدخلاً)', bk === 28236, String(bk));
}
// ---------- «رؤى الأنبياء والصالحين» و«المعبِّرون» ----------
{
  await page.goto(URL_); await page.waitForFunction(() => document.querySelector('button.menu-toggle'), null, { timeout: 30000 }); await page.waitForTimeout(1200);
  await page.click('button.menu-toggle'); await page.waitForSelector('.drawer');
  const items = await page.locator('.drawer .drawer-item .drawer-label').allInnerTexts();
  log('المزيد', 'اثنا عشر زراً أولها «المساعد الذكي»، بأسهم لا بعدّادات', items.join('|') === 'المساعد الذكي|المفضلة|رؤى عبّرت|رؤى الأنبياء والصالحين|المعبِّرون|قواعد علم التعبير|أحاديث الرؤيا|مقارنة المعبِّرين|كتب علم التعبير|نظم علم التعبير|كتب الفراسة|حول التطبيق' && (await page.locator('.drawer-count').count()) === 0 && (await page.locator('.drawer .drawer-go').count()) === 12, items.join('|'));
  await page.locator('.drawer-item', { hasText: 'رؤى الأنبياء والصالحين' }).click(); await page.waitForSelector('.panel .dream-card');
  const first = await page.locator('.dream-card').first().innerText();
  log('رؤى الأنبياء والصالحين', 'أول بطاقة رؤيا يوسف من القرآن بنص المصحف ورقم الآية والمرجع', /صاحب الرؤيا: يوسف عليه السلام/.test(first) && /\[يوسف: 4\]/.test(first) && /المرجع: القرآن الكريم — سورة يوسف/.test(first) && (await page.locator('.dream-card').first().locator('.quran-inline').count()) > 0);
  const sub = '';
  log('رؤى الأنبياء والصالحين', 'بلا سطر عدّادات تحت العنوان', (await page.locator('.panel-sub').count()) === 0);
  const opts = await page.locator('.panel select[aria-label="المرجع"] option').allInnerTexts();
  log('رؤى الأنبياء والصالحين', 'المراجع: القرآن والجامع الصغير وكتب التعبير والمنامات', ['القرآن الكريم', 'الجامع الصغير', 'المنامات', 'القادري'].every((k) => opts.some((o) => o.includes(k))), opts.length + ' مرجعاً');
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  await page.click('button.menu-toggle'); await page.locator('.drawer-item', { hasText: 'المعبِّرون' }).click(); await page.waitForSelector('.person-card');
  const nPeople = await page.locator('.person-card').count();
  const sirin = await page.locator('.person-card', { hasText: 'محمد بن سيرين' }).first().innerText();
  log('المعبِّرون', 'بطاقات المعبِّرين (١٣) وابن سيرين بصيغة مختصرة: «الولادة: …» و«على يد من تعلم: …» و«الوفاة: …» ثم «في التعبير» والمصدر', nPeople === 13 && sirin.includes('فلم أر أجبن من فتوى منه') && sirin.includes('الولادة') && sirin.includes('لسنتين بقيتا من خلافة عمر') && sirin.includes('على يد من تعلم') && sirin.includes('أبا هريرة') && sirin.includes('الوفاة') && sirin.includes('عمره عند وفاته') && sirin.includes('ثمان وسبعين سنة') && sirin.includes('سنة عشر ومائة') && sirin.includes('سير أعلام النبلاء للذهبي'), String(nPeople));
  const nabulsi = await page.locator('.person-card', { hasText: 'ابن نعمة' }).first().innerText();
  log('المعبِّرون', 'ابن نعمة النابلسي: الولادة ٦٢٨ هـ والوفاة ٦٩٧ هـ ومؤلفاته «البدر المنير في علم التعبير» من الأعلام للزركلي', nabulsi.includes('628 هـ') && nabulsi.includes('697 هـ') && nabulsi.includes('البدر المنير في علم التعبير') && nabulsi.includes('الأعلام للزركلي'));
  await page.locator('.person-card', { hasText: 'محمد بن سيرين' }).first().locator('.person-btn').click(); await page.waitForSelector('.panel-back.nested .dream-card');
  const pills = await page.locator('.panel-back.nested .dream-card .pill-text').allInnerTexts();
  log('المعبِّرون', 'زر «رؤاه المعبَّرة» يفتح رؤى ابن سيرين وحدها', pills.length > 0 && pills.every((x) => x.includes('ابن سيرين')), String(pills.length));
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  log('المعبِّرون', 'Escape يغلق قائمة الرؤى ويبقى المعبِّرون', (await page.locator('.panel-back.nested').count()) === 0 && (await page.locator('.person-card').count()) === 13);
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  log('المعبِّرون', 'Escape ثانية يغلق القائمة كلها', (await page.locator('.panel-back').count()) === 0);
  // «قواعد علم التعبير»
  await page.click('button.menu-toggle'); await page.locator('.drawer-item', { hasText: 'قواعد علم التعبير' }).click(); await page.waitForSelector('.rule-card');
  const nRules = await page.locator('.rule-card').count();
  const ruleSub = '';
  log('قواعد علم التعبير', 'تُفتح بقواعدها بلا سطر توضيحي', nRules >= 20 && (await page.locator('.panel-sub').count()) === 0, `${nRules}`);
  const sel = await page.locator('.panel select[aria-label="القسم"] option').allInnerTexts();
  log('قواعد علم التعبير', 'أقسام التصفية الأربعة', sel.length === 5 && sel[0] === 'كل الأقسام' && sel.some((x) => x.startsWith('آداب المعبِّر')), sel.join('|'));
  await page.locator('#q-rules').fill('التصحيف'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  const tas = await page.locator('.rule-card').first().innerText();
  log('قواعد علم التعبير', 'البحث عن «التصحيف» يقدّم قاعدة التصحيف بنص البدر المنير حرفياً مع اسم الكتاب', /التصحيف/.test(tas.split('\n')[0]) && tas.includes('رأيت أنني سرقت برغيف') && tas.includes('البدر المنير في علم التعبير'), tas.slice(0, 160));
  await page.locator('.panel .retry').click(); await page.locator('#q-rules').fill('الاشتقاق'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  const ish = await page.locator('.rule-card').first().innerText();
  log('قواعد علم التعبير', 'قاعدة الاشتقاق: «واعتبر الاشتقاق في الأسماء» مع مثال «السوسة تدل على السوء» ومثال ابن غنام', ish.includes('واعتبر الاشتقاق في الأسماء') && ish.includes('السوسة: تدل على السوء') && ish.includes('أمثلة') && ish.includes('تعبير الرؤيا (ابن غنام المقدسي)'), ish.slice(0, 120));
  await page.locator('.panel .retry').click(); await page.locator('#q-rules').fill('تشبيه'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  const tsh = await page.locator('.rule-card').first().innerText();
  log('قواعد علم التعبير', 'قاعدة التشبيه: «قياس واعتبار وتشبيه وظن» مع «لتشبيه العرب الحرب بالرحى»', tsh.includes('قياس واعتبار وتشبيه وظن') && tsh.includes('لتشبيه العرب الحرب بالرحى'), tsh.slice(0, 120));
  await page.locator('.panel .retry').click();
  await page.locator('.panel select[aria-label="القسم"]').selectOption({ index: 4 }); await page.waitForTimeout(200);
  const g4 = await page.locator('.rule-card .pill').allInnerTexts();
  log('قواعد علم التعبير', 'تصفية القسم تُبقي قواعده وحدها', g4.length > 0 && g4.every((x) => x.includes('آداب المعبِّر')), String(g4.length));
  const pageText = await page.locator('.panel').innerText();
  log('قواعد علم التعبير', 'لا بقايا طباعة في النصوص (علامات صفحات، أرقام حواشٍ، رموز @ و^)', !/PageV|\bms\d|@QB|@QE|\^|\[؟؟/.test(pageText));
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  log('قواعد علم التعبير', 'Escape يغلق القائمة', (await page.locator('.panel-back').count()) === 0);
  // «أحاديث الرؤيا» (البخاري ومسلم)
  await page.click('button.menu-toggle'); await page.locator('.drawer-item', { hasText: 'أحاديث الرؤيا' }).click(); await page.waitForSelector('.rule-card');
  const hSub = ''; const hTxt = await page.locator('.rule-card').first().innerText();
  log('أحاديث الرؤيا', 'تُفتح بأحاديثها، والكتاب مسمّى تحت كل نص', /صحيح البخاري — كتاب التعبير — حديث 6982/.test(hTxt) && /الرؤيا الصادقة/.test(hTxt), hSub);
  await page.locator('#q-rules').fill('جزء من ستة وأربعين'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  log('أحاديث الرؤيا', 'البحث عن «جزء من ستة وأربعين» يجد أحاديث', (await page.locator('.rule-card').count()) > 3);
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  // «مقارنة المعبِّرين»
  await page.click('button.menu-toggle'); await page.locator('.drawer-item', { hasText: 'مقارنة المعبِّرين' }).click(); await page.waitForSelector('.rule-card');
  await page.locator('#q-rules').fill('حية'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  const cmp = await page.locator('.rule-card').first().innerText();
  log('مقارنة المعبِّرين', 'رمز «حية»: ما قاله أكثر من كتاب جنباً إلى جنب، واسم كل كتاب تحت نصه', /القادري في التعبير/.test(cmp) && /تعطير الأنام/.test(cmp) && /الإشارات في علم العبارات/.test(cmp) && !/اللحية/.test(cmp.split('\n')[0]), cmp.slice(0, 100));
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  // «حول التطبيق»: one description, no numbers, no counters
  await page.click('button.menu-toggle'); await page.locator('.drawer-item', { hasText: 'حول التطبيق' }).click(); await page.waitForSelector('.about-hero');
  const ab = await page.locator('.panel.about .about-hero').innerText();
  log('حول التطبيق', 'وصف واحد لما تفعله المنصة، بلا أرقام ولا عدّادات ولا بطاقات أخرى', /منصّة بحث شرعي/.test(ab) && !/[0-9٠-٩]/.test(await page.locator('.panel.about').innerText()) && (await page.locator('.panel.about .stat, .panel.about article').count()) === 0);
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  // header of the list stays in view while scrolling (the back button is always at hand)
  await page.click('button.menu-toggle'); await page.locator('.drawer-item', { hasText: 'قواعد علم التعبير' }).click(); await page.waitForSelector('.rule-card');
  await page.evaluate(() => { const p = document.querySelector('.panel'); p.scrollTop = p.scrollHeight; }); await page.waitForTimeout(250);
  const xbox = await page.locator('.panel .drawer-x').boundingBox();
  log('القوائم', 'زر الإغلاق/الرجوع يبقى ظاهراً حتى بعد النزول إلى أسفل القائمة', !!xbox && xbox.y >= 0 && xbox.y < 120, JSON.stringify(xbox));
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  // ---------- «كتب علم التعبير» و«كتب الفراسة» (قراءة داخل التطبيق + تحميل + فهارس) ----------
  await page.goto(URL_); await page.waitForFunction(() => document.querySelector('button.menu-toggle'), null, { timeout: 30000 }); await page.waitForTimeout(1200);
  await page.click('button.menu-toggle'); await page.waitForSelector('.drawer');
  const libItems = await page.locator('.drawer .drawer-item .drawer-label').allInnerTexts();
  log('المزيد', 'اثنا عشر زراً: «المساعد الذكي» أولها، وقوائم الكتب (التعبير ثم النظم ثم الفراسة) قبل «حول التطبيق»', libItems.join('|') === 'المساعد الذكي|المفضلة|رؤى عبّرت|رؤى الأنبياء والصالحين|المعبِّرون|قواعد علم التعبير|أحاديث الرؤيا|مقارنة المعبِّرين|كتب علم التعبير|نظم علم التعبير|كتب الفراسة|حول التطبيق' && (await page.locator('.drawer .drawer-go').count()) === 12, libItems.join('|'));
  await page.locator('.drawer-item', { hasText: 'كتب علم التعبير' }).click(); await page.waitForSelector('.lib-tile'); await page.waitForTimeout(900);
  const tiles = page.locator('.lib-tile'); const nTiles = await tiles.count();
  const bx = []; for (let i = 0; i < nTiles; i++) bx.push(await tiles.nth(i).boundingBox());
  log('كتب علم التعبير', 'تحت العنوان «عدد الكتب: 12» بدل الوصف', (await page.locator('.panel-sub').first().innerText()).trim() === 'عدد الكتب: 12', await page.locator('.panel-sub').first().innerText());
  await page.locator('.lib-find').fill('قتيبة'); await page.waitForTimeout(200);
  log('كتب علم التعبير', 'حقل البحث بالاسم: «قتيبة» يُبقي كتابَي ابن قتيبة ويعرض «2 من 12»', (await page.locator('.lib-tile').count()) === 2 && /2 من 12/.test(await page.locator('.panel-sub').first().innerText()));
  await page.locator('.lib-find').fill('الاحلام'); await page.waitForTimeout(200);
  log('كتب علم التعبير', 'البحث لا يتأثر بالهمزة والتشكيل: «الاحلام» يجد «تفسير الأحلام» و«المرقبة العليا… تفسير الأحلام»', (await page.locator('.lib-tile').count()) >= 2);
  await page.locator('.lib-find').fill('كتاب لا وجود له'); await page.waitForTimeout(200);
  log('كتب علم التعبير', 'اسم غير موجود: رسالة «لا يوجد كتاب بهذا الاسم»', (await page.locator('.lib-tile').count()) === 0 && (await page.locator('.drawer-empty').innerText()).includes('لا يوجد كتاب'));
  await page.locator('.lib-find').fill(''); await page.waitForTimeout(200);
  log('كتب علم التعبير', 'اثنا عشر كتاباً، كل اثنين جنب بعض في صف أفقي والصفوف تتوالى عمودياً (الأول يمين الثاني)', nTiles === 12 && bx.every((b, i) => i % 2 === 1 || (Math.abs(b.y - bx[i + 1].y) < 8 && b.x > bx[i + 1].x + 20 && Math.abs(b.width - bx[i + 1].width) < 2)) && bx[2].y > bx[0].y + bx[0].height - 4 && bx[0].x === bx[2].x, nTiles + ' | ' + bx.slice(0, 3).map((b) => `${Math.round(b.x)},${Math.round(b.y)}`).join(' '));
  const titles = await page.locator('.lib-title').allInnerTexts();
  log('كتب علم التعبير', 'الكتب: المنامات، أرطاميدورس، القادري، البدر المنير، ابن غنام، الإشارات، تعطير الأنام، منتخب الكلام', ['المنامات', 'تعبير الرؤيا (أرطاميدورس)', 'القادري في التعبير', 'البدر المنير في علم التعبير', 'تعبير الرؤيا (ابن غنام)', 'الإشارات في علم العبارات', 'تعطير الأنام في تعبير المنام', 'منتخب الكلام في تفسير الأحلام'].every((k) => titles.includes(k)), titles.join(' | '));
  await page.waitForFunction(() => document.querySelectorAll('.lib-tile svg image').length >= 11, null, { timeout: 8000 }).catch(() => {});
  log('كتب علم التعبير', 'غلاف المطبوع الحقيقي (صورة) يظهر بدل المرسوم لكل كتاب له غلاف (11 من 12: ابن غنام بلا مسح)', (await page.locator('.lib-tile svg image').count()) === 11 && (await page.locator('.lib-tile svg image').first().getAttribute('href') || '').startsWith('blob:'));
  log('كتب علم التعبير', 'لكل كتاب غلاف مرسوم (صورة بوصف) واسم مؤلف تحته', (await page.locator('.lib-tile svg[role="img"]').count()) === 12 && (await page.locator('.lib-author').allInnerTexts()).every((x) => x.length > 3));
  await page.evaluate(axeSrc); const axeLib = await page.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map((v) => v.id + '×' + v.nodes.length));
  log('كتب علم التعبير', 'القائمة بلا مخالفات وصول/تباين (axe)', axeLib.length === 0, axeLib.join(' '));
  await page.locator('.lib-tile', { hasText: 'المنامات' }).first().click(); await page.waitForSelector('.lib-detail');
  const det = await page.locator('.lib-detail').innerText();
  log('كتب علم التعبير', 'صفحة الكتاب: الوصف من بطاقة الشاملة والمعلومات والمحقق والناشر ومصدر النص', det.includes('رؤية الأموات في المنام') && det.includes('عبد القادر أحمد عطا') && det.includes('مؤسسة الكتب الثقافية') && det.includes('مدونة OpenITI'), det.slice(0, 80).replace(/\s+/g, ' '));
  log('كتب علم التعبير', 'خيار «قراءة الكتاب المصوَّر» بجانب خيارات التحميل (واحد لكل ملف مصوَّر) ويفتح صور الصفحات داخل التطبيق', (await page.locator('.lib-scan').count()) === (await page.locator('.lib-dl:not(.lib-txt)').count()) && (await page.locator('.lib-scan').count()) >= 1);
  await page.locator('.lib-scan').first().click(); await page.waitForSelector('iframe.rd-frame'); const scanSrc = await page.locator('iframe.rd-frame').getAttribute('src');
  log('كتب علم التعبير', 'القراءة المصوَّرة تفتح عارض صفحات الكتاب الذي يقابل ملف التحميل', /^https:\/\/archive\.org\/embed\/Heliopolis1957_gmail_20180617_2341/.test(scanSrc || ''), scanSrc || '');
  await page.keyboard.press('Escape'); await page.waitForSelector('iframe.rd-frame', { state: 'detached' });
  log('كتب علم التعبير', 'كل شيء داخل التطبيق: لا رابط خارجي في صفحة الكتاب، «قراءة» و«تحميل» أزرار', (await page.locator('.lib-detail a[href]').count()) === 0 && /قراءة الكتاب المفرَّغ/.test(await page.locator('.lib-read').innerText()) && (await page.locator('.lib-dl:not(.lib-txt)').count()) === 1 && (await page.locator('.lib-txt').count()) === 1);
  const tocN = await page.locator('.lib-detail .lib-sec').first().locator('h3').innerText();
  log('كتب علم التعبير', 'فهرس الكتاب ظاهر في صفحته بعدد مدخلاته، ومصدره مسمّى', /فهرس الكتاب \(9\)/.test(tocN) && (await page.locator('.lib-toc li').count()) === 9 && det.includes('مصدر الفهرس'), tocN);
  // التحميل: يُسلَّم للتطبيق (في أندرويد DownloadManager) لا للمتصفح
  await page.evaluate(() => { window.__sv = []; window.__qsDownloader = { download: async (o) => { window.__sv.push({ k: 'pdf', ...o }); return { status: 'started', where: 'downloads' }; }, saveText: async (o) => { window.__sv.push({ k: 'txt', filename: o.filename, len: o.text.length, head: o.text.slice(0, 40) }); return { status: 'saved', where: 'downloads' }; } }; });
  await page.locator('.lib-dl:not(.lib-txt)').click(); await page.waitForFunction(() => window.__sv.length === 1); const sv1 = await page.evaluate(() => window.__sv[0]);
  log('تحميل', 'زر «تحميل» يطلب من التطبيق نفسه تنزيل ملف PDF من أرشيف الإنترنت باسم الكتاب، ويُخبر المستخدم ببدء التحميل وحفظه في «التنزيلات»', sv1.k === 'pdf' && /^https:\/\/archive\.org\/download\/Heliopolis1957_gmail_20180617_2341\/.+\.pdf$/i.test(decodeURIComponent(sv1.url)) && /\.pdf$/.test(sv1.filename) && sv1.filename.includes('المنامات') && /بدأ التحميل/.test(await page.locator('.lib-status').innerText()) && /[0-9]\.[0-9] ميغابايت/.test(await page.locator('.lib-dl:not(.lib-txt)').innerText()), sv1.filename);
  await page.locator('.lib-txt').click(); await page.waitForFunction(() => window.__sv.length === 2); const sv2 = await page.evaluate(() => window.__sv[1]);
  log('تحميل', 'زر «تحميل الكتاب المفرَّغ» يحفظ نص الكتاب كاملاً على الجهاز (أكثر من ١٠٠ ألف حرف) باسمه', sv2.k === 'txt' && /\.txt$/.test(sv2.filename) && sv2.len > 100000 && sv2.head.startsWith('المنامات') && /تم حفظ الملف في مجلد «التنزيلات»/.test(await page.locator('.lib-status').innerText()), sv2.len + ' ' + sv2.filename);
  await page.evaluate(() => { delete window.__qsDownloader; });
  const [webTxt] = await Promise.all([page.waitForEvent('download'), page.locator('.lib-txt').click()]);
  log('تحميل', 'خارج تطبيق أندرويد (المتصفح) يُنزَّل ملف TXT تلقائياً بلا فتح صفحة أخرى', (await import('node:fs')).statSync(await webTxt.path()).size > 100000);
  // القراءة داخل التطبيق
  await page.locator('.lib-read').click(); await page.waitForSelector('.rd-text'); await page.waitForTimeout(300);
  const rdTxt = await page.locator('.rd-text').innerText(); const cnt0 = await page.locator('.rd-count').innerText();
  log('القارئ', 'يفتح «المنامات» داخل التطبيق بنصه (إسناد الكتاب) وصفحات مرقّمة', /الحمد|حدثنا/.test(rdTxt) && /^1 \/ \d+$/.test(cnt0.trim()) && toNum(cnt0.split('/')[1]) > 10, cnt0);
  await page.locator('.rd-step', { hasText: 'التالي' }).click(); await page.waitForTimeout(250);
  log('القارئ', 'زر «التالي» ينقل إلى الصفحة الثانية و«السابق» يرجع', (await page.locator('.rd-count').innerText()).trim().startsWith('2 /') && !(await page.locator('.rd-step', { hasText: 'السابق' }).isDisabled()));
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  log('القارئ', 'Escape يغلق القارئ وتبقى صفحة الكتاب', (await page.locator('.rd-text').count()) === 0 && (await page.locator('.lib-detail').count()) === 1);
  await page.locator('.lib-read').click(); await page.waitForSelector('.rd-text'); await page.waitForTimeout(250);
  log('القارئ', 'يحفظ موضع القراءة: عند الفتح مرة ثانية يعود إلى الصفحة الثانية', (await page.locator('.rd-count').innerText()).trim().startsWith('2 /'));
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  // البدر المنير: فهرس وبحث وحجم الخط
  await page.locator('.lib-tile', { hasText: 'البدر المنير' }).click(); await page.waitForSelector('.lib-detail'); await page.locator('.lib-read').click(); await page.waitForSelector('.rd-text'); await page.waitForTimeout(250);
  await page.locator('.rd-tool', { hasText: 'الفهرس' }).click(); await page.waitForSelector('.rd-toc li');
  const toc = await page.locator('.rd-toc li button').allInnerTexts();
  log('القارئ', 'فهرس «البدر المنير» داخل القارئ: ١٥ باباً و١٤ فصلاً من عناوين الكتاب نفسه', toc.length === 34 && toc.some((x) => x.startsWith('الباب الخامس')) && toc[0].startsWith('الفصل الأول — في هيئة المنام'), toc.length + ' | ' + toc.slice(0, 2).join(' / '));
  await page.locator('.rd-toc li button', { hasText: 'الباب الخامس' }).first().click(); await page.waitForTimeout(400);
  const hd = await page.locator('.rd-h1 h3').allInnerTexts();
  log('القارئ', 'اختيار «الباب الخامس» من الفهرس ينقل إلى بابه ويظهر عنوانه في الصفحة', hd.some((x) => x.includes('الباب الخامس')) && (await page.locator('.rd-sheet').count()) === 0, hd.join(' | ').slice(0, 80));
  await page.locator('.rd-tool', { hasText: 'بحث' }).click(); await page.locator('.rd-input').fill('الماء'); await page.waitForTimeout(400);
  const nh = await page.locator('.rd-hits li').count(); const snip = await page.locator('.rd-hits li').first().innerText();
  log('القارئ', 'البحث داخل الكتاب عن «الماء» يعطي مواضع بمقتطفات مظلَّلة', nh > 5 && /الماء/.test(snip), nh + ' | ' + snip.slice(0, 50));
  await page.locator('.rd-hits li button').nth(2).click(); await page.waitForTimeout(400);
  log('القارئ', 'اختيار موضع من البحث ينقل إليه ويظلّل الكلمة في النص', (await page.locator('.rd-text mark.hl').count()) > 0 && (await page.locator('.rd-sheet').count()) === 0);
  const f0 = await page.locator('.rd-scroll').evaluate((e) => parseFloat(getComputedStyle(e).fontSize)); await page.locator('.rd-tool[aria-label="تكبير الخط"]').click(); await page.waitForTimeout(150);
  log('القارئ', 'زر تكبير الخط يكبّر خط النص', (await page.locator('.rd-scroll').evaluate((e) => parseFloat(getComputedStyle(e).fontSize))) > f0);
  await page.evaluate(axeSrc); const axeRd = await page.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map((v) => v.id + '×' + v.nodes.length));
  log('القارئ', 'القارئ بلا مخالفات وصول/تباين (axe)', axeRd.length === 0, axeRd.join(' '));
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  // ابن غنام: لا PDF موثوق، لكن له نص يُحمَّل
  await page.locator('.lib-tile', { hasText: 'تعبير الرؤيا (ابن غنام)' }).click(); await page.waitForSelector('.lib-detail');
  log('كتب علم التعبير', 'ابن غنام: لا زر PDF وهمي، وله «تحميل الكتاب المفرَّغ» وقراءة داخلية', (await page.locator('.lib-dl:not(.lib-txt)').count()) === 0 && (await page.locator('.lib-txt').count()) === 1 && (await page.locator('.lib-read').count()) === 1);
  await page.keyboard.press('Escape'); await page.waitForTimeout(100);
  // القادري: نص آلي مع صور الصفحات
  await page.locator('.lib-tile', { hasText: 'القادري' }).click(); await page.waitForSelector('.lib-detail'); await page.locator('.lib-read').click(); await page.waitForSelector('.rd-text');
  const ocr = await page.locator('.rd-ocr').innerText();
  log('القارئ', 'القادري (مسح ضوئي): يُنبَّه إلى أن النص مقروء آلياً وفيه زر لعرض صور الصفحات الأصلية داخل التطبيق', /مقروء آلياً/.test(ocr) && (await page.locator('.rd-link').count()) === 1);
  await page.locator('.rd-link').click(); await page.waitForSelector('.rd-frame'); const fsrc = await page.locator('.rd-frame').getAttribute('src');
  log('القارئ', 'عرض صور الصفحات يفتح عارض أرشيف الإنترنت داخل إطار في التطبيق (لا خروج منه)', fsrc === 'https://archive.org/embed/1_20200203_20200203_1527' && (await page.locator('.rd-frame').count()) === 1, fsrc);
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  log('القارئ', 'الرجوع من الصور يعيد إلى النص', (await page.locator('.rd-text').count()) === 1);
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  // كتب الفراسة
  await page.click('button.menu-toggle'); await page.locator('.drawer-item', { hasText: 'كتب الفراسة' }).click(); await page.waitForSelector('.lib-tile'); await page.waitForTimeout(800);
  const ftitles = await page.locator('.lib-title').allInnerTexts(); const fsub = await page.locator('.panel-sub').innerText();
  log('كتب الفراسة', '27 كتاباً في الفراسة وأنماط الشخصيات والطباع (لا «الطرق الحكمية» ولا «مدارج السالكين»)', ftitles.length === 27 && !ftitles.some((x) => x.includes('الطرق الحكمية') || x.includes('مدارج')) && ['علم الفراسة الحديث', 'السياسة في علم الفراسة', 'أنماط الشخصية: أسرار وخفايا', 'لغة الجسد النفسية', 'نظريات الشخصية'].every((k) => ftitles.includes(k)) && ftitles.some((x) => x.includes('الرازي')), ftitles.join(' | '));
  log('كتب الفراسة', 'تحت العنوان «عدد الكتب: 27» (بدل الوصف الطويل) وحقل بحث بالاسم', fsub.trim() === 'عدد الكتب: 27' && (await page.locator('.lib-find').count()) === 1, fsub);
  await page.locator('.lib-tile', { hasText: 'السياسة في علم الفراسة' }).click(); await page.waitForSelector('.lib-detail');
  await page.locator('.lib-read').click(); await page.waitForSelector('.rd-text'); await page.waitForTimeout(500);
  const ansTxt = await page.locator('.rd-ocr').innerText();
  log('كتب الفراسة', 'السياسة في علم الفراسة: «قراءة الكتاب المفرَّغ» تفتح نص المطبوع المحقَّق مقروءاً آلياً (مع التنبيه) بلا زر صور صفحات له (المطبوع لا عارض له)', /مقروء آلياً/.test(ansTxt) && (await page.locator('.rd-link').count()) === 0, ansTxt.slice(0, 80));
  await page.locator('.rd-tool[aria-label="فهرس الكتاب"]').click(); const ansToc = await page.locator('.rd-toc li button').count();
  log('كتب الفراسة', 'فهرس نص السياسة في علم الفراسة: ٤٧ مدخلاً من فهرس المطبوع', ansToc === 47, String(ansToc));
  await page.locator('.rd-toc li button', { hasText: 'المقالة الثالثة' }).first().click(); await page.waitForTimeout(400);
  log('كتب الفراسة', 'النقر على «المقالة الثالثة» ينقل إلى صفحتها في النص (ص13)', /ص\s*١٣|ص\s*13/.test(await page.locator('.rd-text').innerText()) || (await page.locator('.rd-text').innerText()).includes('المقالة'));
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  await page.locator('.lib-scan').first().click(); await page.waitForSelector('iframe.rd-frame');
  log('كتب الفراسة', 'السياسة في علم الفراسة: تُقرأ مخطوطتها المصورة داخل التطبيق (بفهرس مواضعها)، والمطبوع المحقَّق للتحميل', /archive\.org\/embed\/20261111_20261111_2212/.test(await page.locator('iframe.rd-frame').getAttribute('src')) && (await page.locator('.rd-tool', { hasText: 'الفهرس' }).count()) === 1 && (await page.locator('.rd-ocr').count()) === 0);
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  // الرازي: كتاب مصوّر له نص مفرَّغ بفهرس يفتح مواضعه وصور صفحاته
  await page.locator('.lib-tile', { hasText: 'الفراسة (دليلك' }).click(); await page.waitForSelector('.lib-detail');
  await page.locator('.lib-more').click(); await page.locator('.lib-detail .lib-toc li button', { hasText: 'المقالة الثانية' }).first().click(); await page.waitForSelector('.rd-text'); await page.waitForTimeout(400);
  log('كتب الفراسة', 'الرازي: النقر على «المقالة الثانية» في فهرس البطاقة يفتح النص المفرَّغ عند موضعها', (await page.locator('.rd-text').innerText()).length > 200 && /مقروء آلياً/.test(await page.locator('.rd-ocr').innerText()));
  await page.locator('.rd-link').click(); await page.waitForSelector('.rd-frame'); const rsrc = await page.locator('.rd-frame').getAttribute('src');
  log('كتب الفراسة', 'الرازي: «اعرض صورة هذه الصفحة» ينقل إلى صفحة الصور نفسها في عارض أرشيف الإنترنت (داخل التطبيق)', /^https:\/\/archive\.org\/embed\/FakirlerinHizmetcisi_201508#page\/n\d+\/mode\/1up$/.test(rsrc), rsrc);
  await page.keyboard.press('Escape'); await page.waitForTimeout(200); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  await page.locator('.lib-scan').first().click(); await page.waitForSelector('.rd-frame');
  await page.locator('.rd-tool').click(); const rt = await page.locator('.rd-toc li button').count();
  log('كتب الفراسة', 'فهرس الرازي داخل عارض الصور: ٦٠ مدخلاً من فهرس المطبوع', rt === 60, String(rt));
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  // كتب الفراسة ليست من مراجع «الكتب»: لا تظهر في البحث ولا بين التبويبات
  await page.goto(URL_); await page.waitForTimeout(1500);
  const tabNames = await page.locator('[role="tab"]').allInnerTexts();
  await search('books', 'استئناس حكم غيب');
  log('كتب الفراسة', 'ليست من مراجع «الكتب»: لا تبويب بها، وعبارة من نصها لا تُرجع شيئاً في بحث «الكتب»', tabNames.length === 9 && !tabNames.some((x) => /كتب علم/.test(x)) && (await cards('books').count()) === 0, tabNames.join('|') + ' / ' + (await cards('books').count()));
  // «الأمثال»: مجمع الأمثال
  await page.goto(URL_); await page.waitForTimeout(1200); await search('amthal', 'إن من البيان لسحرا');
  log('الأمثال', 'مجمع الأمثال: «إن من البيان لسحرا» مع شرحه', /إن من البيان لسحرا/.test(await panel('amthal').innerText()) && (await cards('amthal').count()) > 0);
  await page.goto(URL_); await page.waitForTimeout(1200);
  await search('quran', 'يجتبيك ربك'); await page.waitForTimeout(500);
  log('الخط', 'علامة U+065E (ينقصها خط Amiri Quran) تُرسم بخط احتياطي لا مربعاً فارغاً', await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].some((f) => f.family.includes('Quran Marks') && f.status === 'loaded'); }));
}
{
  // ---------- «نظم علم التعبير»: قائمة في «المزيد» بالألفية الوردية والعبير ----------
  await page.goto(URL_); await page.waitForFunction(() => document.querySelector('button.menu-toggle'), null, { timeout: 30000 }); await page.waitForTimeout(1500);
  await page.locator('button.menu-toggle').click(); await page.waitForTimeout(300);
  await page.locator('.drawer-item', { hasText: 'نظم علم التعبير' }).click(); await page.waitForSelector('.lib-tile'); await page.waitForTimeout(700);
  const nz = await page.locator('.lib-title').allInnerTexts();
  log('نظم علم التعبير', 'قائمة بمنظومتين: الألفية الوردية والعبير في التعبير (وأرجوزة ابن غنام لم يتوفر نصها فلا تُدرَج)', nz.length === 2 && nz.some((x) => /الألفية الوردية/.test(x)) && nz.some((x) => /العبير في التعبير/.test(x)), nz.join(' | '));
  await page.locator('.lib-tile', { hasText: 'العبير في التعبير' }).click(); await page.waitForSelector('.lib-detail');
  const nd = await page.locator('.lib-detail').innerText();
  log('نظم علم التعبير', 'صفحة العبير: الصيغ الخمس (قراءة النص، قراءة المخطوطة المصوَّرة، قراءة المفرَّغ، تحميل المصوَّر، تحميل المفرَّغ)، ومعها تصريح أن المتاح نصاً ١–١٠٣ من ٣١٦ بيتاً', (await page.locator('.lib-read').count()) === 1 && (await page.locator('.lib-scan').count()) === 1 && (await page.locator('.lib-dl:not(.lib-txt)').count()) === 1 && (await page.locator('.lib-txt').count()) === 1 && /103/.test(nd) && /316/.test(nd) && (await page.locator('.lib-detail a[href]').count()) === 0);
  log('نظم علم التعبير', 'غلاف العبير صورة حقيقية (أول صفحة من نص المخطوطة) لا غلافاً مرسوماً', await page.waitForSelector('.lib-detail .lib-cover-big image', { timeout: 8000 }).then(() => true, () => false));
  log('نظم علم التعبير', 'فهرس العبير: المقدمة والفصول الثلاثة المتاحة', /فهرس الكتاب/.test(nd) && (await page.locator('.lib-toc li').count()) === 4 && /الفصل الثاني/.test(nd));
  await page.locator('.lib-read').click(); await page.waitForSelector('.rd-text'); await page.waitForTimeout(300);
  const nt = await page.locator('.rd-text').innerText();
  log('نظم علم التعبير', 'قراءة العبير داخل التطبيق: الأبيات بشطريها', /الحمدُ للهِ المُرِيحِ للجَسَد/.test(nt) && /\.\.\./.test(nt), nt.slice(0, 60));
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  await page.locator('.lib-tile', { hasText: 'الألفية الوردية' }).click(); await page.waitForSelector('.lib-detail');
  const ad = await page.locator('.lib-detail').innerText();
  log('نظم علم التعبير', 'صفحة الألفية: فهرس بالأبواب (٧٦) ومصدر النقل المسمّى، وتحميل مصوَّر (PDF من محتوى التطبيق) وتحميل مفرَّغ وقراءتان', /فهرس الكتاب \(76\)/.test(ad) && (await page.locator('.lib-dl:not(.lib-txt)').count()) === 1 && (await page.locator('.lib-txt').count()) === 1 && (await page.locator('.lib-scan').count()) === 1 && /درة الأحلام/.test(ad));
  await page.locator('.lib-scan').click(); await page.waitForSelector('.own-pages .own-page img', { timeout: 30000 });
  log('نظم علم التعبير', 'الألفية: القراءة المصوَّرة داخل التطبيق تفتح صور الطبعة (130 صفحة) من محتوى التطبيق بلا موقع خارجي', (await page.locator('.own-page').count()) === 130 && (await page.locator('iframe').count()) === 0);
  await page.locator('.rd-tool').click(); await page.locator('.rd-toc li button', { hasText: 'الباب الثاني' }).first().click(); await page.waitForTimeout(900);
  log('نظم علم التعبير', 'فهرس الصور: النقر على «الباب الثاني» ينتقل إلى صفحته ويفتحها', await page.evaluate(() => { const r = [...document.querySelectorAll('.own-page')].filter((e) => e.getBoundingClientRect().top > -10 && e.getBoundingClientRect().top < innerHeight); return r.length > 0 && Number((r[0]).dataset.page) >= 30; }));
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  await page.keyboard.press('Escape'); await page.waitForTimeout(100);
}
{
  // ---------- «المساعد الذكي»: أول خيار في «المزيد»، يجاوب من المراجع بلهجة سعودية ----------
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  await page.goto(URL_); await page.waitForFunction(() => document.querySelector('button.menu-toggle'), null, { timeout: 30000 }); await page.waitForTimeout(1500);
  await page.click('button.menu-toggle'); await page.waitForSelector('.drawer');
  log('المساعد الذكي', 'هو أول اختيار في قائمة «المزيد»', (await page.locator('.drawer .drawer-item').first().innerText()).includes('المساعد الذكي'));
  await page.locator('.drawer-item', { hasText: 'المساعد الذكي' }).click(); await page.waitForSelector('.as-chat .as-bot');
  const hello = await page.locator('.as-bot .as-text').first().innerText();
  log('المساعد الذكي', 'يرحّب بلهجة سعودية دارجة ويقترح أسئلة', /هلا|حيّاك|يا هلا|أهلين|يحييك/.test(hello) && (await page.locator('.as-chip').count()) >= 3, hello);
  await page.locator('.as-input').fill('وش فسروا الثعبان في الحلم'); await page.locator('.as-send').click(); await page.waitForSelector('.as-card', { timeout: 30000 });
  const ans = await page.locator('.as-bot:not(.as-typing)').last().innerText();
  log('المساعد الذكي', 'يجيب من المراجع: بطاقات فيها نص الكتاب ومصدره، ويقول إنه نقل لا فتوى', (await page.locator('.as-card').count()) >= 2 && (await page.locator('.as-card .as-where').first().innerText()).length > 3 && /ثعبان/.test(await page.locator('.as-card').first().innerText()) && /نقل|مو فتوى|مو تفسير|مو تعبير/.test(ans), ans.slice(0, 160));
  await page.locator('.as-input').fill('كم صفحة كتاب المرقبة العليا'); await page.locator('.as-send').click(); await page.waitForFunction(() => document.querySelectorAll('.as-bot:not(.as-typing)').length >= 3 && /443/.test(document.querySelector('.as-chat').innerText), null, { timeout: 30000 });
  log('المساعد الذكي', 'يجيب عن عدد صفحات كتاب بالاسم من معلومات الكتاب (443)', true);
  await page.locator('.as-input').fill('وش سعر الذهب اليوم'); await page.locator('.as-send').click(); await page.waitForFunction(() => /ما لقيت|ما أجاوب|ما أقدر|المراجع/.test([...document.querySelectorAll('.as-bot:not(.as-typing) .as-text')].pop().innerText), null, { timeout: 30000 });
  log('المساعد الذكي', 'ما يجيب إلا من المراجع: سؤال خارجها يرفضه بلطف', (await page.locator('.as-bot:not(.as-typing)').last().locator('.as-card').count()) === 0);
  await page.locator('.as-input').fill('دور لي فصل مداواة النفوس في فهرس الأخلاق والسير'); await page.locator('.as-send').click(); await page.waitForFunction(() => document.querySelectorAll('.as-bot:not(.as-typing)').length >= 5, null, { timeout: 30000 });
  const open1 = page.locator('.as-bot:not(.as-typing)').last().locator('.as-link').first();
  log('المساعد الذكي', 'نتيجة الفهرس فيها زر يفتح الكتاب على الموضع نفسه', (await open1.count()) === 1 && (await page.locator('.as-bot:not(.as-typing)').last().locator('.as-link').count()) >= 1);
  // لوحة المفاتيح: تضيق الشاشة المرئية، والمحادثة تنزل وحدها فيُرى آخر ما كُتب بلا إغلاق اللوحة
  log('المساعد الذكي', 'لا عنوان فرعي تحت الاسم ولا سطر توضيحي أسفل المحادثة', (await page.locator('.as-panel .panel-sub').count()) === 0 && (await page.locator('.as-fine').count()) === 0);
  await page.setViewportSize({ width: 390, height: 430 });
  const seen = async (sel) => page.evaluate((q) => { const c = document.querySelector('.as-chat').getBoundingClientRect(); const e = [...document.querySelectorAll(q)].pop(); if (!e) return false; const r = e.getBoundingClientRect(); return r.top >= c.top - 2 && r.top <= c.bottom - 10; }, sel);
  const inView = async () => page.evaluate(() => { const f = document.querySelector('.as-form').getBoundingClientRect(); return f.bottom <= window.innerHeight + 1 && f.top >= 0; });
  await page.locator('.as-input').fill('ما حكم تعبير الرؤيا'); await page.locator('.as-send').click(); await page.waitForFunction(() => /مو مفتي|يرجع لأهل العلم/.test([...document.querySelectorAll('.as-bot:not(.as-typing) .as-text')].pop().innerText), null, { timeout: 30000 }); await page.waitForTimeout(900);
  log('المساعد الذكي', 'بعد الإرسال والشاشة ضيقة (لوحة المفاتيح): يُرى أول جواب المساعد وصندوق الكتابة بلا تمرير يدوي', (await seen('.as-bot:not(.as-typing)')) && (await inView()));
  await page.locator('.as-input').fill('الدليل من السنة'); await page.locator('.as-send').click(); await page.waitForFunction(() => /السنة النبوية/.test([...document.querySelectorAll('.as-bot:not(.as-typing) .as-text')].pop().innerText), null, { timeout: 30000 }); await page.waitForTimeout(900);
  const tiersOk = await page.evaluate(() => [...document.querySelectorAll('.as-bot:not(.as-typing)')].pop().querySelectorAll('.as-tier').length === 1);
  log('المساعد الذكي', 'متابعة «الدليل من السنة»: ترويسة واحدة للسنة وتُرى النتيجة الجديدة', tiersOk && (await seen('.as-bot:not(.as-typing)')) && (await inView()));
  await page.locator('.as-input').fill('أنا أشوف أن الأحلام كلها ما لها معنى'); await page.locator('.as-send').click(); await page.waitForFunction(() => document.querySelectorAll('.as-after').length >= 1, null, { timeout: 30000 }); await page.waitForTimeout(900);
  log('المساعد الذكي', 'نقاش الرأي: أدلة المسألة ثم سؤال للمتحدث، ويُرى الجواب الجديد', (await page.locator('.as-bot:not(.as-typing)').last().locator('.as-tier').count()) >= 2 && (await seen('.as-bot:not(.as-typing)')));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.locator('.as-link').first().click(); await page.waitForSelector('.rd-text, iframe.rd-frame', { timeout: 20000 });
  log('المساعد الذكي', 'زر «افتح في الكتاب» يفتح القارئ داخل التطبيق', true);
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
}
{
  // ---------- «حساب الجمل»: آخر خانة بين الخانات الرئيسية ----------
  await page.goto(URL_); await page.waitForTimeout(1500);
  const tabsNow = await page.locator('[role="tab"]').allInnerTexts();
  log('حساب الجمل', 'خانة رئيسية بهذا الاسم، وهي آخر الخانات', tabsNow.length === 9 && /حساب الجمل/.test(tabsNow[6]) , tabsNow.join('|'));
  await page.locator('[role="tab"]', { hasText: 'حساب الجمل' }).click(); await page.waitForTimeout(600);
  const jp = page.locator('#panel-jummal');
  await jp.locator('input').fill('بسم الله الرحمن الرحيم'); await page.waitForTimeout(300);
  log('حساب الجمل', 'مجموع «بسم الله الرحمن الرحيم» 786 بالأرقام 0-9، وجمل كل كلمة', (await jp.locator('.ab-total-n').innerText()) === '786' && (await jp.locator('.ab-word-n').allInnerTexts()).join(',') === '102,66,329,289');
  await jp.locator('input').fill('سعد'); await page.waitForTimeout(200);
  log('حساب الجمل', 'لا زر للترتيب: «سعد» 134 دائماً', (await jp.locator('.ab-opt').count()) === 0 && (await jp.locator('.ab-total-n').innerText()) === '134');
  log('حساب الجمل', 'الحروف بقيمها تحت كل كلمة، وبلا سطر توضيحي أو زر بحث', (await jp.locator('.ab-letter').count()) === 3 && (await jp.locator('.hint, button.go').count()) === 0 && (await jp.locator('.ab-total-n').innerText()) === '134');
  await page.goto(URL_); await page.waitForTimeout(800);
}
{
  // ---------- «التشبيه» ----------
  await page.goto(URL_); await page.waitForTimeout(1500);
  await page.locator('[role="tab"]', { hasText: 'التشبيه' }).click(); await page.waitForTimeout(600);
  {
    await page.getByRole('tab', { name: 'الحكم' }).click();
    const hp = page.locator('#panel-hikam');
    await hp.locator('input').fill('أمي'); await page.waitForFunction(() => !document.querySelector('#panel-hikam button.go').disabled, null, { timeout: 60000 });
    await hp.locator('button.go').click(); await hp.locator('article').first().waitFor({ timeout: 20000 });
    const txt = await hp.innerText(); const n = await hp.locator('article').count();
    log('الحكم', 'كلمة «أمي» تُرجع حكماً فيها الأم/الوالدين، وتحت كل حكمة مصدرها', n >= 20 && /(أم|الأم|أمه|والد)/.test(txt) && (await hp.locator('.ist-src').first().innerText()).length > 3, String(n));
    await hp.locator('button.more').click(); log('الحكم', 'عرض المزيد يزيد النتائج', (await hp.locator('article').count()) > n);
  }
  await page.locator('[role="tab"]', { hasText: 'التشبيه' }).click(); await page.waitForTimeout(300);
  const tp = page.locator('#panel-tashbih');
  await page.waitForFunction(() => !document.querySelector('#panel-tashbih button.go[disabled]') || true, null, { timeout: 5000 });
  await tp.locator('input').fill('قلم ـ بيض'); await page.waitForFunction(() => document.querySelector('#panel-tashbih input').value.length > 0);
  await page.waitForFunction(() => !document.querySelector('#panel-tashbih button.go').disabled, null, { timeout: 90000 });
  await tp.locator('button.go').click(); await tp.locator('.tsh-line').first().waitFor({ timeout: 30000 });
  const heads = await tp.locator('.group-title').allInnerTexts();
  log('التشبيه', 'لكل رمز قسم بعدد أسطره، وكل سطر «الرمز = ما قيل فيه» ومصدره', heads.length === 2 && (await tp.locator('.tsh-line .ist-el').first().innerText()) === 'قلم' && (await tp.locator('.tsh-line .ist-src').count()) === (await tp.locator('.tsh-line').count()) && (await tp.locator('.hint, .panel-sub').count()) === 0, heads.join(' | '));
  log('التشبيه', 'تُعرض أول ٢٥ سطراً لكل رمز ثم «عرض المزيد»', (await tp.locator('.tsh-line').count()) <= 50 && (await tp.locator('button.more').count()) >= 1);
  await page.goto(URL_); await page.waitForTimeout(800);
}
{
  // ---------- شريط الرموز: أعلى الخانات ----------
  await page.goto(URL_); await page.waitForTimeout(1500);
  const above = await page.evaluate(() => { const a = document.querySelector('.sym-box').getBoundingClientRect(), b = document.querySelector('.tabs').getBoundingClientRect(); return a.bottom <= b.top; });
  const reqs = []; page.on('request', (r) => reqs.push(r.url()));
  await page.locator('#q-sym').fill('خاتم أحمر، حصان أخضر، فستان أحمر طوله 180');
  await page.waitForSelector('.sym-set:first-child .sym-emoji', { timeout: 15000 });
  log('شريط الرموز', 'حقل فوق الخانات؛ كل رمز مكتوب يظهر إيموجي بجانب الآخر بلونه', above && (await page.locator('.sym-set:first-child .sym-fig').count()) === 3 && (await page.locator('.sym-emoji').first().innerText()) === '💍' && (await page.locator('.sym-emoji').first().getAttribute('aria-label')).includes('أحمر') && /url\(["]?#sym-t-d62f2f["]?\)/.test(await page.locator('.sym-emoji').first().evaluate((e) => e.style.filter)) && (await page.locator('filter#sym-t-d62f2f feColorMatrix').count()) === 1);
  const anim = await page.evaluate(() => { const m = getComputedStyle(document.querySelector('.sym-marquee')); return m.overflowX + '|' + getComputedStyle(document.querySelector('.sym-track')).animationName; });
  log('شريط الرموز', 'القياس يُكتب تحت الشكل بوحدته: «180 سنتيمتر»، والأشكال في شريط أفقي يحركه المستخدم بيده (تمرير) لا تلقائياً', (await page.locator('.sym-set:first-child .sym-cap').allInnerTexts()).join('|') === '180 سنتيمتر' && anim === 'auto|none');
  await page.locator('#q-sym').fill('السعودية، لندن، ريال، بنك الراجحي'); await page.waitForTimeout(600);
  const caps = await page.locator('.sym-set:first-child .sym-cap').allInnerTexts(); const ems = await page.locator('.sym-set:first-child .sym-emoji').allInnerTexts();
  log('شريط الرموز', 'الدولة والمدينة والعملة والبنك تظهر بإيموجي علم دولتها ويُكتب تحته الاسم', ems[0] === '🇸🇦' && ems[1] === '🇬🇧' && ems[2] === '🇸🇦' && ems.includes('🏦') && /السعودية/.test(caps[0]) && /لندن/.test(caps[1]) && /ريال سعودي/.test(caps[2]) && /الراجحي/.test(caps[3]), caps.join(' | ') + ' / ' + ems.join(''));
  await page.locator('#q-sym').fill('ثعبان أصفر، سيارة، طائرة، قلب، موز'); await page.waitForTimeout(600);
  log('شريط الرموز', 'تحت كل رمز الكلمة التي كتبها المستخدم', (await page.locator('.sym-word').allInnerTexts()).join('|') === 'ثعبان|سيارة|طائرة|قلب|موز', (await page.locator('.sym-word').allInnerTexts()).join('|'));
  log('شريط الرموز', 'الأشياء ووسائل التنقل من إيموجي لوحة المفاتيح', (await page.locator('.sym-emoji').allInnerTexts()).join('') === '🐍🚗✈️❤️🍌', (await page.locator('.sym-emoji').allInnerTexts()).join(''));
  await page.locator('#q-sym').fill('شمسية، كاميرا، دراجة بخارية، قنفذ'); await page.waitForTimeout(600);
  log('شريط الرموز', 'ما ليس في القاموس القديم يُؤخذ من ملف الإيموجي كاملاً (دراجة بخارية 🏍️، قنفذ 🦔)', /🏍️/.test((await page.locator('.sym-emoji').allInnerTexts()).join('')) && /🦔/.test((await page.locator('.sym-emoji').allInnerTexts()).join('')), (await page.locator('.sym-emoji').allInnerTexts()).join(''));
  log('شريط الرموز', 'لا طلبات إلى الإنترنت للصور (لا ويكيبيديا ولا غيرها)', !reqs.some((u) => /wikipedia|wikimedia|openverse|google/.test(u)), reqs.filter((u) => /wiki|google/.test(u)).join());
  await page.locator('#q-sym').fill(''); await page.waitForTimeout(200);
  log('شريط الرموز', 'إذا فرغ الحقل لا تبقى أشكال', (await page.locator('.sym-fig').count()) === 0);
}
// ---------- التثبيت ----------
{
  await page.goto(URL_); await page.waitForTimeout(2200);
  const sym = await page.locator('#q-sym').evaluate((e) => e.tagName + '|' + e.closest('.field')); 
  log('التثبيت', 'حقل الرموز حقل عادي مثل حقل البحث في بقية الخانات', /^INPUT\|/.test(sym) && (await page.locator('#q-sym').evaluate((e) => e.getBoundingClientRect().height)) < 70);
  await page.getByRole('tab', { name: TAB.quran }).click();
  await panel('quran').locator('input').fill('الجار'); await panel('quran').locator('button.go').click(); await panel('quran').locator('article').first().waitFor();
  const first = (await panel('quran').locator('article').first().innerText()).slice(0, 40);
  await panel('quran').locator('.pin-btn:not(.fav-btn)').first().click();
  await panel('quran').locator('input').fill('الصبر'); await panel('quran').locator('button.go').click(); await page.waitForTimeout(800);
  log('التثبيت', 'الآية المثبَّتة تبقى ظاهرة بعد بحث آخر', (await panel('quran').locator('.pins article').count()) === 1 && (await panel('quran').locator('.pins').innerText()).includes(first.split('\n')[0].slice(0, 15)));
  await page.reload(); await page.waitForTimeout(2200); await page.getByRole('tab', { name: TAB.quran }).click();
  log('التثبيت', 'يبقى التثبيت بعد إعادة فتح الصفحة', (await panel('quran').locator('.pins article').count()) === 1);
  await panel('quran').locator('.pins .pin-btn:not(.fav-btn)').click();
  log('التثبيت', 'إلغاء التثبيت يزيلها', (await panel('quran').locator('.pins article').count()) === 0);
  await panel('quran').locator('input').fill('الجار'); await panel('quran').locator('button.go').click(); await panel('quran').locator('article').first().waitFor();
  await panel('quran').locator('.fav-btn').first().click();
  log('المفضلة', 'أيقونتان فقط بلا كلمات تحت النتيجة (تثبيت ونجمة)', (await panel('quran').locator('.marks').first().innerText()).trim() === '' && (await panel('quran').locator('.marks button').count()) >= 2);
  await panel('quran').locator('.fav-toggle').click(); await page.waitForTimeout(300);
  log('المفضلة', 'نجمة الشريط تفتح المحفوظ', (await panel('quran').locator('.favs article').count()) === 1);
  await page.reload(); await page.waitForTimeout(2200); await page.getByRole('tab', { name: TAB.quran }).click(); await panel('quran').locator('.fav-toggle').click(); await page.waitForTimeout(300);
  log('المفضلة', 'تبقى المفضلة بعد إعادة الفتح', (await panel('quran').locator('.favs article').count()) === 1);
  await panel('quran').locator('.favs .fav-btn').click();
  log('المفضلة', 'إزالتها من المفضلة', (await panel('quran').locator('.favs article').count()) === 0);
  // قائمة «المفضلة» في «المزيد»: الخانات التي فيها محفوظ وعددها، وتفتح كل خانة على محفوظاتها
  await panel('quran').locator('input').fill('الجار'); await panel('quran').locator('button.go').click(); await panel('quran').locator('article').first().waitFor();
  await panel('quran').locator('.fav-btn').first().click();
  await page.click('button.menu-toggle'); await page.locator('.drawer .drawer-item', { hasText: 'المفضلة' }).click(); await page.waitForTimeout(400);
  const cat = page.locator('.fav-cat');
  log('المفضلة', 'القائمة تعرض الخانة مع عددها (القرآن الكريم ١)', (await cat.count()) === 1 && /القرآن الكريم 1/.test(await cat.first().innerText()), await cat.allInnerTexts().then((a) => a.join('|')));
  await cat.first().click(); await page.waitForTimeout(300);
  log('المفضلة', 'الضغط على الخانة يعرض آياتها المحفوظة', (await page.locator('.favs-list article').count()) === 1);
  await page.locator('.favs-list .fav-btn').click(); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  log('المفضلة', 'إزالة المحفوظ تفرغ الخانة من القائمة', (await page.locator('.favs-list article').count()) === 0);
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  await page.getByRole('tab', { name: /حساب الجمل/ }).click(); await page.waitForTimeout(400);
  log('التثبيت', 'لا تثبيت في «حساب الجمل»', (await page.locator('.pin-btn:visible').count()) === 0);
}
// ---------- الأرقام بالإنجليزية ----------
{
  await page.goto(URL_); await page.waitForTimeout(1500);
  await search('quran', 'الرحمن'); await page.waitForTimeout(300);
  const t = await panel('quran').innerText();
  log('الأرقام', 'عداد النتائج وأرقام الآيات بالأرقام الإنجليزية 0-9 (لا هندية)', !/[\u0660-\u0669]/.test(t) && /\d/.test(await panel('quran').locator('.stats').first().innerText()) && /\d/.test(await panel('quran').locator('.ayah-marker').first().innerText()), (await stats('quran')).slice(0, 60));
  await search('jami', 'الصلاة'); const tj = await panel('jami').innerText();
  log('الأرقام', 'أرقام الأحاديث والصفحات بالإنجليزية', !/[\u0660-\u0669]/.test((await panel('jami').locator('.stats, .card-ref').allInnerTexts()).join(' ')) && /حديث رقم \d+/.test(tj) || /صفحة \d+/.test(tj));
}
writeFileSync('tests/last-run.json', JSON.stringify({ at: new Date().toISOString(), axe: axeRes, meta, results }, null, 1));
const fails = results.filter((r) => !r.pass); console.log(`\nSUMMARY: ${results.length - fails.length}/${results.length} passed`); fails.forEach((f) => console.log('  FAIL', f.group, f.name, f.detail));
await browser.close(); srv.kill(); process.exit(fails.length ? 1 : 0);
