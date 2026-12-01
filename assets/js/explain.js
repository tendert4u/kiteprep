// Plain-English explanations of every number Studywise shows: what it means and exactly how it was worked out.
// Each function returns HTML for a tooltip (use with tip() from ui.js).
import { esc } from './util.js';
import { TOPICS, SYLLABUS } from './data/syllabus.js';
import { SUBJECTS } from './data/exams.js';
import * as st from './store.js';
import * as H from './houses.js';

const L = st.L; const pct = x => Math.round(x) + '%';
const foot = t => `<span class="tf">${t}</span>`;
const subjName = s => SUBJECTS[s].name;

export function readiness(c) {
  const r = L.readinessModel(c); const tot = r.subjects.reduce((a, s) => a + (r.weights[s] || 25), 0);
  return `<b>Exam ready: ${r.readiness}%</b><br>How much of the ${esc(st.profile(c).name)} syllabus ${esc(c.name)} has learned, weighted by how much each subject counts in the exam.
  <table>${r.subjects.map(s => `<tr><td>${subjName(s)}</td><td class="n">${r.bySubject[s]}%</td><td class="n">× ${Math.round((r.weights[s] || 25) / tot * 100)}%</td></tr>`).join('')}<tr><td><b>Weighted total</b></td><td class="n" colspan="2"><b>= ${r.readiness}%</b></td></tr></table>
  ${foot('Each subject\'s figure is the average mastery of its topics. Topics not started count as 5%. Mastery rises with correct answers, more for harder levels; hints and very slow answers count for less.')}`;
}
export function predicted(c) {
  const r = L.readinessModel(c);
  const S = r.scale; return `<b>Estimated ${S.name}: ${r.rangeText}</b> (best single guess ${r.predictedStd})<br>Confidence: ${L.CONFIDENCE[r.confidence]}. We show a range because these estimates are not yet checked against real exam results.<br>${S.note}
  <span class="tf">From readiness: ${S.min} + ${r.readiness} × ${S.k} = <b>${r.baseStd}</b>${r.mockStd ? `<br>Averaged with the latest mock (${r.mockStd}) → <b>${r.predictedStd}</b>` : ''}<br>Target: ${r.target}. ${S.key === 'sats' ? 'This is a guide: the real conversion from marks to scaled scores is published each summer.' : 'This is a guide, not a guarantee: each school sets its own pass mark.'}</span>`;
}
export function trend(c) {
  const r = L.readinessModel(c);
  return `<b>Trend: ${r.slopePerWeek >= 0 ? '+' : ''}${r.slopePerWeek ?? '—'} points a week</b><br>The straight-line trend through ${r.points} daily readiness snapshots from the last 6 weeks.${r.projected != null ? `${foot(`Projection: ${r.readiness}% now + trend × ${r.daysLeft} days × 0.75 (progress usually slows near the top) = <b>${r.projected}%</b>, about a score of ${r.projectedStd}. ${r.onTrack ? 'That reaches' : 'That is below'} the target of ${r.target}.`)}` : foot('A projection appears once there are a few days of data and an exam date.')}`;
}
export const daysLeft = c => { const r = L.readinessModel(c); return `<b>${r.daysLeft} days</b> until ${r.goalLabel === 'end of Year 5' ? '11+ ready goal: the end of Year 5' : r.goalLabel} (${new Date(r.examDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}).${foot('Studywise aims for every child to be 11+ ready by the end of Year 5. If the exam comes sooner, the plan finishes by the exam instead.')}`; };
export const onTrack = c => { const r = L.readinessModel(c); return `<b>${r.onTrack ? 'On track' : 'Needs a push'}</b><br>Compares the projected score at the exam date (${r.projectedStd ?? '—'}) with the target (${r.target}).${r.onTrack === false && r.neededPerWeek != null ? foot(`To reach the target, readiness needs to rise by about ${r.neededPerWeek} points a week.`) : ''}`; };

export function streak(c) {
  const practisedToday = c.lastDay === new Date().toDateString();
  return `<b>${c.streak}-day streak</b> 🔥<br>Days in a row on which ${esc(c.name)} logged in to learn.${foot(`${practisedToday ? 'Today counts!' : `Practise today to make it ${c.streak + 1}.`} Best streak: ${Math.max(c.bestStreak || 0, c.streak)} days. Missing a day starts it again at 1.`)}`;
}
export const goal = c => { const g = L.goalInfo(c); const r = L.readinessModel(c); return `<b>Goal: ${L.scaleFor(c).exam} ready by ${new Date(g.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</b><br>Studywise aims for every child to reach the 11+ exam standard in every topic by the end of Year 5, even starting in Year 2 or 3 or below the expected level. The levels climb on the way: Foundation (Years 2–3), then Year 4, then the 11+ standard.${foot(`Now: ${r.readiness}% exam ready, ${r.daysLeft} days to go.`)}`; };
export const coins = c => `<b>${c.coins} coins</b> 🪙<br>Earned by learning: +10 for a correct answer (+5 if a hint was used), +5 speed bonus, +100 for mastering a topic, +30 for on-time homework, +150 for a mock, +50 per check-up part, +25 per badge.${foot('Spend them in the avatar shop, or save up for a reward goal set at home.')}`;
export function house(c) {
  const s = H.standings(c); const h = H.houseOf(c);
  return `<b>${h.emoji} ${h.name} House</b><br>“${esc(h.motto)}”. Every correct answer earns a point for your house.${H.showRace(c) ? `<table>${s.rows.map(x => `<tr><td>${H.placeLabel(x.rank)}</td><td>${x.emoji} ${x.name}${x.id === c.house ? ' (you)' : ''}</td><td class="n">${x.avgR} pts/pupil</td></tr>`).join('')}</table>` : ''}${foot(`This week you've added <b>${s.me.pts}</b> point${s.me.pts === 1 ? '' : 's'} to ${h.name}. ${H.showRace(c) ? H.encouragement(s).replace(/<[^>]+>/g, '') : ''} Tip: ${H.waysToHelp(c, st.L, st.hwStatus)[0].text}. Click to see your house.`)}`;
}
export const housePoints = c => { const h = st.HOUSES.find(x => x.id === c.house); return `<b>${c.housePoints} house points</b> for ${h.name}<br>+1 per correct answer, +5 for on-time homework, +10 for mastering a topic, +15 for a mock.${foot('Every pupil in the house adds to the monthly House Cup.')}`; };
export function pupil(c) {
  const pr = st.profile(c); const E = L.expectedLevel(c); const age = st.ageOf(c.dob);
  return `<b>${esc(c.name)}</b>, Year ${c.year}${age ? `, age ${age}` : ''}<br>Preparing for: ${esc(pr.name)}<br>House: ${st.HOUSES.find(x => x.id === c.house).name}${foot(`Questions are set at the <b>${L.levelName(E)}</b> and above. Topics the check-up found below that start one level lower until they catch up.`)}`;
}
export function yearGroup(c) {
  const E = L.expectedLevel(c); const below = L.belowList(c); const age = st.ageOf(c.dob); const g = L.goalInfo(c);
  return `<b>Year ${c.year}${age ? ` · age ${age}` : ''}</b><br>🎯 Goal: ${L.scaleFor(c).exam} ready by ${new Date(g.date).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}${g.label === 'end of Year 5' ? ' (end of Year 5)' : ''}.<br>Questions are set at the <b>${L.levelName(E)}</b> and harder. They only start lower for topics the check-up found below that level.${below.length ? foot(`Catching up: ${below.slice(0, 5).map(id => TOPICS[id].title).join(', ')}${below.length > 5 ? '…' : ''}. These step up automatically once they're secure.`) : foot('Every topic is at or above the year standard.')}${c.dob ? '' : foot('Add a date of birth in Settings and the year group moves up automatically each September.')}`;
}

/* ---------- topic-level ---------- */
export function mastery(c, id) {
  const m = c.model?.topics?.[id]; const x = st.topicStats(c, id);
  if (!m?.n) return `<b>Mastery</b><br>Not started yet. Mastery appears after the first answers.`;
  return `<b>Mastery: ${x.mastery}%</b><br>Studywise's estimate of how likely it is that ${esc(c.name)} has learned ${esc(TOPICS[id].title)}, from ${m.n} answer${m.n > 1 ? 's' : ''}.${foot(`Each answer updates it (Bayesian Knowledge Tracing). Correct answers at harder levels raise it most. Hints, guesses and very slow answers count for less. One slip only lowers it a little. Stages: under 40% gap, 40–69% improving, 70%+ confident, mastered after a no-hints mastery check.${L.belowExpected(c, id) ? ' While working below the year standard it is capped at 69%.' : ''}`)}`;
}
export function accuracy(c, id) {
  const p = c.progress?.[id]; const x = st.topicStats(c, id); if (!p?.n) return '<b>Accuracy</b><br>No answers yet.';
  const r = p.a.slice(-15); const k = r.filter(a => a.c).length;
  return `<b>Recent accuracy: ${x.acc}%</b><br>From the last ${r.length} answers: ${k} correct. Newer answers count up to twice as much as older ones, so it shows current form.${foot(`All-time: ${p.k} of ${p.n} correct (${x.lifetimeAcc}%).`)}`;
}
export function speed(c, id) {
  const x = st.topicStats(c, id); if (!x.answered) return '<b>Speed</b><br>No answers yet.';
  return `<b>Average time: ${x.avgTime}s</b> per question<br>Average of the last ${Math.min(15, x.answered)} answers, compared with the exam pace target of ${x.target}s.${foot(`<b>${x.speed}</b>: Fast is under 80% of the target, On pace is up to 115%, and slower than that is Needs speed.`)}`;
}
export function confidence(c, id) {
  const k = L.confidence(c, id); if (!k.parts) return '<b>Confidence</b><br>Appears after a few answers.';
  const p = k.parts;
  return `<b>Confidence: ${k.label} (${k.score}/100)</b><br>How securely ${esc(c.name)} knows this topic, not just whether answers are right.
  <table><tr><td>Accuracy at year level</td><td class="n">${p.acc}%</td><td class="n">× 45%</td></tr><tr><td>Speed vs target</td><td class="n">${p.speed}%</td><td class="n">× 20%</td></tr><tr><td>Without hints</td><td class="n">${p.indep}%</td><td class="n">× 20%</td></tr><tr><td>Own rating${p.rated < 3 ? ' (uses accuracy)' : ''}</td><td class="n">${p.self}%</td><td class="n">× 15%</td></tr></table>${foot(`From the last ${p.n} answers. High 80+, Good 60–79, Building 40–59, Low under 40.`)}`;
}
export function percentile(c, id) {
  const co = st.cohort(c, id); const x = st.topicStats(c, id); if (co.pct == null) return '<b>Percentile</b><br>Appears after a few answers in this topic.';
  return `<b>${co.pct}th percentile: ${co.band}</b><br>${esc(c.name)}'s recent accuracy (${x.acc}%) is better than about ${co.pct}% of Year ${c.year} pupils preparing for the same exam.${foot(`Cohort average ${co.mean}% (spread ±${co.sd}), ${co.size.toLocaleString()} pupils, ${co.live ? 'live data from real Studywise pupils' : 'estimated until 20+ pupils in this cohort have done this topic'}.`)}`;
}
export function stage(c, id) {
  const sg = L.stage(c, id); const pl = L.placement(c, id); const E = L.expectedLevel(c);
  return `<b>${sg.label}</b><br>Topics move: knowledge gap (under 40% mastery) → improving (40–69%) → confident (70%+) → mastered (passed a 5-question mastery check, 4/5 with no hints, at the ${L.levelName(E)}).${pl ? foot(`Check-up placement: ${pl.status === 'above' ? 'above' : pl.status === 'at' ? 'at' : 'below'} the year standard. Practising at ${L.levelName(L.minLevel(c, id))}.`) : ''}`;
}
export function skill(c, id, s) { return `<b>${esc(s.name)}</b><br>${s.p == null ? 'Not tried yet.' : `Mastery of this skill: ${Math.round(s.p * 100)}% from ${s.n} question${s.n > 1 ? 's' : ''}${s.acc != null ? ` (${s.acc}% correct)` : ''}.`}${foot('Tracked separately so a gap in one skill (e.g. rounding decimals) shows up even when the topic overall looks fine.')}`; }

/* ---------- subject & parent-level ---------- */
export function subjectMastery(c, s) {
  const ts = SYLLABUS[s].filter(t => !t.writing); const n = {}; ts.forEach(t => { const k = L.stage(c, t.id).key; n[k] = (n[k] || 0) + 1; });
  return `<b>${subjName(s)}: ${Math.round(L.subjectMastery(c, s) * 100)}% mastery</b><br>Average mastery of its ${ts.length} topics.<br>${['mastered', 'confident', 'improving', 'gap', 'new'].filter(k => n[k]).map(k => `${n[k]} ${L.STAGES[k].label.toLowerCase()}`).join(' · ')}`;
}
export function subjectTicks(c, s) { const sm = st.subjectSummary(c, s); return `<b>${sm.complete} of ${sm.total} topics mastered</b> in ${subjName(s)}<br>A tick means the topic's mastery check was passed (4 out of 5, no hints, at the year standard).`; }
export function weekQuestions(c) { const w = st.activity(c, 7); const n = w.reduce((a, d) => a + d.n, 0), ok = w.reduce((a, d) => a + d.ok, 0); return `<b>${n} questions this week</b><br>Answered in the last 7 days: ${ok} correct (${n ? Math.round(ok / n * 100) : 0}%). Active on ${w.filter(d => d.n).length} of 7 days.`; }
export function studyTime(c) { const w = st.activity(c, 7); return `<b>${w.reduce((a, d) => a + d.mins, 0)} minutes</b> of study this week<br>Time spent answering questions over the last 7 days (lesson videos aren't counted).${foot(`Daily goal: ${c.dailyMins || 30} minutes.`)}`; }
export function overallPercentile(c) { const co = st.cohortOverall(c); if (!co) return '<b>Percentile</b><br>Appears after some practice.'; return `<b>${co.pct}th percentile</b><br>The average of ${esc(c.name)}'s percentiles across every practised topic, compared with Year ${c.year} pupils preparing for ${esc(co.label)}.${foot(`${co.live ? 'Live data' : 'Estimated until the cohort is large enough'} · about ${co.size.toLocaleString()} pupils. Estimated score: ${st.stdScore(co.pct)}.`)}`; }
export function homeworkOpen(c) { const open = c.homework.filter(h => h.status !== 'done'); const late = open.filter(h => st.hwStatus(h) === 'Overdue').length; return `<b>${open.length} homework${open.length === 1 ? '' : 's'} open</b>${late ? `, <b>${late} overdue</b>` : ''}<br>Studywise keeps 2 homeworks set from the weakest topics. Parents can add more, each with a deadline (7pm) and a time limit.`; }
export function pace(c) { const p = L.pace(c); return `<b>${esc(p.label)}</b><br>Average mastery gained per 10 questions across practised topics${p.velocity != null ? `: <b>${Math.round(p.velocity * 100)} points</b>` : ''}. 12+ is quick, 5–11 steady, under 5 needs more practice per topic.${foot(esc(p.advice))}`; }
export function independence(c) { const i = L.independence(c); return i ? `<b>Hints on ${i.hintRate}% of questions</b><br>Over the last ${i.answers} practice answers. Earlier half: ${i.earlier}%, recent half: ${i.recent}%.${foot('Fewer hints over time means more independent learning. Answers with hints count less towards mastery.')}` : '<b>Independence</b><br>Appears after some practice.'; }
export function calibration(c) { const k = L.calibration(c); return k ? `<b>Confidence calibration</b><br>From ${k.rated} self-rated answers: "very sure" was wrong ${k.overconfident}% of the time; "not sure" was right ${k.underconfident}% of the time.${foot('Low numbers on both mean they know what they know. Self-ratings are collected in check-ups and mastery checks.')}` : '<b>Confidence calibration</b><br>Appears after check-ups and mastery checks.'; }
export const planStat = (kind, plan) => ({
  topics: `<b>${plan.stats.topicsToMaster} topics to master</b><br>Exam topics not yet mastered. Each gets sessions until it's ready for its mastery check (more for knowledge gaps, +2 for topics catching up to the year standard).`,
  mastered: `<b>${plan.stats.alreadyMastered} already mastered</b><br>These get short spaced reviews so they aren't forgotten.`,
  sessions: `<b>${plan.stats.sessionsPerWeek} sessions a week</b><br>${plan.settings.daysPerWeek} days × ${Math.max(1, Math.floor(plan.settings.minsPerDay / 15))} fifteen-minute session${Math.floor(plan.settings.minsPerDay / 15) > 1 ? 's' : ''} a day (from ${plan.settings.minsPerDay} minutes).`,
  mocks: `<b>Mocks planned</b><br>Every 3rd week while building, then weekly in the exam-technique phase, in the ${'exam'}'s format.`
})[kind];
export function sessionStat(kind, res) {
  const n = res.answers.length; return ({
    acc: `<b>Accuracy</b><br>${res.correct} correct out of ${res.total} questions.`,
    avg: `<b>Average time per question</b><br>Total answering time ÷ ${n} answers. Each question has a target time, which is the pace needed in the exam.`,
    time: '<b>Time taken</b><br>From the first question to the end of the session, including reading explanations.',
    hints: `<b>Hints used: ${res.hints || 0}</b><br>Hints help you learn, but answers with hints count a little less towards mastery. Try the next one on your own!`
  })[kind];
}
