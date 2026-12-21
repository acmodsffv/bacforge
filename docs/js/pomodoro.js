// bacforge — Pomodoro Timer with Web Audio soft bell chime and localStorage session log
(function (root) {
  const LOG_KEY = "bacforge_pomodoro_log";
  const PRESETS = [
    { label: "25/5", focus: 25, rest: 5 },
    { label: "50/10", focus: 50, rest: 10 },
  ];
  const SUBJECTS = [
    { id: "math", title: "📐 الرياضيات" },
    { id: "physics", title: "⚡ الفيزياء" },
    { id: "chem", title: "🧪 الكيمياء" },
    { id: "svt", title: "🌱 علوم الحياة والأرض" },
    { id: "philosophy", title: "💭 الفلسفة" },
    { id: "french", title: "🇫🇷 الفرنسية" },
    { id: "english", title: "🇬🇧 الإنجليزية" },
  ];

  function r2(v) {
    return Math.round(v * 100) / 100;
  }

  function formatTime(sec) {
    sec = Math.max(0, Math.round(Number(sec) || 0));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  function dayKey(ts) {
    const d = new Date(ts);
    return (
      d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0")
    );
  }

  function logSession(log, entry) {
    const next = (Array.isArray(log) ? log.slice() : []);
    next.push(entry);
    return next.slice(-500);
  }

  // Consecutive study days ending today (or yesterday if today has no session yet).
  function computeStreak(log, now) {
    const list = Array.isArray(log) ? log : [];
    const days = new Set();
    list.forEach(function (e) {
      if (e && e.ts) days.add(dayKey(e.ts));
    });
    if (!days.size) return 0;
    const d = new Date(now || Date.now());
    d.setHours(0, 0, 0, 0);
    if (!days.has(dayKey(d.getTime()))) d.setDate(d.getDate() - 1);
    let streak = 0;
    while (days.has(dayKey(d.getTime()))) {
      streak += 1;
      d.setDate(d.getDate() - 1);
    }
    return streak;
  }

  function summarize(log) {
    const list = Array.isArray(log) ? log : [];
    let minutes = 0;
    list.forEach(function (e) {
      minutes += Number(e && e.minutes) || 0;
    });
    return { count: list.length, totalMinutes: minutes };
  }

  root.PomodoroEngine = {
    LOG_KEY: LOG_KEY,
    PRESETS: PRESETS,
    SUBJECTS: SUBJECTS,
    formatTime: formatTime,
    dayKey: dayKey,
    logSession: logSession,
    computeStreak: computeStreak,
    summarize: summarize,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = root.PomodoroEngine;

  // ---------- UI ----------
  if (typeof document === "undefined") return;

  function playChime() {
    try {
      const Ctx = root.AudioContext || root.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.3);
      osc.onended = function () {
        try {
          ctx.close();
        } catch (e) {
          // ignore
        }
      };
    } catch (e) {
      // Audio not available (e.g. headless browser)
    }
  }

  function buildPomodoro() {
    const panel = document.getElementById("panel-study");
    if (!panel || document.getElementById("study-pomodoro")) return;
    const card = document.createElement("div");
    card.className = "card";
    card.id = "study-pomodoro";
    card.innerHTML = `
      <h2>⏱ مؤقت بومودورو</h2>
      <div class="pomodoro-grid">
        <div>
          <label for="pomo-preset">النمط</label>
          <select id="pomo-preset">
            <option value="0">25 دقيقة تركيز / 5 راحة</option>
            <option value="1">50 دقيقة تركيز / 10 راحة</option>
          </select>
        </div>
        <div>
          <label for="pomo-subject">المادة</label>
          <select id="pomo-subject">
            ${SUBJECTS.map(function (s) { return '<option value="' + s.id + '">' + s.title + "</option>"; }).join("")}
          </select>
        </div>
      </div>
      <div class="pomodoro-display">
        <div class="pomodoro-mode" id="pomo-mode">وضع التركيز</div>
        <div class="pomodoro-time" id="pomo-time" dir="ltr">25:00</div>
        <div class="pomodoro-actions no-print">
          <button class="btn primary" id="pomo-start" type="button">▶️ ابدأ</button>
          <button class="btn" id="pomo-reset" type="button">↺ إعادة</button>
        </div>
      </div>
      <div class="result-box" id="pomo-stats" dir="ltr"></div>
      <p class="muted" id="pomo-status">التوتر والجرس الصوتي يعملان محلياً بدون أي ملفات.</p>
    `;
    panel.appendChild(card);

    const state = {
      presetIdx: 0,
      mode: "focus",
      remaining: PRESETS[0].focus * 60,
      running: false,
      timer: null,
    };

    function loadLog() {
      return root.BacForge ? root.BacForge.loadJSON(LOG_KEY, []) : [];
    }

    function saveLog(log) {
      if (root.BacForge) root.BacForge.saveJSON(LOG_KEY, log);
    }

    function renderStats() {
      const log = loadLog();
      const sum = summarize(log);
      const streak = computeStreak(log);
      const el = document.getElementById("pomo-stats");
      el.textContent =
        "جلسات مكتملة: " + sum.count + "\n" +
        "مجموع الدقائق: " + sum.totalMinutes + " min\n" +
        "سلسلة الأيام: " + streak + " jours";
      if (typeof root.refreshHomeMastery === "function") root.refreshHomeMastery();
    }

    function renderDisplay() {
      const preset = PRESETS[state.presetIdx];
      document.getElementById("pomo-time").textContent = formatTime(state.remaining);
      document.getElementById("pomo-mode").textContent = state.mode === "focus" ? "وضع التركيز" : "فترة الراحة";
      document.getElementById("pomo-start").textContent = state.running ? "⏸ إيقاف مؤقت" : "▶️ ابدأ";
      return preset;
    }

    function stopTimer() {
      state.running = false;
      if (state.timer) {
        clearInterval(state.timer);
        state.timer = null;
      }
    }

    function tick() {
      if (state.remaining > 0) {
        state.remaining -= 1;
        renderDisplay();
        return;
      }
      const preset = PRESETS[state.presetIdx];
      playChime();
      if (state.mode === "focus") {
        const entry = {
          ts: Date.now(),
          subject: document.getElementById("pomo-subject").value,
          minutes: preset.focus,
        };
        saveLog(logSession(loadLog(), entry));
        state.mode = "rest";
        state.remaining = preset.rest * 60;
        document.getElementById("pomo-status").textContent = "🎉 انتهت جلسة التركيز وسُجلت. خذ فترة راحة!";
      } else {
        state.mode = "focus";
        state.remaining = preset.focus * 60;
        document.getElementById("pomo-status").textContent = "انتهت الراحة. هيّا لجلسة تركيز جديدة!";
      }
      stopTimer();
      renderDisplay();
      renderStats();
    }

    document.getElementById("pomo-start").addEventListener("click", function () {
      if (state.running) {
        stopTimer();
        document.getElementById("pomo-status").textContent = "التوقف المؤقت.";
        renderDisplay();
        return;
      }
      state.running = true;
      state.timer = setInterval(tick, 1000);
      document.getElementById("pomo-status").textContent = "المؤقت يعمل...";
      renderDisplay();
    });
    document.getElementById("pomo-reset").addEventListener("click", function () {
      stopTimer();
      const preset = PRESETS[state.presetIdx];
      state.mode = "focus";
      state.remaining = preset.focus * 60;
      document.getElementById("pomo-status").textContent = "تمت إعادة الضبط.";
      renderDisplay();
    });
    document.getElementById("pomo-preset").addEventListener("change", function () {
      state.presetIdx = Number(this.value) || 0;
      stopTimer();
      const preset = PRESETS[state.presetIdx];
      state.mode = "focus";
      state.remaining = preset.focus * 60;
      document.getElementById("pomo-status").textContent = "النمط: " + preset.label;
      renderDisplay();
    });

    renderDisplay();
    renderStats();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildPomodoro);
  } else {
    buildPomodoro();
  }
})(typeof window !== "undefined" ? window : globalThis);
