# bacforge — Autonomous Student Platform Build Checklist (`todo.md`)

> Goal: Build **https://acmodsffv.github.io/bacforge/** directly inside `docs/` for Moroccan **2BAC PC** students.
> Rule: Complete **ONLY the first unchecked `- [ ]` task** per iteration, keep files small and modular, run JS + Python verification, and mark ONLY that task `- [x]`.

## Phase 0 — Core Python Foundations (Already Completed)
- [x] Add `src/bacforge/config.py` defining default paths (`~/.bacforge/bacforge.db`, repo `data/` dir, env var `BACFORGE_DB`), and Moroccan 2BAC PC official subject coefficients dict (`SUBJECT_COEFFICIENTS`), with unit tests in `tests/test_config.py`.
- [x] Add `src/bacforge/models.py` with clean `@dataclass` models: `Topic`, `StudySession`, `Flashcard`, `ExamRecord`, `ExamMistake`, and `to_dict()` helpers, with unit tests in `tests/test_models.py`.

## Phase 1 — Student Home, Grade Simulator & Syllabus Data
- [x] Add `docs/data/syllabus_math.json` (10 core Moroccan 2BAC PC Math chapters with `id`, `title`, `semester`, `hours`, `key_topics`) and `docs/data/syllabus_pc.json` (12 Physics & Chemistry chapters), with schema validation in `tests/test_docs_syllabus.py`.
- [x] Add `docs/data/syllabus_other.json` (SVT, Philosophy, English, French chapters for 2BAC PC with official coefficients) and extend `tests/test_docs_syllabus.py` to validate all 7 subjects.
- [x] Build `docs/js/grade.js` implementing the official Moroccan 2BAC PC average simulator (`0.25 CC + 0.25 Régional + 0.50 National`, coefficients 7/7/5/2/2), Mention badge (`Passable` / `Assez Bien` / `Bien` / `Très Bien`), target-national solver (12..19), and `localStorage` saving; wire into `#panel-grade` in `docs/index.html` and add `tests/test_docs_grade.py`.
- [x] Enhance `#panel-home` via `docs/js/home.js`: live exam countdown (customizable target date saved in `localStorage`), quick jump cards to every tool, daily study streak KPI, mastery progress summary, and motivational tip; test in `tests/test_docs_home.py`.

## Phase 2 — Mathematics Interactive Lab (`docs/js/math.js`)
- [x] Create `docs/js/math_eval.js` implementing a safe expression parser (no `eval()`!) supporting `x`, `pi`, `e`, `+ - * / ^`, `sin`, `cos`, `tan`, `exp`, `ln`, `log10`, `sqrt`, `abs`, and wire `tests/test_docs_math_eval.py`.
- [ ] Create `docs/js/math_plot.js` generating crisp responsive **SVG** function plots with axes, gridlines, zero ticks, and multi-curve overlay support, tested in `tests/test_docs_math_plot.py`.
- [ ] Create `docs/js/math.js` for `#panel-math` with: (a) quadratic solver (`Δ`, real & complex roots, vertex + SVG plot) and (b) custom function study (`f(x)`, numerical derivative `f'(x₀)`, Simpson integral `∫_a^b f(x)dx`, interactive SVG curve!), wired in `docs/index.html` and tested in `tests/test_docs_math.py`.
- [ ] Extend `docs/js/math.js` with a **Complex Numbers Lab** (Cartesian → modulus, argument rad/deg, trig/exponential forms, `n`-th roots + Argand plane **SVG** diagram!) and **Arithmetic/Geometric Sequences** calculator (`u_n` and `S_n`), tested in `tests/test_docs_math_complex.py`.
- [ ] Extend `docs/js/math.js` with a **1st-Order ODE Lab** (`y' = a y + b`, initial condition `(x0, y0)`) showing exact analytical formula + **SVG** slope/solution curve, tested in `tests/test_docs_math_ode.py`.

## Phase 3 — Physics Interactive Lab (`docs/js/physics.js`)
- [ ] Create `docs/js/physics.js` for `#panel-physics` with **RC & RL Dipoles** calculators (`τ`, `5τ`, `I_max`, stored energy) and live **SVG** charge/discharge curves (`u_c(t)` and `i(t)`), wired in `docs/index.html` and tested in `tests/test_docs_physics.py`.
- [ ] Extend `docs/js/physics.js` with **RLC Series & Resonance** calculator (`ω₀`, `f₀`, `Q`, `Z`, `φ`, bandwidth) plus a live **SVG** resonance curve `I(f)`, tested in `tests/test_docs_physics_rlc.py`.
- [ ] Extend `docs/js/physics.js` with **Mechanical Waves** (`T`, `λ`, phase delay `τ = d/v`, state of vibration: phase/opposition) and **Nuclear Physics** (`λ`, `t₁/₂`, `N(t)`, `A(t)`, binding energy `Δm·931.494 MeV`, photon energy `E = hc/λ`) with decay **SVG** curve, tested in `tests/test_docs_physics_waves_nuc.py`.
- [ ] Extend `docs/js/physics.js` with **Projectile Motion** calculator (`v₀`, `α`, `y₀`, `g`) returning `vx`, `vy`, flight time, max height, range, trajectory equation `y(x)`, and live **SVG** trajectory diagram, tested in `tests/test_docs_physics_proj.py`.

## Phase 4 — Chemistry Interactive Lab (`docs/js/chem.js`)
- [ ] Create `docs/js/chem.js` for `#panel-chem` with atomic-mass table, chemical formula parser supporting nested parentheses (`H2SO4`, `Ca(OH)2`, `Fe2(SO4)3`), molar mass calculator, and solution prep (`m = C·M·V`) + dilution (`C₁V₁ = C₂V₂`), wired in `docs/index.html` and tested in `tests/test_docs_chem.py`.
- [ ] Extend `docs/js/chem.js` with an interactive **Advancement Table (`Tableau d'avancement`)** solver computing `x_max`, limiting reagent, and final moles table rendered cleanly in HTML, tested in `tests/test_docs_chem_table.py`.
- [ ] Extend `docs/js/chem.js` with **Acid-Base & pH** (`pH` strong acid/base, Henderson-Hasselbalch, equivalence point `CₐVₐ = C_b V_b`), **Faraday Electrolysis**, and **Nernst Potential** calculators, tested in `tests/test_docs_chem_ph.py`.

## Phase 5 — Formula Vault & SM-2 Spaced Repetition (`docs/js/cards.js`)
- [ ] Create `docs/data/formulas_math.json` with 20 high-yield Moroccan 2BAC PC Math flashcards (limits, derivatives, `ln`/`exp`, integrals/IPP, complexes, ODEs, sequences), validated in `tests/test_docs_formulas.py`.
- [ ] Create `docs/data/formulas_physics.json` with 20 high-yield 2BAC PC Physics flashcards (waves, nuclear, RC/RL/RLC, Newton, projectile, pendulum, energy), validated in `tests/test_docs_formulas.py`.
- [ ] Create `docs/data/formulas_chem.json` with 15 high-yield 2BAC PC Chemistry flashcards (kinetics, pH, pKa, titration, equilibrium `K`/`Q`, esterification, Nernst, Faraday), validated in `tests/test_docs_formulas.py`.
- [ ] Build `docs/js/cards.js` implementing real **SuperMemo SM-2** spaced repetition saved in `localStorage`, subject filter, search bar, flip animation, due-today counter, custom card creator, and **Anki CSV export**, wired into `#panel-cards` and tested in `tests/test_docs_cards.py`.

## Phase 6 — Interactive Quick Quiz Bank (`docs/js/quiz.js`)
- [ ] Create `docs/data/quiz_2bac_pc.json` with 24 sharp MCQ questions (8 Math, 8 Physics, 8 Chemistry) including `correct_index` and step-by-step Moroccan-exam-style `explanation`, validated in `tests/test_docs_quiz.py`.
- [ ] Build `docs/js/quiz.js` for `#panel-quiz` with subject filter, timed mode toggle, instant answer verification, step-by-step explanation reveal, final score summary, best-score history in `localStorage`, and retry-wrong-answers button, tested in `tests/test_docs_quiz.py`.

## Phase 7 — Study Planner, Pomodoro, Exam Mistakes & Print Cheatsheet
- [ ] Build `docs/js/pomodoro.js` inside `#panel-study` with customizable focus/break timer (25/5 or 50/10), subject tag selector, Web Audio soft bell chime (zero audio files!), and automatic session logging to `localStorage` + streak calculation, tested in `tests/test_docs_pomodoro.py`.
- [ ] Build `docs/js/planner.js` inside `#panel-study` loading the 7-subject syllabus JSONs, letting students adjust mastery sliders (`0..100%`) per chapter, and auto-generating a prioritized weekly revision schedule weighted by `coefficient × (100 - mastery)`, tested in `tests/test_docs_planner.py`.
- [ ] Build `docs/js/exams.js` inside `#panel-study` for logging mock exams (`Devoir Surveillé` / `Watani`) and mistake tags (`حساب`, `تعليل`, `وحدات`, `إشارة`, `منهجية`, `وقت`) with an **SVG** bar chart showing weakest areas, tested in `tests/test_docs_exams.py`.
- [ ] Build `docs/js/export.js` adding full **JSON Backup / Restore** of student progress + a **Print A4 Landscape B&W Formula Cheatsheet** button (`window.print()` with compact 2-column ink-saving print CSS), wired into `docs/index.html` and tested in `tests/test_docs_export.py`.

## Phase 8 — PWA Polish, Accessibility & Final QA
- [ ] Add `docs/manifest.json` + inline SVG favicon + `docs/sw.js` lightweight service worker so students can install **bacforge** on their phone home screen and use it 100% offline, tested in `tests/test_docs_pwa.py`.
- [ ] Refine `docs/css/styles.css` for crisp phone ergonomics (`<= 480px`), smooth transitions, RTL/LTR formula alignment (`dir="ltr"` on math outputs), and clean print styling; add `tests/test_docs_integrity.py` verifying every `<script src>`, `<link href>`, and `fetch()` path in `docs/` exists and passes `node --check`.
- [ ] Final polish: update `docs/index.html` `#panel-home` cards (remove any "قيد البناء" placeholder text!), verify `README.md` accurately lists every live feature, and confirm all JS syntax checks + Python tests pass 100%.
