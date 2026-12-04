# KitePrep 11+ practice papers

Forty original practice papers: ten each for Mathematics, English, Verbal Reasoning and Non-Verbal Reasoning.
Every paper has a question booklet (`…-Paper-NN.pdf`) and a separate answer booklet (`…-Paper-NN-Answers.pdf`).

| Subject | Format | Time | Answer booklet |
|---|---|---|---|
| Mathematics | 34 written questions, about 85–91 marks, no calculator | 60 min | answers, worked solutions, marking notes |
| English | original passage with numbered lines, reading, grammar, a choice of two writing tasks | 75 min | model answers, acceptable points, writing mark bands, planning tips, example opening |
| Verbal Reasoning | 60 multiple-choice questions, 12 types, answer sheet | 45 min | quick key plus an explanation for each question |
| Non-Verbal Reasoning | 40 multiple-choice questions, 8 types, answer sheet | 40 min | quick key plus an explanation for each question |

All questions, passages and word banks were written for KitePrep; nothing is copied or adapted from any
published or past paper. The papers follow the general style of independent-school (maths and English) and
multiple-choice (reasoning) 11+ tests. They are not affiliated with any school, consortium or exam board, and
scores are a guide to strengths and gaps only, not a prediction of any exam result.

To rebuild: `node tools/papers/build.mjs` (all) or `node tools/papers/build.mjs maths 3` (one paper).
The sources are in `tools/papers/`. Numbers are generated from fixed seeds, so rebuilding gives the same papers.
