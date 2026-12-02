// Claude-powered features: Socratic hints for pupils, and written insights / plan explanations for parents.
// Privacy: requests contain only the question, or anonymous learning statistics. Never names, emails or schools.
import Anthropic from '@anthropic-ai/sdk';

const MODEL = process.env.STUDYWISE_AI_MODEL || 'claude-opus-5-5';
export const aiEnabled = () => !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
let client = null; const anthropic = () => (client ||= new Anthropic()); // reads ANTHROPIC_API_KEY (and ANTHROPIC_BASE_URL if set)

/** Does `text` give away `answer`? (numbers matched as whole numbers, words as substrings) */
export function leaks(text, answer) {
  const a = String(answer ?? '').trim().toLowerCase(); if (!a || !text) return false; const t = String(text).toLowerCase().replace(/,/g, '');
  if (/^[\d.,/£% -]+$/.test(a)) { const core = a.replace(/[£%\s,]/g, ''); if (!core) return false; return new RegExp(`(^|[^\\d.])${core.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}([^\\d]|$)`).test(t); }
  return t.includes(a);
}

async function structured({ system, user, schema, effort = 'medium', maxTokens = 16000 }) {
  const res = await anthropic().beta.messages.create({
    model: MODEL, max_tokens: maxTokens,
    betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', // re-run on a fallback model if a request is declined
    system, messages: [{ role: 'user', content: user }], // user: a string, or content blocks (image + text)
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
  if (leaks(hint, q.answer)) throw Object.assign(new Error('Try one of the step-by-step hints instead.'), { status: 422 });
  return hint;
}

// Shared rules so parents never meet jargon, or mistake readiness for a test score or a pass prediction.
const PLAIN = `Plain words only. Never use technical terms such as "model", "model-based", "algorithm", "data", "percentile", "probability", "mastery score" or "standardised".
Readiness (a percentage) means roughly how much of the exam's syllabus your child has secured so far. It is NOT a test mark, a pass mark or a chance of passing. Describe it in everyday words, for example "about 62% of the topics for the Kent Test are secure so far".
Any score or readiness figure is an estimate from practice on Studywise so far, and it becomes more accurate with more practice. Say that simply once, for example "this is our estimate from their practice so far, not a test result". Never promise or predict a pass or a school place.`;
const REPORT_SYSTEM = `You are an experienced UK 11+ tutor writing to a parent about their child's progress on Studywise, an online learning platform.
You receive anonymous learning statistics as JSON. Use ONLY those facts, and don't invent scores, topics or dates.
Write warmly, honestly and specifically, in plain British English for a non-specialist parent. Refer to the child as "your child".
${PLAIN}
Return:
- summary: 2 to 4 short paragraphs separated by blank lines. Cover where things stand against the exam and target, the biggest strengths, the most important gaps or misconceptions and why they matter, and how the learning habits look (pace, independence, confidence).
- actions: 3 to 5 concrete, encouraging things the parent can do at home this week (each under 25 words).`;
const PLAN_SYSTEM = `You are an experienced UK 11+ tutor explaining a personalised revision plan to a parent.
You receive anonymous facts about the child's learning and the plan the Studywise planner generated, as JSON. Use ONLY those facts.
${PLAIN}
Return:
- summary: 2 to 3 short paragraphs in plain British English explaining what the plan prioritises and why (gaps first, building blocks before dependent topics, mastery checks, spaced reviews, mocks before the exam), what the next fortnight focuses on, and whether the time available is enough.
- actions: 3 to 5 practical tips for helping the plan succeed at home (each under 25 words).`;

export async function aiInsights(kind, facts) {
  return structured({ system: kind === 'plan' ? PLAN_SYSTEM : REPORT_SYSTEM, user: JSON.stringify(facts), effort: 'medium',
    schema: { type: 'object', properties: { summary: { type: 'string' }, actions: { type: 'array', items: { type: 'string' } } }, required: ['summary', 'actions'], additionalProperties: false } });
}

/* ---------- whiteboard: "Check my working" ---------- */
const CHECK_SYSTEM = `You are Pip, a warm, patient tutor for children aged 7 to 11 preparing for UK 11+ exams. A pupil has worked out a challenge question on a digital whiteboard and pressed "Check my working".
You receive: a picture of their whiteboard page (it may be blank or messy), the question, the correct answer and worked method (SECRET: for your accuracy only), common misconceptions for this question type, the pupil's typed final answer, and sometimes the pupil's own correction of how you read their writing.
Do this:
1. transcription: write out the pupil's working exactly as written, one line per line, using ×, ÷, −, =, ², ³ and digits. Do not fix their mistakes. Mark anything you can't read as [unclear]. If the pupil has supplied a correction, treat their correction as exactly what they wrote and return it as the transcription.
2. interpreted_answer: the final answer the pupil gives (their typed answer if there is one, otherwise the last result in their working), or an empty string.
3. status, one of: "correct" (right answer, sound method), "method_slip" (sound method but a small calculation or copying slip), "partly" (some right steps, but a gap in understanding stops them), "incorrect" (the approach does not work), "unclear" (no working or it cannot be read).
4. misconceptions: the specific misunderstandings the working shows, each with a short child-neutral label (reuse a label from the supplied list when it fits) and the evidence (which line shows it). Empty if none. Do not invent misconceptions the working does not show.
5. foundations_ok: true if the working shows they understand the key idea the lesson taught, even if there is a slip.
6. hint: ONE short Socratic hint (at most two sentences, under 40 words) that helps them find their own mistake or take the next step.
7. next_step: one short, concrete thing to try now (under 30 words), e.g. which line to look at again.
8. praise: one specific, honest encouraging sentence about something they did well (under 25 words).
Rules: unless status is "correct", never state the correct final answer, never say which number is right, and never do the final calculation for them. Point to the step instead. Use simple British English. Be kind: mistakes are how we learn.`;
const CHECK_SCHEMA = { type: 'object', additionalProperties: false, required: ['transcription', 'interpreted_answer', 'status', 'misconceptions', 'foundations_ok', 'hint', 'next_step', 'praise'],
  properties: { transcription: { type: 'string' }, interpreted_answer: { type: 'string' }, status: { type: 'string', enum: ['correct', 'method_slip', 'partly', 'incorrect', 'unclear'] },
    misconceptions: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['label', 'evidence'], properties: { label: { type: 'string' }, evidence: { type: 'string' } } } },
    foundations_ok: { type: 'boolean' }, hint: { type: 'string' }, next_step: { type: 'string' }, praise: { type: 'string' } } };
const SAFE_HINT = 'Look back at each line of your working. Which step would you check first?';
const SAFE_NEXT = 'Re-read the question, then check each calculation line by line.';
/** Make sure nothing in the feedback gives the answer away (unless the pupil already has it right). */
function guard(out, q) {
  const ok = out.status === 'correct';
  const fix = (v, safe) => (!ok && leaks(v, q.answer)) ? safe : String(v || '').trim().slice(0, 400) || safe;
  return { transcription: String(out.transcription || '').slice(0, 3000), interpreted: String(out.interpreted_answer || '').slice(0, 120), status: out.status,
    misconceptions: (out.misconceptions || []).slice(0, 4).map(m => ({ label: String(m.label || '').slice(0, 120), evidence: ok ? String(m.evidence || '').slice(0, 200) : (leaks(m.evidence, q.answer) ? '' : String(m.evidence || '').slice(0, 200)) })).filter(m => m.label),
    foundationsOk: !!out.foundations_ok, hint: fix(out.hint, SAFE_HINT), nextStep: fix(out.next_step, SAFE_NEXT), praise: fix(out.praise, 'Great effort showing your working!') };
}
export async function checkWorking({ q, given, correction, image }) {
  const facts = { question: q.prompt.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(), topic: q.title || q.topic, correct_answer_secret: q.answer, worked_method_secret: q.method.map(x => x.replace(/<[^>]*>/g, '')),
    common_misconceptions: Object.values(q.mis || {}), pupil_typed_answer: given || '(none)', pupil_correction_of_your_reading: correction || undefined };
  const content = [];
  if (image) content.push({ type: 'image', source: { type: 'base64', media_type: image.mime, data: image.data } });
  content.push({ type: 'text', text: (image ? 'The picture above is the pupil\'s whiteboard page.\n' : 'There is no picture: rely on the typed answer and any correction.\n') + JSON.stringify(facts) });
  const out = await structured({ system: CHECK_SYSTEM, user: content, schema: CHECK_SCHEMA, effort: 'medium', maxTokens: 16000 });
  return guard(out, q);
}
const norm = v => String(v ?? '').toLowerCase().replace(/[£,\s]|cm²|cm³|cm|°|%|p$/g, '');
/** Offline stand-in for checkWorking(): marks the typed answer and finds known misconceptions. It cannot read handwriting. */
export function mockCheck({ q, given, correction }) {
  const g = String(given || '').trim(); const right = !!g && [q.answer, ...(q.accept || [])].some(x => norm(x) === norm(g));
  const mis = !right && g && q.mis && q.mis[g] ? [{ label: q.mis[g], evidence: `Your answer ${g}` }] : [];
  const steps = (q.method || []).slice(0, -1).map(x => x.replace(/<[^>]*>/g, '')).filter(x => !leaks(x, q.answer));
  return guard({ transcription: correction || '', interpreted_answer: g, status: !g ? 'unclear' : right ? 'correct' : mis.length ? 'incorrect' : 'partly', misconceptions: mis, foundations_ok: !!right,
    hint: right ? 'Brilliant! Can you explain each step out loud, like a teacher?' : steps[0] || SAFE_HINT, next_step: right ? 'Try another challenge, or a harder level.' : steps[1] || SAFE_NEXT,
    praise: g ? 'Well done for having a go and showing your answer.' : 'Write your working on the board and type your answer, then check again.' }, q);
}
export { Anthropic };
