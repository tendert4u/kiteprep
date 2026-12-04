// The KitePrep 11+ practice papers (PDFs built by tools/papers/build.mjs into papers/).
// Shared by the server (which checks access before sending a file) and the pages that list them.
// Paper 1 of each subject is free for anyone; papers 2–10 need a signed-in family with a live trial or plan.
export const PAPER_COUNT = 10;
export const FREE_PAPERS = [1];
export const PAPER_SUBJECTS = [
  { key: 'maths', name: 'Mathematics', icon: '🔢', file: 'Mathematics', time: '60 minutes', format: '34 written questions with working space, no calculator', answers: 'Answers, worked solutions and marking notes' },
  { key: 'english', name: 'English', icon: '📖', file: 'English', time: '75 minutes', format: 'An original passage, reading questions, grammar and a writing task', answers: 'Mark scheme, model answers and writing mark bands' },
  { key: 'vr', name: 'Verbal Reasoning', icon: '🔤', file: 'Verbal-Reasoning', time: '45 minutes', format: '60 multiple-choice questions in 12 types, with an answer sheet', answers: 'Answer key and an explanation for every question' },
  { key: 'nvr', name: 'Non-Verbal Reasoning', icon: '🔷', file: 'Non-Verbal-Reasoning', time: '40 minutes', format: '40 multiple-choice questions in 8 types, with an answer sheet', answers: 'Answer key and an explanation for every question' },
];
export const paperSubject = key => PAPER_SUBJECTS.find(s => s.key === key) || null;
export const isFreePaper = no => FREE_PAPERS.includes(+no);
const pad = no => String(no).padStart(2, '0');
/** Download URL served by the API (it checks access); `answers` picks the answer booklet. */
export const paperUrl = (key, no, answers = false, base = '') => `${base}api/papers/${key}/${pad(no)}${answers ? '-answers' : ''}`;
/** File name on disk (and the name the browser saves it as). */
export const paperFileName = (s, no, answers = false) => `KitePrep-11plus-${s.file}-Paper-${pad(no)}${answers ? '-Answers' : ''}.pdf`;
