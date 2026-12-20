# bacforge — Agent Engineering Rules (Direct Student Website Edition)

## Goal
Build **bacforge** — a **100% student-facing, genuinely useful Moroccan 2BAC PC web platform** served directly on GitHub Pages from **`docs/`** (`https://acmodsffv.github.io/bacforge/`).

## Strict Constraints
1. **Develop `docs/` directly for students:**
   - Every user-facing feature lives inside `docs/` (`docs/index.html`, `docs/css/*.css`, `docs/js/*.js`, `docs/data/*.json`).
   - Do **NOT** turn the site into a developer/GitHub commit tracker — it is strictly for **Moroccan 2BAC PC students**!
   - Arabic RTL UI (`lang="ar" dir="rtl"`), clean French/English scientific formulas (`f(x)`, `RC`, `pH`, `MeV`, etc.), mobile-first responsive design, Dark/Light theme, and `localStorage` persistence.
2. **Zero external dependencies & zero CDN links:**
   - Pure HTML5, CSS3, SVG, and vanilla ES6+ JavaScript inside `docs/`.
   - Python tests use **Python 3.10+ stdlib only** (`unittest`, `json`, `html`, `re`, `pathlib`).
3. **Keep every file small & modular:**
   - Put each feature in its own focused file (e.g., `docs/js/grade.js`, `docs/js/math.js`, `docs/data/formulas_math.json`).
   - Never break existing navigation, tabs, or script includes in `docs/index.html`.
4. **One task per iteration:**
   - Read `todo.md`, complete **ONLY the FIRST unchecked `- [ ]` task**, add a focused validation test in `tests/`, verify everything passes, then flip ONLY that task to `- [x]`.
5. **Verification Gate (must pass before finishing):**
   ```bash
   for f in docs/js/*.js; do [ -f "$f" ] && node --check "$f"; done && python3 -m compileall -q src tests && python3 -m unittest discover -s tests -v
   ```
6. **Do NOT modify `ralph.sh`, `.github/workflows/ci.yml`, `AGENTS.md`, or `docs/.nojekyll`.**
7. **Git:** Do NOT run `git commit` or `git push` (the outer Ralph loop handles verification, commit, and push).
