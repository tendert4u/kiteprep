// A small question player for the public pages (free readiness check and free practice). It shows a question the way
// pupils see it in the app (passage, picture, choices or typed answer) and, in practice mode, the worked solution.
// Nothing is saved: these pages work without an account.
import { esc } from './util.js';
import { TOPICS } from './data/syllabus.js';
import { isCorrect, methodHTML, Q_PICTURE } from './session.js';
import { NVR_DEFS } from './gen/nvr.js';
import { renderDiagram } from './diagrams.js';

const LETTERS = 'ABCDE';
const picture = q => q.visual ? `<div class="visual">${q.visual}</div>` : q.diagram && Q_PICTURE.has(q.diagram.type) ? `<div class="visual qdgm">${renderDiagram(q.diagram, 0)}</div>` : '';

/**
 * Show one question in `host`. Resolves with { correct, given, secs } once the child moves on.
 * feedback: true marks the answer at once and shows the worked solution (practice); false moves straight on (test).
 */
export function askQuestion(host, q, { number = 1, total = 1, feedback = true, label = '' } = {}) {
  return new Promise(resolve => {
    const t = TOPICS[q.topic]; const start = Date.now(); let done = false;
    host.innerHTML = `${NVR_DEFS}<div class="qz s-${t.subject}">
      <div class="qz-top"><span class="qz-n">Question ${number} of ${total}</span><span class="qz-t">${esc(label || t.title)}</span></div>
      <div class="qz-bar" aria-hidden="true"><i style="width:${(number - 1) / total * 100}%"></i></div>
      <div class="qwrap ${q.passage ? 'has-passage' : ''}">${q.passage ? `<article class="passage"><h3>${esc(q.passage.title)}</h3>${q.passage.text}</article>` : ''}
      <div class="qcard"><div class="prompt">${q.prompt}</div>${picture(q)}
      ${q.choices ? `<div class="choices ${q.pics ? 'pics' : ''}">${q.choices.map((c, i) => `<button class="choice" data-i="${i}"><kbd>${LETTERS[i]}</kbd><span>${q.pics ? c : esc(c)}</span></button>`).join('')}</div>`
        : `<form class="inrow" data-form><label class="sr" for="qz-ans">Your answer</label><input id="qz-ans" autocomplete="off" inputmode="${/^[\d./ -]+$/.test(q.answer) ? 'decimal' : 'text'}" placeholder="Type your answer${q.unit === '£' ? ' (£)' : ''}" required><button class="btn primary">${feedback ? 'Check' : 'Next'}</button></form>`}
      <div data-fb aria-live="polite"></div></div></div></div>`;
    const finish = (given, btn) => {
      if (done) return; done = true; const correct = isCorrect(q, given); const secs = Math.round((Date.now() - start) / 100) / 10;
      if (!feedback) return resolve({ correct, given, secs });
      host.querySelectorAll('.choice').forEach(b => { b.disabled = true; const c = q.choices[+b.dataset.i]; if (c === q.answer) b.classList.add('right'); else if (b === btn) b.classList.add('wrong'); });
      const inp = host.querySelector('#qz-ans'); if (inp) { inp.disabled = true; host.querySelector('[data-form] button').disabled = true; }
      const ans = q.pics ? '' : `The answer is <b>${esc(q.answerLabel || q.answer)}</b>.`;
      host.querySelector('[data-fb]').innerHTML = `<div class="qz-fb ${correct ? 'ok' : 'no'}"><p class="qz-verdict">${correct ? '✓ Correct.' : `✗ Not quite. ${ans}`}</p>
        ${!correct && q.mis?.[given] ? `<p class="misbox">💡 <b>A common mix-up:</b> ${esc(q.mis[given])}</p>` : ''}
        <details class="qz-sol"${correct ? '' : ' open'}><summary>Worked solution</summary>${methodHTML(q)}</details>
        <button class="btn primary" data-next>${number === total ? 'See results' : 'Next question'} →</button></div>`;
      const nx = host.querySelector('[data-next]'); nx.focus({ preventScroll: true }); nx.onclick = () => resolve({ correct, given, secs });
    };
    host.querySelectorAll('.choice').forEach(b => b.onclick = () => finish(q.choices[+b.dataset.i], b));
    const f = host.querySelector('[data-form]'); if (f) { f.onsubmit = e => { e.preventDefault(); const v = f.querySelector('input').value.trim(); if (v) finish(v); }; f.querySelector('input').focus({ preventScroll: true }); }
  });
}

/** Review list for the end of a test: each question, the child's answer, the correct one and the worked solution. */
export function reviewHTML(items) {
  return `<ol class="qz-review">${items.map(({ q, given, correct }) => `<li class="${correct ? 'ok' : 'no'}"><div class="qz-rh"><span class="chip ${correct ? 'c-good' : 'c-bad'}">${correct ? '✓ Correct' : '✗ Incorrect'}</span><small class="muted">${esc(TOPICS[q.topic].title)}</small></div>
    ${q.passage ? `<p class="muted sm">From "${esc(q.passage.title)}"</p>` : ''}<div class="prompt sm-prompt">${q.prompt}</div>${picture(q)}
    ${q.pics ? `<div class="qz-pics">${given ? `<span>Your answer</span><span class="inline-fig">${given}</span>` : ''}<span>Correct</span><span class="inline-fig">${q.answer}</span></div>` : `<p>Your answer: <b>${esc(given || '(none)')}</b>${correct ? '' : ` · Correct answer: <b>${esc(q.answerLabel || q.answer)}</b>`}</p>`}
    <details class="qz-sol"><summary>Worked solution</summary>${methodHTML(q)}</details></li>`).join('')}</ol>`;
}
