// The full Studywise 11+ syllabus: every topic, grouped by subject.
import { MATHS } from '../gen/maths.js';
import { ENGLISH } from '../gen/english.js';
import { VR } from '../gen/vr.js';
import { NVR } from '../gen/nvr.js';

export const SYLLABUS = { maths: MATHS, english: ENGLISH, vr: VR, nvr: NVR };
export const TOPICS = {};
for (const [subject, list] of Object.entries(SYLLABUS)) list.forEach((t, i) => { t.subject = subject; t.order = i; TOPICS[t.id] = t; });

/** Generate a question; retries guard against the rare generator dead-end. */
export function question(topicId, level = 2) {
  const t = TOPICS[topicId];
  for (let i = 0; i < 8; i++) { try { const q = t.gen(level); if (q) { q.topic = topicId; q.subject = t.subject; return q; } } catch (e) { if (i === 7) throw e; } }
  return null;
}
export const topicsFor = subjects => subjects.flatMap(s => SYLLABUS[s]);
