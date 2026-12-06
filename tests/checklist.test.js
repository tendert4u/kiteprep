// The 61-skill 11+ syllabus: every skill points at real KitePrep topics (or is clearly marked as having no lesson yet).
import assert from 'node:assert/strict';
import { CHECKLIST, CHECKLIST_ORDER, SKILLS, SKILL_COUNT } from '../assets/js/data/checklist.js';
import { TOPICS } from '../assets/js/data/syllabus.js';
import { SUBTOPICS } from '../assets/js/data/skills.js';
let passed = 0; const ok = (c, m) => { assert.ok(c, m); passed++; console.log('  ✓ ' + m); };
ok(SKILL_COUNT === 61, '61 skills in the syllabus');
ok(CHECKLIST.vr.length === 21 && CHECKLIST.nvr.length === 11 && CHECKLIST.maths.length === 16 && CHECKLIST.english.length === 13, '21 verbal reasoning, 11 non-verbal reasoning, 16 maths and 13 English skills');
ok(new Set(Object.keys(SKILLS)).size === SKILL_COUNT, 'every skill has its own id');
ok(Object.values(SKILLS).every(k => k.topics.every(t => TOPICS[t])), 'every linked lesson is a real KitePrep topic');
ok(Object.values(SKILLS).every(k => !k.sub || SUBTOPICS[k.topics[0]]?.[k.sub]), 'every linked skill within a topic exists');
ok(Object.values(SKILLS).filter(k => !k.topics.length).length === 8, '8 skills are marked “lesson coming soon”');
ok(Object.values(SKILLS).every(k => k.title && k.about && k.about.length > 20), 'every skill has a title and a plain description');
const used = new Set(Object.values(SKILLS).flatMap(k => k.topics)); ok(Object.keys(TOPICS).filter(t => !used.has(t)).every(t => TOPICS[t].sats), 'every 11+ topic in KitePrep is part of the syllabus (SATs-only topics aside)');
ok(CHECKLIST_ORDER.every(s => CHECKLIST[s].every(k => SKILLS[k.id].subject === s)), 'skills are grouped by subject');
console.log(`\n${passed} syllabus checks passed`);
