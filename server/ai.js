// Claude-powered features: Socratic hints for pupils, and written insights / plan explanations for parents.
// Privacy: requests contain only the question, or anonymous learning statistics. Never names, emails or schools.
import Anthropic from '@anthropic-ai/sdk';

const MODEL = process.env.STUDYWISE_AI_MODEL || 'claude-opus-5-5';
export const aiEnabled = () => !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
let client = null; const anthropic = () => (client ||= new Anthropic()); // reads ANTHROPIC_API_KEY (and ANTHROPIC_BASE_URL if set)

async function structured({ system, user, schema, effort = 'medium', maxTokens = 16000 }) {
  const res = await anthropic().beta.messages.create({
    model: MODEL, max_tokens: maxTokens,
    betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', // re-run on a fallback model if a request is declined
    system, messages: [{ role: 'user', content: user }],
    output_config: { effort, format: { type: 'json_schema', schema } }
  });
  if (res.stop_reason === 'refusal') throw Object.assign(new Error('The AI declined this request.'), { status: 422 });
  if (res.stop_reason === 'max_tokens') throw Object.assign(new Error('The AI response was cut short.'), { status: 502 });
  const text = res.content.filter(b => b.type === 'text').map(b => b.text).join('');
  return JSON.parse(text);
}

const HINT_SYSTEM = `You are Pip, a friendly tutor for children aged 8 to 11 preparing for UK 11+ entrance exams.
A pupil is stuck on the question below and has asked for help. Write ONE short hint (at most two sentences, under 45 words) that helps them take the next step themselves.
Rules: never state the answer, never say which option is correct, never narrow the options down to one, and never do the final calculation for them. Ask a guiding question or point to the key idea or the next step. Use simple British English and an encouraging tone. The correct answer and method are supplied only so your hint is accurate: keep them secret.`;

export async function aiHint(q) {
  const user = JSON.stringify({ topic: q.topic, subject: q.subject, question: q.prompt, passage: q.passage || undefined, choices: q.choices || undefined, correct_answer_secret: q.answer || undefined, worked_method_secret: q.method || undefined });
  const out = await structured({ system: HINT_SYSTEM, user, effort: 'low', maxTokens: 8000, schema: { type: 'object', properties: { hint: { type: 'string' } }, required: ['hint'], additionalProperties: false } });
  const hint = String(out.hint || '').trim();
  if (!hint) throw Object.assign(new Error('No hint was produced.'), { status: 502 });
  // Never let the answer slip out: if the hint contains it, refuse rather than spoil the question.
  const a = String(q.answer || '').trim().toLowerCase();
  if (a && (/^[\d.,/£% -]+$/.test(a) ? new RegExp(`(^|[^\\d.])${a.replace(/[£%\s,]/g, '').replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}([^\\d]|$)`).test(hint.toLowerCase().replace(/,/g, '')) : hint.toLowerCase().includes(a))) throw Object.assign(new Error('Try one of the step-by-step hints instead.'), { status: 422 });
  return hint;
}

const REPORT_SYSTEM = `You are an experienced UK 11+ tutor writing to a parent about their child's progress on Studywise, an online learning platform.
You receive anonymous learning statistics as JSON. Use ONLY those facts, and don't invent scores, topics or dates. Studywise estimates are model-based: present them as estimates.
Write warmly, honestly and specifically, in plain British English for a non-specialist parent. Refer to the child as "your child".
Return:
- summary: 2 to 4 short paragraphs separated by blank lines. Cover where things stand against the exam and target, the biggest strengths, the most important gaps or misconceptions and why they matter, and how the learning habits look (pace, independence, confidence).
- actions: 3 to 5 concrete, encouraging things the parent can do at home this week (each under 25 words).`;
const PLAN_SYSTEM = `You are an experienced UK 11+ tutor explaining a personalised revision plan to a parent.
You receive anonymous facts about the child's learning and the plan the Studywise planner generated, as JSON. Use ONLY those facts.
Return:
- summary: 2 to 3 short paragraphs in plain British English explaining what the plan prioritises and why (gaps first, building blocks before dependent topics, mastery checks, spaced reviews, mocks before the exam), what the next fortnight focuses on, and whether the time available is enough.
- actions: 3 to 5 practical tips for helping the plan succeed at home (each under 25 words).`;

export async function aiInsights(kind, facts) {
  return structured({ system: kind === 'plan' ? PLAN_SYSTEM : REPORT_SYSTEM, user: JSON.stringify(facts), effort: 'medium',
    schema: { type: 'object', properties: { summary: { type: 'string' }, actions: { type: 'array', items: { type: 'string' } } }, required: ['summary', 'actions'], additionalProperties: false } });
}
export { Anthropic };
