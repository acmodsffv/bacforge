# bacforge — Agent Engineering Rules

## Strict Constraints
1. **Zero external dependencies:** Use **Python 3.10+ standard library only** (`sqlite3`, `math`, `cmath`, `json`, `csv`, `argparse`, `http.server`, `urllib`, `unittest`, `re`, `dataclasses`, `datetime`, `pathlib`, `html`). Do NOT install pip packages.
2. **One task per iteration:** Read `todo.md`, pick **ONLY the FIRST unchecked `- [ ]` task**, implement it cleanly with unit tests in `tests/`, verify everything passes, then flip ONLY that task to `- [x]`.
3. **Never break existing tests:** Before finishing, run:
   ```bash
   python3 -m compileall -q src tests && python3 -m unittest discover -s tests -v
   ```
4. **Package layout:**
   - Source code lives under `src/bacforge/` (`engines/`, `web/`).
   - Data seeds live under `data/`.
   - Tests live under `tests/` (`test_*.py`, using `unittest`).
   - Always run CLI/tests with `PYTHONPATH=src` compatibility (also add `sys.path` only in tests if needed).
5. **Code quality:** Type hints, clear docstrings, strict input validation (raise `ValueError` on invalid math/physics/chem inputs like division by zero or negative mass/concentration), deterministic calculations, UTF-8 everywhere.
6. **Do NOT modify `ralph.sh`, `.github/workflows/ci.yml`, or `AGENTS.md`.**
7. **Git:** Do NOT push or rewrite git history. Just leave clean edits and mark the completed task `- [x]` in `todo.md` (the outer loop handles verification, commit, and push).
