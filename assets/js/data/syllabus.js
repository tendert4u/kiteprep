// The full Studywise 11+ syllabus: every topic, grouped by subject.
import { MATHS } from '../gen/maths.js';
import { ENGLISH } from '../gen/english.js';
import { VR } from '../gen/vr.js';
import { NVR } from '../gen/nvr.js';

export const SYLLABUS = { maths: MATHS, english: ENGLISH, vr: VR, nvr: NVR };
export const TOPICS = {};
for (const [subject, list] of Object.entries(SYLLABUS)) list.forEach((t, i) => { t.subject = subject; t.order = i; TOPICS[t.id] = t; });

/** Generate a question; retries guard against the rare generator dead-end. */
import { SUBTOPICS } from './skills.js';
/** Generate a question. With `sub`, keep generating until it targets that subtopic (used for focused practice). */
export function question(topicId, level = 2, sub = null) {
  const t = TOPICS[topicId]; const subs = SUBTOPICS[topicId] || {}; let last = null;
  for (let i = 0; i < (sub ? 40 : 8); i++) {
    let q; try { q = t.gen(level); } catch (e) { if (i === 7 && !last) throw e; continue; }
    if (!q) continue; q.topic = topicId; q.subject = t.subject; q.level = level; if (!subs[q.sub]) q.sub = 'core';
    last = q; if (!sub || q.sub === sub) return q;
  }
  return last;
}
export const topicsFor = subjects => subjects.flatMap(s => SYLLABUS[s]);
