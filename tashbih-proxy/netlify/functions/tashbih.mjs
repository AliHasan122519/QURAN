// Netlify Function (environment variable ANTHROPIC_API_KEY). URL: https://<site>.netlify.app/.netlify/functions/tashbih
import { suggest, cors } from '../../core.js';
export default async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405, headers: cors });
  let b; try { b = await req.json(); } catch { b = {}; }
  const out = await suggest(b.q, { key: process.env.ANTHROPIC_API_KEY, model: process.env.TASHBIH_MODEL || undefined });
  return new Response(JSON.stringify(out.body), { status: out.status, headers: { 'content-type': 'application/json', ...cors } });
};
