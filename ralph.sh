#!/usr/bin/env bash
set -euo pipefail

# Autonomous Ralph Loop runner for bacforge using OpenCode v2.6.5 + Kaggle Dual-T4 (or any OpenAI-compatible API)
# Usage:
#   KAGGLE_BASE_URL="https://xxxx.gradio.live/v1" KAGGLE_API_KEY="sk-kaggle-..." ./ralph.sh
# Optional env vars:
#   MODEL_ID=my-ai
#   MAX_ITERS=50
#   MAX_FAILS=3
#   PUSH_REMOTE=1        # set to 0 to commit locally without git push
#   OPENCODE_BIN=~/.opencode/bin/opencode
#   TEST_CMD="python3 -m compileall -q src tests && python3 -m unittest discover -s tests -v"

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$REPO_DIR"

KAGGLE_BASE_URL="${KAGGLE_BASE_URL:-}"
KAGGLE_API_KEY="${KAGGLE_API_KEY:-}"
MODEL_ID="${MODEL_ID:-my-ai}"
MAX_ITERS="${MAX_ITERS:-50}"
MAX_FAILS="${MAX_FAILS:-3}"
PUSH_REMOTE="${PUSH_REMOTE:-1}"
OPENCODE_BIN="${OPENCODE_BIN:-$HOME/.opencode/bin/opencode}"
TEST_CMD="${TEST_CMD:-python3 -m compileall -q src tests && python3 -m unittest discover -s tests -v}"

if [[ -z "$KAGGLE_BASE_URL" || -z "$KAGGLE_API_KEY" ]]; then
  echo "ERROR: Set KAGGLE_BASE_URL and KAGGLE_API_KEY first!"
  echo "Example:"
  echo '  KAGGLE_BASE_URL="https://xxxx.gradio.live/v1" KAGGLE_API_KEY="sk-kaggle-..." ./ralph.sh'
  exit 1
fi

# Strip trailing slash if accidentally provided; ensure /v1
KAGGLE_BASE_URL="${KAGGLE_BASE_URL%/}"
[[ "$KAGGLE_BASE_URL" == */v1 ]] || KAGGLE_BASE_URL="${KAGGLE_BASE_URL}/v1"

if [[ ! -x "$OPENCODE_BIN" ]]; then
  echo "ERROR: OpenCode binary not found at $OPENCODE_BIN"
  exit 1
fi

mkdir -p .ralph
LOG_FILE=".ralph/ralph.log"

# Verify remote endpoint is alive before starting
echo "[$(date -u +%H:%M:%S)] Checking endpoint health..." | tee -a "$LOG_FILE"
HEALTH_URL="${KAGGLE_BASE_URL%/v1}/health"
curl -fsS --max-time 15 "$HEALTH_URL" | tee -a "$LOG_FILE" || {
  echo "ERROR: Endpoint health check failed at $HEALTH_URL"
  exit 1
}
echo ""

# Write local gitignored opencode.json pointing straight to Kaggle Dual-T4
cat > opencode.json <<EOF
{
  "\$schema": "https://opencode.ai/config.json",
  "model": "kaggle-gpu/${MODEL_ID}",
  "providers": {
    "kaggle-gpu": {
      "package": "@opencode/ai/providers/openai-compatible",
      "name": "Kaggle Dual-T4",
      "settings": {
        "baseURL": "${KAGGLE_BASE_URL}",
        "apiKey": "${KAGGLE_API_KEY}"
      },
      "models": {
        "${MODEL_ID}": {
          "name": "Kaggle Coder (${MODEL_ID})",
          "limit": {
            "context": 32768,
            "output": 8192
          }
        }
      }
    }
  }
}
EOF

echo "[$(date -u +%H:%M:%S)] Wrote opencode.json -> ${KAGGLE_BASE_URL} (model=${MODEL_ID})" | tee -a "$LOG_FILE"

consec_fails=0

for i in $(seq 1 "$MAX_ITERS"); do
  NEXT_TASK="$(grep -m1 '^- \[ \]' todo.md || true)"
  if [[ -z "$NEXT_TASK" ]]; then
    echo "[$(date -u +%H:%M:%S)] ALL TASKS IN todo.md COMPLETE!" | tee -a "$LOG_FILE"
    exit 0
  fi

  TASK_SHORT="$(echo "$NEXT_TASK" | sed 's/^- \[ \] //' | cut -c1-120)"
  PRE_SHA="$(git rev-parse HEAD)"

  echo "" | tee -a "$LOG_FILE"
  echo "========================================================================" | tee -a "$LOG_FILE"
  echo "[$(date -u +%H:%M:%S)] Iteration $i/$MAX_ITERS | Task: $TASK_SHORT" | tee -a "$LOG_FILE"
  echo "========================================================================" | tee -a "$LOG_FILE"

  PROMPT="Read AGENTS.md and todo.md. Implement ONLY this single unchecked task (do NOT touch other tasks):
${NEXT_TASK}

Requirements:
- Python 3.10+ stdlib only (no pip installs).
- Write clean code under src/bacforge/ and unit tests under tests/.
- Run: ${TEST_CMD}
- If all tests pass, flip ONLY that single task from '- [ ]' to '- [x]' in todo.md.
- Do NOT run git commit or git push (the outer harness handles that)."

  ITER_LOG=".ralph/iter_${i}.log"
  if "$OPENCODE_BIN" run --auto --standalone --model "kaggle-gpu/${MODEL_ID}" "$PROMPT" > "$ITER_LOG" 2>&1; then
    echo "[$(date -u +%H:%M:%S)] Agent finished iteration $i (log: $ITER_LOG)" | tee -a "$LOG_FILE"
  else
    echo "[$(date -u +%H:%M:%S)] Agent exited non-zero on iteration $i (checking repo state anyway)" | tee -a "$LOG_FILE"
  fi

  # Check if anything actually changed
  if git diff --quiet && git diff --cached --quiet && [[ -z "$(git ls-files --others --exclude-standard)" ]]; then
    echo "[$(date -u +%H:%M:%S)] No file changes detected on iteration $i." | tee -a "$LOG_FILE"
    consec_fails=$((consec_fails + 1))
  elif bash -c "$TEST_CMD" >> "$ITER_LOG" 2>&1; then
    # Ensure agent didn't touch forbidden harness files
    git checkout -- ralph.sh .github/workflows/ci.yml AGENTS.md 2>/dev/null || true
    # Check if the task line itself was marked done (mark it if tests pass & code changed)
    TASK_NOW="$(grep -m1 '^- \[ \]' todo.md || true)"
    if [[ "$TASK_NOW" == "$NEXT_TASK" ]]; then
      echo "[$(date -u +%H:%M:%S)] Tests PASSED! Agent forgot to flip checkbox; keeping commit with note." | tee -a "$LOG_FILE"
    fi
    git add -A
    COMMIT_MSG="feat(ralph): ${TASK_SHORT}"
    git commit -m "$COMMIT_MSG" >> "$LOG_FILE" 2>&1
    echo "[$(date -u +%H:%M:%S)] ✅ PASS & COMMITTED: $(git rev-parse --short HEAD) — $TASK_SHORT" | tee -a "$LOG_FILE"
    consec_fails=0

    if [[ "$PUSH_REMOTE" == "1" ]] && git remote get-url origin >/dev/null 2>&1; then
      if GIT_TERMINAL_PROMPT=0 GIT_ASKPASS="$HOME/.config/bacforge_gh_askpass.sh" git -c credential.helper= push origin HEAD >> "$LOG_FILE" 2>&1; then
        echo "[$(date -u +%H:%M:%S)] 🚀 PUSHED to origin!" | tee -a "$LOG_FILE"
      else
        echo "[$(date -u +%H:%M:%S)] ⚠️ git push failed (commit preserved locally)." | tee -a "$LOG_FILE"
      fi
    fi
  else
    echo "[$(date -u +%H:%M:%S)] ❌ TESTS FAILED on iteration $i — rolling back to $PRE_SHA" | tee -a "$LOG_FILE"
    tail -n 30 "$ITER_LOG" | tee -a "$LOG_FILE"
    git reset --hard "$PRE_SHA" >> "$LOG_FILE" 2>&1
    git clean -fd -e .ralph -e opencode.json >> "$LOG_FILE" 2>&1
    consec_fails=$((consec_fails + 1))
  fi

  if [[ "$consec_fails" -ge "$MAX_FAILS" ]]; then
    echo "[$(date -u +%H:%M:%S)] ⛔ Stopping after $consec_fails consecutive failures on: $TASK_SHORT" | tee -a "$LOG_FILE"
    exit 1
  fi
done

echo "[$(date -u +%H:%M:%S)] Reached MAX_ITERS=$MAX_ITERS." | tee -a "$LOG_FILE"
