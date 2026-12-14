// Cloudflare Worker (free plan) using Workers AI — no API key at all. Binding: AI. Request: POST {q: "<symbol>"} -> {lines: [...]}.
// The model is MODEL (env.TASHBIH_MODEL overrides it); a request may name another model only from ALLOWED (used to compare them).
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type' };
const ALLOWED = ['@cf/openai/gpt-oss-120b', '@cf/qwen/qwen3.8-27b', '@cf/zai-org/glm-5.3', '@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/google/gemma-4-26b-a4b-it', '@cf/deepseek-ai/deepseek-v4.1-flash-1017', '@cf/mistralai/mistral-small-3.1-24b-instruct'];
const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';   // the best free model that answers directly (gpt-oss/gemma/qwen spend the token budget thinking; glm and deepseek need a paid plan)
const SYSTEM = `أنت محرك الاستنباط والتشبيه والقياس الشامل في تطبيق «الباحث القرآني». يُعطى لك رمز واحد (كلمة أو عبارة) وعليك أن تتبحّر في نظائره وتشبيهاته بلا حصر في كتب أو مصدر معيّن، وبأوسع تغطية منهجية عملية.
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
const textOf = (r) => typeof r === 'string' ? r : (r?.response ?? r?.result?.response ?? r?.choices?.[0]?.message?.content ?? r?.output_text ?? (Array.isArray(r?.output) ? r.output.map((o) => (o.content ?? []).map((c) => c.text ?? '').join('')).join('\n') : '') ?? '');
const send = (status, obj) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', ...cors } });
export default { async fetch(req, env) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405, headers: cors });
  let b; try { b = await req.json(); } catch { b = {}; }
  const q = String(b.q ?? '').replace(/\s+/g, ' ').trim();
  if (q.length < 1 || q.length > 80) return send(400, { error: 'bad query' });
  const model = ALLOWED.includes(b.model) ? b.model : (env.TASHBIH_MODEL || MODEL);
  try {
    const r = await env.AI.run(model, { messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: q }], max_tokens: 2500 });
    return send(200, { lines: clean(textOf(r)), model });
  } catch (e) { return send(502, { error: 'upstream', detail: String(e).slice(0, 200) }); }
} };
