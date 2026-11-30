// Exam boards / entrance tests and the schools that use them.
// Formats change: always confirm the current provider on the school or local authority admissions page.
export const LEARNING_OUTCOMES = [
  { code: 'LO1', title: 'Secure the core: fluent, accurate English and maths',
    text: 'By test day, the child will apply the Key Stage 2 English and maths curriculum, plus the Year 6–7 stretch content that selective tests reward, accurately and fluently. Every syllabus topic should reach at least 85% accuracy at or under exam pace.',
    measures: ['Every English & maths syllabus topic ticked as complete', 'Rolling accuracy ≥ 85% on each topic', 'Average time per question at or below the exam target'] },
  { code: 'LO2', title: 'Reason confidently under real exam conditions',
    text: 'The child will solve unfamiliar verbal and non-verbal reasoning problems, and complete full timed mock papers in their target exam\'s format, using systematic strategies. They should reach their target standardised score and be in the top quartile of the Studywise cohort for their exam.',
    measures: ['All VR & NVR topics ticked as complete', 'Three consecutive timed mocks at or above the target score', 'Cohort percentile ≥ 75 for the chosen exam'] }
];

export const SUBJECTS = {
  maths: { name: 'Maths', short: 'Maths', color: 'maths', icon: '➗' },
  english: { name: 'English', short: 'English', color: 'english', icon: '📖' },
  vr: { name: 'Verbal Reasoning', short: 'VR', color: 'vr', icon: '🔤' },
  nvr: { name: 'Non-Verbal Reasoning', short: 'NVR', color: 'nvr', icon: '🔷' }
};

// mock: list of sections {subject, n (questions), mins}
export const EXAMS = {
  universal: {
    name: 'All-Rounder (not decided yet)', board: 'Studywise blended', type: 'Recommended when schools are not chosen',
    summary: 'Covers all four subjects at the highest common standard, mixing GL-style multiple choice, CEM-style timed mixed sections and written-answer papers. A child who finishes this plan can sit any 11+ with confidence.',
    subjects: ['maths', 'english', 'vr', 'nvr'], weights: { maths: 30, english: 30, vr: 20, nvr: 20 }, answerFormat: 'Mixed: multiple choice and written answers',
    mock: [{ subject: 'english', n: 8, mins: 8 }, { subject: 'maths', n: 8, mins: 8 }, { subject: 'vr', n: 8, mins: 6 }, { subject: 'nvr', n: 6, mins: 5 }], writing: true
  },
  kent: {
    name: 'Kent Test', board: 'GL Assessment (for Kent County Council)', type: 'Grammar school',
    summary: 'Sat in September of Year 6. One paper of English and maths, and one reasoning paper covering verbal, non-verbal and spatial reasoning. Answers are multiple choice. There is also a writing task, used only in headteacher assessment.',
    subjects: ['english', 'maths', 'vr', 'nvr'], weights: { english: 25, maths: 25, vr: 25, nvr: 25 }, answerFormat: 'Multiple choice (separate answer sheet)',
    mock: [{ subject: 'english', n: 8, mins: 8 }, { subject: 'maths', n: 8, mins: 8 }, { subject: 'vr', n: 8, mins: 6 }, { subject: 'nvr', n: 8, mins: 6 }], writing: true
  },
  bucks: {
    name: 'Buckinghamshire Secondary Transfer Test', board: 'GL Assessment (for The Buckinghamshire Grammar Schools)', type: 'Grammar school',
    summary: 'Two papers sat in September of Year 6. They cover verbal skills (verbal reasoning plus English comprehension and vocabulary), maths and non-verbal reasoning. Answers are multiple choice.',
    subjects: ['vr', 'english', 'maths', 'nvr'], weights: { vr: 35, english: 15, maths: 25, nvr: 25 }, answerFormat: 'Multiple choice',
    mock: [{ subject: 'vr', n: 10, mins: 8 }, { subject: 'english', n: 6, mins: 6 }, { subject: 'maths', n: 8, mins: 8 }, { subject: 'nvr', n: 8, mins: 6 }]
  },
  gl: {
    name: 'GL Assessment 11+ (other areas)', board: 'GL Assessment', type: 'Grammar school',
    summary: 'GL is now the main 11+ provider for grammar schools in England. Areas choose which of English, maths, VR and NVR to test, so check your local authority\'s combination. Usually multiple choice.',
    subjects: ['english', 'maths', 'vr', 'nvr'], weights: { english: 25, maths: 25, vr: 25, nvr: 25 }, answerFormat: 'Multiple choice or standard format',
    mock: [{ subject: 'english', n: 8, mins: 8 }, { subject: 'maths', n: 8, mins: 8 }, { subject: 'vr', n: 8, mins: 6 }, { subject: 'nvr', n: 6, mins: 5 }]
  },
  cem: {
    name: 'CEM-style / Cambridge assessments', board: 'Cambridge (CEM legacy format)', type: 'Independent & some legacy grammar',
    summary: 'The paper CEM 11+ for grammar consortia has largely ended, and most areas have moved to GL. Some schools still use Cambridge entrance assessments. These tests have short, strictly timed mixed sections (verbal ability, numerical reasoning, NVR) with a heavy vocabulary load.',
    subjects: ['english', 'maths', 'vr', 'nvr'], weights: { english: 30, maths: 30, vr: 20, nvr: 20 }, answerFormat: 'Mixed timed sections',
    mock: [{ subject: 'vr', n: 8, mins: 5 }, { subject: 'maths', n: 8, mins: 7 }, { subject: 'nvr', n: 6, mins: 4 }, { subject: 'english', n: 8, mins: 7 }]
  },
  csse: {
    name: 'CSSE (Essex)', board: 'Consortium of Selective Schools in Essex', type: 'Grammar school',
    summary: 'Two papers: English (comprehension, vocabulary and a continuous writing task) and maths. There is no verbal or non-verbal reasoning. Answers are written, not multiple choice, so showing working and accuracy really matter.',
    subjects: ['english', 'maths'], weights: { english: 50, maths: 50 }, answerFormat: 'Written answers (not multiple choice)',
    mock: [{ subject: 'english', n: 10, mins: 10 }, { subject: 'maths', n: 12, mins: 12 }], writing: true, written: true
  },
  sutton: {
    name: 'Sutton SET (Selective Eligibility Test)', board: 'Sutton grammar schools', type: 'Grammar school',
    summary: 'Stage 1 is a multiple-choice English and maths test. Children who pass go on to the individual schools\' stage 2 written papers.',
    subjects: ['english', 'maths'], weights: { english: 50, maths: 50 }, answerFormat: 'Multiple choice, then written stage 2',
    mock: [{ subject: 'english', n: 10, mins: 10 }, { subject: 'maths', n: 12, mins: 12 }], writing: true
  },
  fsce: {
    name: 'FSCE-set tests', board: 'FSCE (independent test provider)', type: 'Grammar school',
    summary: 'Used by some grammar schools and consortia. Typically English (comprehension and writing) and maths, sometimes with reasoning. Questions mix multiple choice and written answers.',
    subjects: ['english', 'maths', 'vr'], weights: { english: 40, maths: 40, vr: 20 }, answerFormat: 'Mixed',
    mock: [{ subject: 'english', n: 8, mins: 9 }, { subject: 'maths', n: 10, mins: 10 }, { subject: 'vr', n: 6, mins: 5 }], writing: true
  },
  iseb: {
    name: 'ISEB Common Pre-Test', board: 'Independent Schools Examinations Board', type: 'Independent school',
    summary: 'An online, adaptive test usually taken in Year 6 (sometimes Year 5) for independent schools. It covers English, maths, verbal and non-verbal reasoning, and questions get harder as your child answers correctly.',
    subjects: ['english', 'maths', 'vr', 'nvr'], weights: { english: 25, maths: 25, vr: 25, nvr: 25 }, answerFormat: 'On-screen adaptive multiple choice',
    mock: [{ subject: 'english', n: 8, mins: 7 }, { subject: 'maths', n: 8, mins: 8 }, { subject: 'vr', n: 8, mins: 6 }, { subject: 'nvr', n: 8, mins: 6 }], adaptive: true
  },
  sats: {
    name: 'KS2 SATs (Year 6)', board: 'Standards and Testing Agency (national curriculum tests)', type: 'Year 6 national tests',
    summary: 'Sat by every Year 6 pupil in England in May. Maths: an arithmetic paper (30 minutes) and two reasoning papers (40 minutes each). English: a reading paper (60 minutes), and grammar, punctuation & spelling (a 45-minute questions paper plus a spelling test). Results are scaled scores from 80 to 120: 100 or more meets the expected standard. Writing is assessed by the teacher.',
    subjects: ['maths', 'english'], weights: { maths: 50, english: 50 }, answerFormat: 'Written answers, some multiple choice',
    mock: [{ subject: 'maths', n: 12, mins: 10, title: 'Arithmetic (Paper 1)', topics: ['m-arithmetic', 'm-calculation', 'm-fractions', 'm-fdp'] }, { subject: 'maths', n: 8, mins: 12, title: 'Reasoning (Papers 2 & 3)', topics: ['m-problem-solving', 'm-ratio', 'm-measures', 'm-geometry', 'm-area', 'm-statistics', 'm-algebra', 'm-place-value'] },
      { subject: 'english', n: 6, mins: 12, title: 'Reading', topics: ['e-comprehension', 'e-figurative', 'e-cloze'] }, { subject: 'english', n: 10, mins: 10, title: 'Grammar, punctuation & spelling', topics: ['e-gps', 'e-grammar', 'e-punctuation', 'e-spelling'] }],
    written: true, sats: true, scale: 'sats', years: [5, 6]
  },
  independent: {
    name: 'Independent school own papers & scholarships', board: 'Individual schools', type: 'Independent school / scholarship',
    summary: 'Schools set their own English (comprehension and creative writing) and maths papers, often with harder problem solving, plus an interview. Scholarships need the stretch (level 3) questions, an excellent piece of writing and confident interview answers.',
    subjects: ['english', 'maths', 'vr', 'nvr'], weights: { english: 40, maths: 40, vr: 10, nvr: 10 }, answerFormat: 'Written answers + interview',
    mock: [{ subject: 'english', n: 10, mins: 12 }, { subject: 'maths', n: 12, mins: 14 }, { subject: 'vr', n: 4, mins: 4 }], writing: true, written: true, scholarship: true
  }
};

// A starter directory. Parents can also type any school and pick its exam.
export const SCHOOLS = [
  { name: 'Any Kent grammar school', exam: 'kent', area: 'Kent' },
  { name: 'Tonbridge Grammar School', exam: 'kent', area: 'Kent', intake: 'Girls', address: 'Deakin Leas, Tonbridge, Kent, TN9 2JR', phone: '01732 365125', web: 'https://www.tgs.kent.sch.uk', email: 'office@tgs.kent.sch.uk' },
  { name: 'The Judd School', exam: 'kent', area: 'Kent', intake: 'Boys', address: 'Brook Street, Tonbridge, Kent, TN9 2PN', phone: '01732 770880', web: 'https://judd.online' },
  { name: 'Dartford Grammar School', exam: 'kent', area: 'Kent', intake: 'Boys', address: 'West Hill, Dartford, Kent, DA1 2HW', phone: '01322 223039', web: 'https://www.dartfordgrammarschool.org.uk' },
  { name: 'Invicta Grammar School', exam: 'kent', area: 'Kent', intake: 'Girls', address: 'Huntsman Lane, Maidstone, Kent, ME14 5DS', phone: '01622 755856', web: 'https://invicta.viat.org.uk', email: 'office@invicta.viat.org.uk' },
  { name: 'Any Buckinghamshire grammar school', exam: 'bucks', area: 'Buckinghamshire' },
  { name: 'Dr Challoner\'s Grammar School', exam: 'bucks', area: 'Buckinghamshire', intake: 'Boys', address: 'Chesham Road, Amersham, Buckinghamshire, HP6 5HA', phone: '01494 787500', web: 'https://www.challoners.com' },
  { name: 'Royal Grammar School, High Wycombe', exam: 'bucks', area: 'Buckinghamshire', intake: 'Boys', address: 'Amersham Road, High Wycombe, Buckinghamshire, HP13 6QT', phone: '01494 524955', web: 'https://www.rgshw.com', email: 'admin@rgshw.com' },
  { name: 'Aylesbury Grammar School', exam: 'bucks', area: 'Buckinghamshire', intake: 'Boys', address: 'Walton Road, Aylesbury, Buckinghamshire, HP21 7RP', phone: '01296 484545', web: 'https://www.ags.bucks.sch.uk', email: 'office@ags.bucks.sch.uk' },
  { name: 'Colchester Royal Grammar School', exam: 'csse', area: 'Essex', intake: 'Boys', address: '6 Lexden Road, Colchester, Essex, CO3 3ND', phone: '01206 509100', web: 'https://www.crgs.co.uk' },
  { name: 'Chelmsford County High School for Girls', exam: 'csse', area: 'Essex', intake: 'Girls', address: 'Broomfield Road, Chelmsford, Essex, CM1 1RW', phone: '01245 352592', web: 'https://www.cchs.co.uk', email: 'office@cchs.co.uk' },
  { name: 'King Edward VI Grammar School, Chelmsford', exam: 'csse', area: 'Essex', intake: 'Boys', address: 'Broomfield Road, Chelmsford, Essex, CM1 3SX', phone: '01245 353510', web: 'https://www.kegs.org.uk', email: 'office@kegs.org.uk' },
  { name: 'Southend High School for Boys', exam: 'csse', area: 'Essex', intake: 'Boys', address: 'Prittlewell Chase, Southend-on-Sea, Essex, SS0 0RG', phone: '01702 606200', web: 'https://www.shsb.org.uk' },
  { name: 'Westcliff High School for Girls', exam: 'csse', area: 'Essex', intake: 'Girls', address: 'Kenilworth Gardens, Westcliff-on-Sea, Essex, SS0 0BS', phone: '01702 476026', web: 'https://www.whsg.info' },
  { name: 'Wallington County Grammar School', exam: 'sutton', area: 'Sutton', intake: 'Boys', address: 'Croydon Road, Wallington, Surrey, SM6 7PH', phone: '020 8647 2235', web: 'https://www.wcgs-sutton.co.uk' },
  { name: 'Sutton Grammar School', exam: 'sutton', area: 'Sutton', intake: 'Boys', address: 'Manor Lane, Sutton, Surrey, SM1 4AS', phone: '020 8642 3821', web: 'https://www.suttongrammar.sutton.sch.uk' },
  { name: 'Nonsuch High School for Girls', exam: 'sutton', area: 'Sutton', intake: 'Girls', address: 'Ewell Road, Cheam, Sutton, Surrey, SM3 8AB', phone: '020 8394 3400', web: 'https://www.nonsuchschool.org' },
  { name: 'Wilson\'s School', exam: 'sutton', area: 'Sutton', intake: 'Boys', address: 'Mollison Drive, Wallington, Surrey, SM6 9JW', phone: '020 8773 2931', web: 'https://www.wilsons.school', email: 'office@wilsonsschool.sutton.sch.uk' },
  { name: 'Other grammar school (GL Assessment area)', exam: 'gl', area: 'Various' },
  { name: 'Grammar school using FSCE tests', exam: 'fsce', area: 'Various' },
  { name: 'Independent school (ISEB Common Pre-Test)', exam: 'iseb', area: 'Independent' },
  { name: 'Independent school (own papers / scholarship)', exam: 'independent', area: 'Independent' },
  { name: 'School using Cambridge / CEM-style test', exam: 'cem', area: 'Various' }
];
// Contact details: from the Department for Education's Get Information About Schools register and the schools' own websites (checked November 2026).
export const SCHOOLS_CHECKED = 'November 2026';
/** What to tell parents about each exam's schools, especially when there's no fixed list. */
export const SCHOOL_NOTES = {
  kent: 'Every state grammar school in Kent uses the Kent Test. Some of them are listed below; Kent County Council publishes the full list.',
  bucks: 'Every state grammar school in Buckinghamshire uses the Secondary Transfer Test. Some of them are listed below.',
  csse: 'The Consortium of Selective Schools in Essex (CSSE) sets the test for these grammar schools.',
  sutton: 'The Sutton grammar schools share the Selective Eligibility Test (SET) as their first stage.',
  gl: 'Many grammar school areas use GL Assessment tests, but each area chooses its subjects. Your local authority\'s admissions page lists your local grammar schools and their test.',
  fsce: 'Some grammar schools and consortia commission FSCE tests. Check each school\'s admissions policy.',
  cem: 'A few schools still use Cambridge-style assessments. Check each school\'s admissions policy.',
  iseb: 'Many independent senior schools use the ISEB Common Pre-Test. The school you apply to books it for your child.',
  independent: 'Independent schools set their own papers and interviews. Each school publishes its own registration deadline.',
  universal: 'Not chosen schools yet? The All-Rounder plan prepares your child for any of the tests on this page, so you can decide later.',
  sats: 'Every Year 6 pupil at a state primary school in England sits the KS2 SATs at their own school in May.'
};

/** Merge several target exams into one study profile (union of subjects, averaged weights). */
export function profileFor(examIds) {
  const ids = (examIds && examIds.length) ? [...new Set(examIds)] : ['universal'];
  if (ids.length === 1) return { ids, ...EXAMS[ids[0]] };
  const subjects = [...new Set(ids.flatMap(i => EXAMS[i].subjects))];
  const weights = {}; for (const s of subjects) weights[s] = Math.round(ids.reduce((t, i) => t + (EXAMS[i].weights[s] || 0), 0) / ids.length);
  return { ids, name: ids.map(i => EXAMS[i].name).join(' + '), board: 'Combined plan', summary: 'Your child is sitting more than one test, so the plan covers every subject they need and the mocks rotate between formats.', subjects, weights, mock: EXAMS[ids[0]].mock, writing: ids.some(i => EXAMS[i].writing), written: ids.some(i => EXAMS[i].written), answerFormat: 'Mixed' };
}
