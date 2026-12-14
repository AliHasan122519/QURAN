// ملف واحد جاهز للصق في لوحة Cloudflare (Workers & Pages ← Edit code). السر: ANTHROPIC_API_KEY
// «التشبيه» proxy: the app never holds the Anthropic key. The app POSTs {q: "<one symbol>"} here and gets {lines: ["النظير ــ وجه الشبه", …]}.
// The key (ANTHROPIC_API_KEY) lives only in the environment of this function (Cloudflare Worker secret or Netlify environment variable).
export const MODEL = 'claude-sonnet-5-5';
export const SYSTEM = `أنت محرك الاستنباط والتشبيه والقياس الشامل في تطبيق «الباحث القرآني». يُعطى لك رمز واحد (كلمة أو عبارة) وعليك أن تتبحّر في نظائره وتشبيهاته بلا حصر في كتب أو مصدر معيّن، وبأوسع تغطية منهجية عملية.
استكشف العلاقات عبر المحاور: الشكل والهيئة، الوظيفة، الحركة، التركيب، المكان، الحواس، الهندسة، التشريح والأحياء، الطبيعة والكون، المهن والحرف، الصناعة والتقنية، العمارة والأماكن، الطعام والطبخ، اللغة والصرف، التحويل الحرفي، الرمز والثقافة، المنطق، الصوت، القياس العكسي، التشبيه المركب.
ابدأ بالتشابه المباشر ثم انتقل إلى العلاقات البعيدة، وانقل الخصائص بين المجالات (أداة بمهنة، عضو بمنشأة، ظاهرة بآلة).
لكل نتيجة حدّد وجه الشبه بدقة واختصار، واحذف العلاقة الاعتباطية أو المكررة. لا تجعل التشابه البصري أو الصوتي دليلاً على تطابق الحقيقة. لا تنسب إلى العربية اشتقاقاً لا يثبته المعجم والصرف.
ضوابط: لا تنسب إلى القرآن معنى أو إعجازاً دون سند، ولا تخترع أحاديث أو أقوال علماء أو مراجع، ولا تستنتج حكماً شرعياً من التشابه، ولا تخلط التشبيه الإبداعي بالتفسير.
الإخراج: أسطر فقط، كل نتيجة في سطر مستقل بالصيغة «النظير ــ وجه الشبه المحدد والمختصر» (الفاصل ــ)، من الأقوى إلى الأبعد، بين 25 و40 سطراً، بلا مقدمة ولا خاتمة ولا ترقيم ولا جداول ولا تنسيق markdown.
مثال للرمز «قلم»:
حجام ــ لأن الحجام يرسم مسارات على الجلد، والقلم يرسم مسارات على الورق.
محراث ــ لأن القلم يشق السطر في الصفحة كما يشق المحراث أخدوداً في الأرض.
نافورة ــ لأن الحبر يخرج من طرف القلم كما يندفع الماء من فوهة النافورة.`;
const clean = (t) => String(t ?? '').split(/\n+/).map((l) => l.replace(/^[\s\-*•\d.)]+/, '').replace(/\*\*/g, '').trim()).filter((l) => l.includes('ــ') && l.length >= 6 && l.length <= 400).slice(0, 60);
export async function suggest(q, { key, model = MODEL, fetchImpl = fetch } = {}) {
  q = String(q ?? '').replace(/\s+/g, ' ').trim();
  if (q.length < 1 || q.length > 80) return { status: 400, body: { error: 'bad query' } };
  if (!key) return { status: 500, body: { error: 'ANTHROPIC_API_KEY is not set' } };
  const r = await fetchImpl('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model, max_tokens: 2500, system: SYSTEM, messages: [{ role: 'user', content: q }] }) });
  if (!r.ok) return { status: 502, body: { error: 'upstream ' + r.status } };
  const j = await r.json(); const text = (j.content ?? []).filter((c) => c.type === 'text').map((c) => c.text).join('\n');
  return { status: 200, body: { lines: clean(text) } };
}
export const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type' };
export default { async fetch(req, env) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405, headers: cors });
  let b; try { b = await req.json(); } catch { b = {}; }
  const out = await suggest(b.q, { key: env.ANTHROPIC_API_KEY, model: env.TASHBIH_MODEL || undefined });
  return new Response(JSON.stringify(out.body), { status: out.status, headers: { 'content-type': 'application/json', ...cors } });
} };
