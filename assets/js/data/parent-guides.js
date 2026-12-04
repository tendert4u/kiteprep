// Written guides for parents in the members' area (parent-guides.js renders them at #/parent/guides/<slug>).
// Facts were checked against the official sources listed at the end of each guide on CHECKED. Dates and thresholds
// change every year: re-check the sources each autumn (after 11+ results) and each July (after the SATs tables).
// The "Reading your child's KitePrep report" guide describes the app itself: keep it in step with parent.js,
// learner.js, trial.js and report.js when those change.

export const CHECKED = '4 December 2026';

const t = (head, rows) => `<div class="scrollx"><table class="g-table"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const ul = items => `<ul class="g-list">${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
const note = x => `<p class="g-note">${x}</p>`;

export const PARENT_GUIDES = [
  {
    slug: 'how-the-11-plus-works', icon: '🏫', title: 'How the 11+ works',
    lede: 'What the 11+ is, who sets it, how it’s scored, and how a test result turns into a school place. This guide covers England, with Kent and Buckinghamshire as worked examples, because their councils publish full details.',
    sections: [
      ['What the 11+ is', `<p>The 11+ is the entrance test for <b>grammar schools</b>: state schools, with no fees, that “select their pupils based on academic ability” using a test (GOV.UK). Children sit it at the start of <b>Year 6</b>, for a place in Year 7 the following September.</p>
        <p>Grammar schools are concentrated in a few parts of England. The House of Commons Library’s most recent count found <b>163 grammar schools</b> teaching about <b>188,000 pupils</b> (5.3% of pupils at state-funded secondary schools) in January 2022. Only <b>35 local authorities</b> have any, and around 60% of them are in just 11 local authorities, such as Kent, Buckinghamshire, Lincolnshire and Trafford. Under the School Standards and Framework Act 1998, no new grammar schools can open, though existing ones can grow.</p>
        <p>Many <b>independent (fee-paying) schools</b> also set entrance tests at 11. Those are covered further down.</p>`],
      ['Who sets the test', `<p>There is no single national 11+. Each area, and sometimes each school, chooses its own test and test provider, so the subjects, question style and scoring all depend on which schools you’re aiming for. For example:</p>
        ${ul(['<b>Buckinghamshire</b> uses the Secondary Transfer Test, set and marked by GL Assessment.', '<b>Kent</b> runs the Kent Test. Kent County Council has appointed a new provider, Quest Assessments, for the test from 2027, and says its purpose, format, timing and role in admissions will stay the same.', 'Some schools and consortia set their own papers, and providers can change between years.'])}
        ${note('Always check the admissions page of each school you’re considering, for your child’s year of entry. It names the test and the date.')}`],
      ['What’s tested', `${t(['Subject', 'What it usually covers'], [
          ['English', 'Reading comprehension, vocabulary, spelling, punctuation and grammar.'],
          ['Maths', 'The Key Stage 2 curriculum, with an emphasis on problem solving.'],
          ['Verbal reasoning', 'Puzzles with words, letters and codes: analogies, hidden words, letter sequences.'],
          ['Non-verbal reasoning', 'Puzzles with shapes and patterns, including spatial reasoning (picturing and turning shapes in your head).']])}
        <p>Not every test includes all four, and most are <b>multiple choice</b>, marked by computer. Some, like Kent’s, add a writing task.</p>`],
      ['Example 1: the Kent Test', `${t(['', 'For September 2027 entry (the test sat in 2026)'], [
          ['Registration', 'Monday 1 June to Wednesday 1 July 2026 (closed)'],
          ['Test day', 'Thursday 10 September 2026, at the child’s primary school. Children from outside Kent sat it at a test centre on 12 or 13 September.'],
          ['Papers', 'An English and maths paper (1 hour) and a reasoning paper with verbal and non-verbal sections (about 1 hour). Both multiple choice, on a separate answer sheet.'],
          ['Writing task', '40 minutes, including 10 minutes’ planning. <b>Not marked</b>, but it may be used by a panel of local headteachers (the headteacher assessment stage).'],
          ['Scores', 'Three standardised scores (English, maths and reasoning), each from 69 to 141, plus a total out of 423.'],
          ['Qualifying', 'In 2026, children needed a <b>total of 345 or more, with no single score below 111</b>, to be assessed as suitable for grammar school. The threshold can change each year.'],
          ['Results', 'Emailed to families on Thursday 15 October 2026.']])}
        <p>Kent says it will announce the date of the September 2027 Kent Test in March 2027. If a child doesn’t reach the threshold, Kent’s process has included a referral by the primary school to a local headteacher assessment panel. Check Kent’s current guidance for how it works in your child’s year.</p>`],
      ['Example 2: Buckinghamshire', `${t(['', 'For September 2027 entry (the test sat in 2026)'], [
          ['Test', 'The Secondary Transfer Test, by GL Assessment: two papers, all multiple choice. One covers English and verbal reasoning; the other covers maths and non-verbal reasoning, including spatial reasoning.'],
          ['Dates', 'Practice test 8 September 2026; the test itself 10 September 2026. Results were emailed after 4pm on 9 October 2026.'],
          ['Total score', 'Each part is standardised for age, then combined: <b>50% verbal skills, 25% maths, 25% non-verbal</b>.'],
          ['Qualifying', 'A total of <b>121 or more</b> qualifies a child for any Buckinghamshire grammar school. The council expects about 37% of children to reach it.'],
          ['Higher scores', 'A score above 121 <b>doesn’t give priority</b> for a place.'],
          ['Below 121', 'Families can ask for a selection review. The council says most successful reviews have been for scores between 110 and 120.']])}`],
      ['How 11+ scores work', `<p>Most 11+ tests don’t report a raw mark (the number of questions right). They report a <b>standardised score</b>, which does two things:</p>
        ${ul(['<b>Adjusts for age.</b> A child born in August can be almost a year younger than one born in September. GL Assessment’s Buckinghamshire scores, for example, adjust for the child’s age in years and months on the test day, so that no child is “unfairly advantaged or disadvantaged because of their age”.', '<b>Compares with everyone who sat it.</b> Kent’s scores compare each child’s performance with the average of other children taking that test. On these scales, 100 is around the average.'])}
        <p>Because each test has its own scale and pass mark (Kent 345 in total, Buckinghamshire 121), <b>a score from one area can’t be compared with another</b>, and none of them is a percentage.</p>`],
      ['Qualifying isn’t the same as a place', `<p>Reaching the pass mark makes your child <b>eligible</b> for a grammar school. It doesn’t guarantee a place. You still have to apply, and popular schools use their own <b>oversubscription criteria</b>. These vary: some rank qualifying children by score, others by distance or catchment. Read each school’s admissions policy for your child’s year.</p>
        ${t(['Step', 'When'], [
          ['Register for the test (if your area requires it)', 'Usually the summer term of Year 5'],
          ['Sit the test', 'Usually September of Year 6'],
          ['Results', 'Usually October of Year 6, before the application deadline'],
          ['Apply for secondary schools, grammar schools included', 'Through your local council, even for schools in another area. Applications usually open on 1 September and must be in by <b>31 October</b> of Year 6.'],
          ['Offers', '<b>1 March</b> (the next working day if it falls on a weekend or bank holiday)']])}`],
      ['Independent schools', `<p>Many independent schools use the <b>ISEB Common Pre-Tests</b>, usually taken in Year 6 or 7. There are four online, adaptive, multiple-choice tests: English, maths, verbal reasoning and non-verbal reasoning. “Adaptive” means each answer decides how hard the next question is, and children can’t go back to change answers. The maths is based on the national curriculum up to the end of Year 5. A child sits them once, between the autumn and spring terms, and the results go to every school they’ve applied to. ISEB gives the timings as 40 minutes for English, 40 for maths and 30 for non-verbal reasoning.</p>
        <p>Many schools add their own written papers, an interview or a group activity, and scholarships usually involve harder papers.</p>`],
      ['What this means for preparation', `${ul(['Find out <b>which test</b> your target schools use, and its format, early in Year 5.', 'Put the <b>registration deadline</b> in your diary. Missing it can mean your child can’t sit the main test.', 'Build the foundations first (reading, arithmetic and vocabulary), then practise the question types in your test’s format, then timed practice.', 'In KitePrep, set your child’s exam and schools in their settings. The plan, mocks and key dates then follow that format.'])}
        ${note('KitePrep’s predicted scores are estimates shown as a range. They aren’t official, and no one can guarantee a pass: each area sets its own pass mark and each school its own criteria.')}`],
    ],
    sources: [
      ['GOV.UK: Types of school (grammar schools)', 'https://www.gov.uk/types-of-school/grammar-schools'],
      ['House of Commons Library: Grammar school statistics (SN01398)', 'https://commonslibrary.parliament.uk/research-briefings/sn01398/'],
      ['Kent County Council: Kent Test', 'https://www.kent.gov.uk/education-and-children/schools/school-places/kent-test'],
      ['Kent County Council: Kent Test results', 'https://www.kent.gov.uk/education-and-children/schools/school-places/kent-test/kent-test-results'],
      ['Kent County Council: Prepare for the Kent Test', 'https://www.kent.gov.uk/education-and-children/schools/school-places/kent-test/prepare-for-the-kent-test'],
      ['Buckinghamshire Council: Guide to grammar schools and the Secondary Transfer Test', 'https://www.buckinghamshire.gov.uk/schools-libraries-and-parks/school-admissions-and-appeals/guides-and-policies/guide-to-grammar-schools-and-the-secondary-school-transfer-test-11-plus/'],
      ['Buckinghamshire Council: Marking the Secondary Transfer Test', 'https://www.buckinghamshire.gov.uk/schools-and-learning/schools-index/school-admissions/school-admissions-guides-policies-and-statistics/guide-to-grammar-schools-and-the-secondary-school-transfer-test-11-plus/marking-the-secondary-transfer-test/'],
      ['GOV.UK: School admissions, how to apply', 'https://www.gov.uk/schools-admissions/how-to-apply'],
      ['ISEB: Common Pre-Tests', 'https://www.iseb.co.uk/assessments/common-pre-tests/'],
    ],
  },

  {
    slug: 'ks2-sats-scaled-scores', icon: '📏', title: 'KS2 SATs scaled scores explained',
    lede: 'What your child’s Year 6 SATs results mean: how marks become a scaled score from 80 to 120, why 100 matters, how many marks were needed in 2026, and how to read the result without over-reading it.',
    sections: [
      ['The tests', `<p>Every Year 6 pupil in England sits the Key Stage 2 national curriculum tests in May. In <b>2027</b> they run from <b>Monday 10 to Thursday 13 May</b>.</p>
        ${t(['Day (2027)', 'Paper', 'Time', 'Marks'], [
          ['Monday 10 May', 'Grammar, punctuation and spelling (GPS) Paper 1: questions', '45 minutes', '50'],
          ['Monday 10 May', 'GPS Paper 2: spelling', 'About 15 minutes (not strictly timed)', '20'],
          ['Tuesday 11 May', 'English reading', '1 hour', '50'],
          ['Wednesday 12 May', 'Maths Paper 1: arithmetic', '30 minutes', '40'],
          ['Wednesday 12 May', 'Maths Paper 2: reasoning', '40 minutes', '35'],
          ['Thursday 13 May', 'Maths Paper 3: reasoning', '40 minutes', '35']])}
        <p>So the three subjects are marked out of <b>70 (GPS), 50 (reading) and 110 (maths)</b>. Times and marks are from the Standards and Testing Agency’s 2026 guidance, which it updates each March. There are no tests for <b>writing</b> or <b>science</b>: these are teacher assessments (see below).</p>`],
      ['From marks to a scaled score', `<p>Each test’s raw mark is converted into a <b>scaled score between 80 and 120</b>:</p>
        ${ul(['<b>100 or more</b>: your child has met the expected standard in that test.', '<b>99 or less</b>: they haven’t met the expected standard yet.', '<b>No scaled score</b>: a child who scores fewer than 3 marks isn’t awarded one. The result shows that the expected standard wasn’t achieved.'])}
        <p><b>Why convert at all?</b> The papers are new each year and can be slightly easier or harder. Scaled scores mean 100 represents the same standard every year. If a test is easier, more raw marks are needed for 100, and if it’s harder, fewer. That’s why the conversion tables are only published <b>after</b> the tests, in July (the 2026 tables came out on 16 July 2026).</p>`],
      ['How many marks were needed', `${t(['Subject', 'Marks available', '100 (expected standard) in 2024', '2025', '2026', '110 in 2026', '120 in 2026'], [
          ['Reading', '50', '27', '28', '<b>25</b>', '39', '47'],
          ['Grammar, punctuation and spelling', '70', '35', '35', '<b>34</b>', '55', '66'],
          ['Maths', '110', '54', '58', '<b>56</b>', '94', '109']])}
        <p>The marks needed for 100 move by a few each year, which is exactly what the scaling is for. A child needs roughly half the marks to reach the expected standard. The top end is squeezed: in 2026, 47 to 50 marks in reading all gave 120.</p>
        ${note('A scaled score is <b>not a percentage</b>. 100 doesn’t mean 100% (or 100 marks), and 110 in reading took 39 marks out of 50 in 2026.')}`],
      ['What 110 means', `<p>Children who score <b>110 or more</b> are working well above the expected standard. The Department for Education uses 110 in its school statistics: pupils reach the “higher standard” in reading, writing and maths combined if they score <b>110 or more in reading and maths</b> and are assessed as <b>working at greater depth</b> in writing. You may hear schools call 110+ a “high score”.</p>`],
      ['Writing and science', `<p>Writing is judged by your child’s teacher across the year, using the national framework, and may be checked (moderated) by the local authority. The judgement is one of:</p>
        ${ul(['Working towards the expected standard', 'Working at the expected standard', 'Working at greater depth within the expected standard'])}
        <p>Children working below these standards are assessed in other ways (the “pre-key stage 2 standards” or the “engagement model”). Science is also reported as a teacher assessment.</p>`],
      ['How children did nationally', `<p>Provisional 2026 results for England (Department for Education):</p>
        ${t(['Measure', '2026', 'Compared with 2025'], [
          ['Expected standard in reading, writing and maths combined', '63%', 'up from 62% (65% in 2019)'],
          ['Reading: expected standard', '75%', 'unchanged'],
          ['Writing: expected standard (teacher assessment)', '73%', 'up from 72%'],
          ['Maths: expected standard', '75%', 'up from 74%'],
          ['Average scaled score: reading', '106', 'unchanged'],
          ['Average scaled score: maths', '105', 'unchanged'],
          ['Average scaled score: grammar, punctuation and spelling', '105', 'unchanged since 2022']])}
        <p>So <b>100 is not the average</b>. It’s the expected standard, and the typical child scores a little above it. About 1 in 4 children don’t reach 100 in each of reading and maths. These figures are provisional and can be revised.</p>`],
      ['When you’ll get the results', `${ul(['Schools can see the 2027 results online from <b>Tuesday 6 July 2027</b>.', 'Your school decides how to share them, but you should receive the results and the teacher assessments <b>by the end of the summer term</b>.', 'Schools can ask for a paper’s marking to be reviewed. In the rare cases where results change, the revisions come at the end of the summer holidays.'])}`],
      ['Reading the result sensibly', `${ul(['<b>There’s no pass or fail</b> for children. A score below 100 means “not yet at the expected standard” in that test on that day.', '<b>Look at each subject separately.</b> A child can be at 108 in reading and 97 in maths. That tells you where to focus, not how clever they are.', '<b>One test, one morning.</b> Nerves, a misread question or a bad night’s sleep can move a score by a few points. Your child’s teacher assessments and day-to-day work give the fuller picture.', '<b>Don’t compare with 11+ scores.</b> SATs scaled scores (80 to 120) and 11+ standardised scores (for example 69 to 141 in Kent) are different scales measuring different things.', 'Secondary schools receive the results and may use them alongside their own assessments when your child starts Year 7.'])}`],
      ['Year 4: the times tables check', `<p>In June of Year 4, every child takes the multiplication tables check on screen: <b>25 questions</b> with <b>6 seconds</b> for each, after 3 practice questions, and it takes no more than about 5 minutes. <b>There is no pass mark.</b> Your child’s teacher will share the score with you. In 2027 schools hold it in the two weeks from Monday 7 June.</p>`],
      ['How KitePrep estimates SATs scores', `<p>KitePrep’s KS2 check and SATs plans show an <b>estimated range</b> on the 80 to 120 scale, worked out from your child’s answers using the average of the official 2024, 2025 and 2026 conversion tables. It is only a guide: it comes from shorter checks, not the real papers, and the real conversion for your child’s year is published after they sit the tests. For Years 3 to 5, it shows how they’re doing against the standard expected by the end of their own year, because there are no official tests in those years.</p>`],
    ],
    sources: [
      ['GOV.UK: Understanding scaled scores at key stage 2 (updated 6 July 2026)', 'https://www.gov.uk/guidance/understanding-scaled-scores-at-key-stage-2'],
      ['GOV.UK: 2026 key stage 2 scaled score conversion tables (16 July 2026)', 'https://www.gov.uk/government/publications/key-stage-2-tests-2026-scaled-scores/2026-key-stage-2-scaled-score-conversion-tables'],
      ['GOV.UK: 2025 key stage 2 scaled score conversion tables', 'https://www.gov.uk/government/publications/key-stage-2-tests-2025-scaled-scores/2025-key-stage-2-scaled-score-conversion-tables'],
      ['GOV.UK: 2024 key stage 2 scaled score conversion tables', 'https://www.gov.uk/government/publications/key-stage-2-tests-2024-scaled-scores/2024-key-stage-2-scaled-score-conversion-tables'],
      ['GOV.UK: 2027 key stage 2 tests, information for parents', 'https://www.gov.uk/government/publications/key-stage-2-national-curriculum-tests-and-results-information-for-parents/2027-key-stage-2-national-curriculum-tests-information-for-parents'],
      ['GOV.UK: Key stage 1 and key stage 2 test dates', 'https://www.gov.uk/guidance/key-stage-1-and-key-stage-2-test-dates'],
      ['GOV.UK: Key stage 2 test administration guidance (paper timings)', 'https://www.gov.uk/government/publications/key-stage-2-tests-test-administration-guidance-tag'],
      ['GOV.UK: Assessment results at the end of key stage 2, information for parents', 'https://www.gov.uk/government/publications/key-stage-2-national-curriculum-tests-and-results-information-for-parents/assessment-results-at-the-end-of-key-stage-2-information-for-parents'],
      ['Explore education statistics: Key stage 2 attainment 2025/26 (provisional)', 'https://explore-education-statistics.service.gov.uk/find-statistics/key-stage-2-attainment/2025-26-provisional'],
      ['GOV.UK: Multiplication tables check, information for parents', 'https://www.gov.uk/government/publications/multiplication-tables-check-information-for-parents'],
    ],
  },

  {
    slug: 'reading-your-kiteprep-report', icon: '📊', title: 'Reading your child’s KitePrep report',
    lede: 'A tour of everything on your child’s pages in the members’ area: what each number means, how it’s worked out, and what to do with it. Tip: most numbers on the dashboard can be clicked (or tapped twice on a phone) to see exactly how they were calculated.',
    sections: [
      ['Where to find it', `<p>In the parent area, choose your child (<b>View report</b> on the Family page). The tabs along the top are the pages parents use most: <b>Insights</b>, <b>Study plan</b>, <b>Homework</b>, <b>Mocks</b>, <b>KS2 check</b>, <b>Monthly reports</b> and <b>Readiness report</b>. Everything else is under <b>More</b>: Syllabus & topics, Compare, Rewards, Certificates, Reading, Key dates, Whiteboards and Settings.</p>`],
      ['Exam readiness (the ring)', `<p>The percentage in the ring is <b>how much of the syllabus for your child’s exam they have learned</b>. Each subject’s figure is the average mastery of its topics, and the subjects are then weighted by how much each one counts in that exam. Topics not started count as 5%. Mastery goes up with correct answers (more for harder questions); answers that needed hints, or were very slow, count for less.</p>
        <p>Click the ring to see the subject-by-subject sum.</p>`],
      ['Estimated score (always a range)', `<p>Next to the ring is an <b>estimated score shown as a range</b>, for example 104–118. For the 11+ it’s on the standardised scale most 11+ tests use (69 to 141, with 100 around average). For a child preparing for the SATs it’s the 80 to 120 scaled score.</p>
        ${ul(['<b>Why a range?</b> Our estimates aren’t yet checked against real exam results, and early on there’s little evidence. The range narrows as your child does more.', '<b>Confidence</b> tells you how much evidence there is: <i>Low</i> (early days, wide range), <i>Medium</i> or <i>Good</i> (plenty of answers and mocks). A mock counts for as much as 20 ordinary answers.', '<b>Target</b> is 111 by default for the 11+ and 100 for the SATs. Change it in the Study plan to match your schools. Pass marks differ between areas.'])}
        ${note('The estimate is a guide, not a guarantee. Each area sets its own pass mark and each school its own admission rules.')}`],
      ['Trend, projection and “on track”', `<p>Once there are a few days of practice, a chart shows readiness over time.</p>
        ${ul(['<b>Trend</b> is the straight-line change in readiness, in points a week, over the last 6 weeks.', '<b>Projection</b> carries that trend forward to the exam date, allowing for progress usually slowing near the top. It only appears once you add an exam date (Study plan → Plan settings).', '<b>On track / Needs a push</b> compares the projected score with the target. If it says “needs a push”, it tells you roughly how many points a week readiness needs to rise.'])}`],
      ['Topic stages and mastery', `<p>Every topic is at one of five stages:</p>
        ${t(['Stage', 'What it means'], [
          ['Not started', 'No questions answered yet.'],
          ['Knowledge gap', 'Mastery below 40%: this needs teaching, not just practice.'],
          ['Improving', 'Mastery 40% to 69%.'],
          ['Confident', 'Mastery 70% or more.'],
          ['Mastered', 'Passed a <b>mastery check</b>: 5 questions with no hints, at least 4 right. The check unlocks at 80% mastery after 8 or more answers.']])}
        <p>Mastered topics come back as short <b>spaced reviews</b> at growing gaps (about 3, 7, 15, then 33 days), so they aren’t forgotten. A slip brings the review sooner.</p>`],
      ['Year standard and catching up', `<p>Your child is taught and tested at their own year’s standard and above. The levels are <b>Foundation</b> (Years 2–3), <b>Year 4</b> and the <b>11+ standard</b> (Year 5 onwards). If the first check-up finds a topic below their year’s standard, that topic starts one level lower and goes first in the plan (“catching up”). It steps up automatically once your child gets at least 70% of the last 6 questions right at the higher level.</p>`],
      ['Strengths, gaps and misconceptions', `${ul(['<b>Strengths and weaknesses</b> list the five strongest and weakest topics so far, with their stage and mastery.', '<b>Knowledge gaps</b> are pinpointed to the individual skill. “Root cause” means an earlier topic needs fixing first, and KitePrep teaches that one before the topic that depends on it.', '<b>Misconceptions spotted</b> are patterns in wrong answers that show <i>why</i> a question was missed (for example, adding the denominators of fractions). Each gets a short fix lesson from Pip.', 'The <b>Set homework</b> button next to a weak topic or gap sets practice on it straight away.'])}`],
      ['Learning profile', `<p>This describes <b>how</b> your child works, from what they actually do (not a fixed “learning style”):</p>
        ${ul(['<b>Pace and speed</b>: how quickly they answer compared with the time the exam allows per question.', '<b>Routine</b>: active days in the last 2 weeks, questions per session, and the time of day they’re most accurate.', '<b>Independence</b>: how often they use hints, and whether that’s falling.', '<b>Confidence</b>: in check-ups and mastery checks, children say how sure they are. If they’re often wrong when “very sure”, encourage a quick check before moving on. If they’re often right when “not sure”, they know more than they think, so praise helps.'])}`],
      ['Coach summary and “what KitePrep will do next”', `<p>The <b>coach summary</b> puts the figures into words. When AI is switched on, it’s written by AI from your child’s data and labelled as such, so check it against the numbers on the page. <b>What KitePrep will do next</b> lists the next steps on your child’s learning path and why, for example a fix lesson for a misconception, then a mastery check.</p>`],
      ['Study plan', `<p>The plan works back from the goal: <b>11+ ready by the end of Year 5</b> (or by the exam date, if that comes first), or the expected standard in the SATs in May. You choose the days a week (3 to 7) and lesson time (30 to 45 minutes, plus 15 minutes of revision). It shows topics to master, sessions a week and mocks planned. If everything won’t fit at that pace, it says so and suggests adding a day or 15 minutes. The plan also rebuilds itself every few days from the latest results.</p>`],
      ['Homework and mocks', `${ul(['<b>Homework</b> is due by 7pm and shows as Due, Overdue, On time or Late. Each one opens to a question-by-question review.', '<b>Mocks</b> are timed, exam-format papers with no feedback until the end. The table shows the score, percentage, an <b>estimated standardised score</b> and the time taken. The percentile column stays empty until enough pupils have sat that mock to make it meaningful.', 'The target for exam technique is three mocks in a row at or above the target score.'])}`],
      ['Compare (percentiles)', `<p>Compare shows how your child’s accuracy and speed compare with KitePrep pupils in the same year preparing for the same exam. It’s anonymous: no child’s name or school is shown to other families. On the live service, a topic’s percentile only appears once <b>at least 20 real pupils</b> in that group have done it. Before then, figures are clearly marked as estimated. We never show made-up comparisons. In the demo, comparisons are modelled and labelled as demo data.</p>`],
      ['Monthly reports', `<p>On the 1st of each month you’ll get an email report for the month before (you can switch these off). It’s also kept in the Monthly reports tab. Each one shows:</p>
        ${ul(['Key figures: questions answered, accuracy, active days, topics mastered, the change in readiness, the estimated score range, learning time and homework.', '<b>What went well.</b>', '<b>Areas to work on</b>, each with “What helps”: a practical suggestion for home.', 'Progress by subject, and the <b>focus for next month</b>.'])}`],
      ['The readiness report (end of the free trial)', `<p>On day 3 of the trial, your child takes a 25-minute readiness test, and the report covers their ability against their year’s standard, how well their confidence matches their answers, consistency, attitude to learning, how they learn best, and a prediction. It places them on one of five readiness levels:</p>
        ${t(['Level', 'Meaning'], [
          ['5. Exam ready', 'Already working at or above the pass standard.'],
          ['4. On track', 'On course for the pass standard at the effort shown in the trial.'],
          ['3. Within reach', 'Gets there with regular, steady practice.'],
          ['2. Achievable with commitment', 'Can reach the pass standard, but only with committed, near-daily practice starting now.'],
          ['1. Foundations first', 'Not yet predicted to reach the pass standard in time. The plan starts with the building blocks and re-checks every month.']])}
        <p>It also shows the predicted score at four effort levels: <b>Light</b> (3 days a week, 30 minutes), <b>Steady</b> (5 days, 40 minutes), <b>Committed</b> (6 days, 45 minutes) and <b>Intensive</b> (every day for 45 minutes, plus a weekly timed mock). That helps you choose a routine that fits your family.</p>`],
      ['KS2 check and Kite Club Studio reports', `<p>The <b>KS2 check</b> tab lists your child’s KS2 SATs standard checks with a likely range on the 80 to 120 scale. Studio reports, such as the 11+ Foundation Assessment Check, show gaps, strengths and a two-week plan. Each check is a <b>snapshot from a short assessment</b>, so one check isn’t enough to judge your child’s level. The picture becomes clear as more checks build up over time.</p>`],
      ['Getting the most from the report', `${ul(['<b>Watch the trend, not one day.</b> Readiness moves up and down with new, harder topics. Look at the direction over a few weeks.', '<b>Use the monthly report as a conversation.</b> Start with “what went well”, then pick one area to work on together.', '<b>Celebrate effort and independence.</b> Fewer hints and steady routines are real progress, even before scores move.', '<b>Act on the “root cause”.</b> If a gap depends on an earlier topic, the earlier one is the quickest win.', 'If something looks wrong, for example an answer you think was marked unfairly, email KitePrep support. The address is on your Account page.'])}`],
    ],
    sources: [
      ['This guide describes how the KitePrep app works. For the exams themselves, see the other two guides and their official sources.', ''],
    ],
  },
];

export const guideBySlug = s => PARENT_GUIDES.find(g => g.slug === s);
