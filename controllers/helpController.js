import Faq from '../models/Faq.js';

const ENABLE_AI = String(process.env.HELP_ENABLE_AI || 'true') === 'true';
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';
const FAQ_THRESHOLD = Number(process.env.HELP_FAQ_THRESHOLD || 0.72);

function tokenize(text = '') {
  return String(text)
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[^a-z0-9ạ-ỹ\s]/gi, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function tf(tokens) {
  const m = new Map();
  tokens.forEach(t => m.set(t, (m.get(t) || 0) + 1));
  const denom = tokens.length || 1;
  const out = new Map();
  m.forEach((c, k) => out.set(k, c / denom));
  return out;
}

function cosine(a, b) {
  let dot = 0, na = 0, nb = 0;
  const keys = new Set([...a.keys(), ...b.keys()]);
  for (const k of keys) {
    const va = a.get(k) || 0;
    const vb = b.get(k) || 0;
    dot += va * vb;
    na += va * va;
    nb += vb * vb;
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb) || 1;
  return dot / denom;
}

async function searchFaq(query) {
  const q = (query || '').trim();
  if (!q) return { items: [], best: null };
  // Phase 1: text search only (to leverage text index safely)
  let candidates = await Faq.find({ $text: { $search: q } })
    .select('question answer tags score')
    .sort({ score: { $meta: 'textScore' }, updatedAt: -1 })
    .limit(50)
    .lean()
    .catch(() => []);

  // Phase 2: if no text hits, fallback to regex-based candidates
  if (!candidates || candidates.length === 0) {
    candidates = await Faq.find({
      $or: [
        { question: { $regex: q, $options: 'i' } },
        { tags: { $elemMatch: { $regex: q, $options: 'i' } } }
      ]
    })
      .select('question answer tags')
      .limit(50)
      .lean();
  }

  const qVec = tf(tokenize(q));
  let scored = candidates.map(it => ({
    item: it,
    score: cosine(qVec, tf(tokenize(it.question + ' ' + (it.tags || []).join(' '))))
  }));
  scored.sort((a,b) => b.score - a.score);
  return { items: scored, best: scored[0] || null };
}

async function askOpenAI(message, related = []) {
  if (!ENABLE_AI || !OPENAI_API_KEY) {
    return { answer: 'Xin lỗi, hiện chưa thể trả lời câu hỏi này.', source: 'none' };
  }
  const system = `Bạn là trợ lý hỗ trợ ứng dụng đặt vé xem phim. Trả lời ngắn gọn, đúng trọng tâm theo ngữ cảnh Việt Nam.
Nếu có thông tin FAQ liên quan, ưu tiên sử dụng.`;
  const context = related.slice(0,3).map((r,i)=>`Q${i+1}: ${r.item.question}\nA${i+1}: ${r.item.answer}`).join('\n---\n');
  const payload = {
    model: OPENAI_MODEL,
    messages: [
      { role: 'system', content: system },
      context ? { role: 'user', content: `FAQ liên quan:\n${context}` } : null,
      { role: 'user', content: `Câu hỏi: ${message}` }
    ].filter(Boolean),
    temperature: 0.2
  };
  const resp = await fetch((process.env.OPENAI_API_BASE || 'https://api.openai.com/v1') + '/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify(payload)
  });
  if (!resp.ok) {
    const t = await resp.text().catch(()=> '');
    return { answer: 'Xin lỗi, hiện chưa thể trả lời câu hỏi này.', source: 'ai_error', meta: t };
  }
  const json = await resp.json();
  const answer = json?.choices?.[0]?.message?.content?.trim() || 'Xin lỗi, hiện chưa thể trả lời câu hỏi này.';
  return { answer, source: 'ai' };
}

export const ask = async (req, res, next) => {
  try {
    const { message = '' } = req.body || {};
    const q = String(message || '').trim();
    if (!q) return res.status(400).json({ success: false, message: 'Message is required' });

    const { items, best } = await searchFaq(q);
    if (best && best.score >= FAQ_THRESHOLD) {
      return res.status(200).json({ success: true, source: 'faq', answer: best.item.answer, score: best.score, related: items.slice(0,3).map(x=>x.item) });
    }

    const ai = await askOpenAI(q, items);
    return res.status(200).json({ success: true, source: ai.source || 'ai', answer: ai.answer, related: items.slice(0,3).map(x=>x.item) });
  } catch (err) { next(err); }
};
