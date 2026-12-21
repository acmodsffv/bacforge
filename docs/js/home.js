// bacforge — Home Panel Features
(function () {
  const EXAM_DATE_KEY = "bacforge_exam_date";
  const STUDY_STREAK_KEY = "bacforge_study_streak";
  const LAST_STUDY_KEY = "bacforge_last_study";
  const MOTIVATIONAL_TIP_KEY = "bacforge_motivational_tip";
  const MASTERY_KEY = "bacforge_mastery";
  const POMODORO_LOG_KEY = "bacforge_pomodoro_log";

  // Default exam date (June 15, 2026 for Moroccan 2BAC PC exams). Students can change it.
  const DEFAULT_EXAM_DATE = new Date("2026-06-15T00:00:00");
  let examDate = DEFAULT_EXAM_DATE;

  // List of motivational tips
  const MOTIVATIONAL_TIPS = [
    "Chaque jour de révision compte !",
    "La persévérance mène à la réussite.",
    "Le savoir est le seul trésor qui ne s’épuise jamais.",
    "Les meilleurs élèves sont ceux qui étudient régulièrement.",
    "Le succès vient de la préparation et du travail acharné.",
    "Ne laissez jamais une journée passer sans apprendre quelque chose de nouveau.",
    "L'effort est le pont entre l'échec et le succès.",
    "La connaissance vous rend plus fort, plus libre et plus sage.",
    "Le progrès est un processus continu, pas un événement.",
    "Chaque petit pas compte dans votre parcours vers le succès.",
  ];

  function storageAvailable() {
    try {
      localStorage.setItem("bacforge_probe", "1");
      localStorage.removeItem("bacforge_probe");
      return true;
    } catch (e) {
      return false;
    }
  }

  // Initialize home panel features
  function initHomeFeatures() {
    loadExamDate();
    updateExamCountdown();
    createQuickJumpCards();
    updateStudyStreak();
    updateMasteryProgress();
    displayMotivationalTip();

    const dateInput = document.getElementById("exam-date-input");
    if (dateInput) {
      dateInput.addEventListener("change", function () {
        if (!dateInput.value) return;
        const parsed = new Date(dateInput.value + "T00:00:00");
        if (isNaN(parsed.getTime())) return;
        examDate = parsed;
        try {
          localStorage.setItem(EXAM_DATE_KEY, dateInput.value);
        } catch (e) {
          // ignore storage errors
        }
        updateExamCountdown();
      });
    }

    // Refresh KPIs when the user returns to the home tab.
    window.addEventListener("bacforge:tab", function (ev) {
      if (ev.detail && ev.detail.tab === "home") {
        updateExamCountdown();
        updateStudyStreak();
        updateMasteryProgress();
      }
    });

    setInterval(updateExamCountdown, 60000);
  }

  function loadExamDate() {
    let saved = null;
    try {
      saved = localStorage.getItem(EXAM_DATE_KEY);
    } catch (e) {
      saved = null;
    }
    if (saved) {
      const parsed = new Date(saved + "T00:00:00");
      if (!isNaN(parsed.getTime())) examDate = parsed;
    } else {
      examDate = DEFAULT_EXAM_DATE;
    }
    const dateInput = document.getElementById("exam-date-input");
    if (dateInput) {
      const y = examDate.getFullYear();
      const m = String(examDate.getMonth() + 1).padStart(2, "0");
      const d = String(examDate.getDate()).padStart(2, "0");
      dateInput.value = y + "-" + m + "-" + d;
    }
  }

  // Update exam countdown
  function updateExamCountdown() {
    const countdownElement = document.getElementById("exam-countdown");
    if (!countdownElement) return;

    const now = new Date();
    const diff = examDate - now;

    if (diff <= 0) {
      countdownElement.innerHTML = '<span class="countdown-expired">Les examens ont commencé !</span>';
      return;
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    countdownElement.innerHTML = `
      <div class="countdown-item">
        <span class="countdown-number">${days}</span>
        <span class="countdown-label">jours</span>
      </div>
      <div class="countdown-item">
        <span class="countdown-number">${hours}</span>
        <span class="countdown-label">heures</span>
      </div>
      <div class="countdown-item">
        <span class="countdown-number">${minutes}</span>
        <span class="countdown-label">minutes</span>
      </div>
    `;
  }

  // Create quick jump cards for every tool tab
  function createQuickJumpCards() {
    const cardsContainer = document.getElementById("quick-jump-cards");
    if (!cardsContainer) return;

    const tools = [
      { name: "حاسبة المعدل", id: "grade", icon: "🎓" },
      { name: "مختبر الرياضيات", id: "math", icon: "📐" },
      { name: "مختبر الفيزياء", id: "physics", icon: "⚡" },
      { name: "مختبر الكيمياء", id: "chem", icon: "🧪" },
      { name: "بطاقات القوانين", id: "cards", icon: "🗂️" },
      { name: "الاختبار السريع", id: "quiz", icon: "🧠" },
      { name: "التخطيط والمؤقت", id: "study", icon: "🗓️" },
    ];

    cardsContainer.innerHTML = tools.map(function (tool) {
      return `
        <div class="quick-jump-card" data-subject="${tool.id}" role="button" tabindex="0">
          <span class="card-icon">${tool.icon}</span>
          <span class="card-label">${tool.name}</span>
        </div>
      `;
    }).join("");

    cardsContainer.querySelectorAll(".quick-jump-card").forEach(function (card) {
      function go() {
        if (window.BacForge && typeof window.BacForge.switchTab === "function") {
          window.BacForge.switchTab(card.dataset.subject);
        }
      }
      card.addEventListener("click", go);
      card.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          go();
        }
      });
    });
  }

  // Compute the streak from the Pomodoro session log when available.
  function currentStreak() {
    let log = [];
    try {
      const raw = localStorage.getItem(POMODORO_LOG_KEY);
      log = raw ? JSON.parse(raw) : [];
    } catch (e) {
      log = [];
    }
    if (window.PomodoroEngine && typeof window.PomodoroEngine.computeStreak === "function") {
      return window.PomodoroEngine.computeStreak(log);
    }
    return 0;
  }

  // Update study streak
  function updateStudyStreak() {
    const streakElement = document.getElementById("study-streak");
    if (!streakElement) return;
    const streak = currentStreak();
    streakElement.textContent = `${streak} jours`;
    try {
      localStorage.setItem(STUDY_STREAK_KEY, String(streak));
      const today = new Date().toDateString();
      if (streak > 0) localStorage.setItem(LAST_STUDY_KEY, today);
    } catch (e) {
      // ignore storage errors
    }
  }

  // Mastery progress summary from the planner sliders.
  function updateMasteryProgress() {
    const progressElement = document.getElementById("mastery-progress");
    if (!progressElement) return;
    let mastery = 0;
    try {
      const saved = JSON.parse(localStorage.getItem(MASTERY_KEY) || "{}");
      const values = Object.keys(saved).map(function (k) {
        return Number(saved[k]) || 0;
      });
      if (values.length) {
        mastery = Math.round(values.reduce(function (a, b) { return a + b; }, 0) / values.length);
      }
    } catch (e) {
      mastery = 0;
    }
    progressElement.style.setProperty("--progress", `${mastery}%`);
    const progressText = document.getElementById("mastery-text");
    if (progressText) {
      progressText.textContent = `Progression: ${mastery}%`;
    }
  }

  // Display a motivational tip (changes every day)
  function displayMotivationalTip() {
    const tipElement = document.getElementById("motivational-tip");
    if (!tipElement) return;
    const now = new Date();
    const dayOfYear = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
    const tip = MOTIVATIONAL_TIPS[dayOfYear % MOTIVATIONAL_TIPS.length];
    try {
      localStorage.setItem(MOTIVATIONAL_TIP_KEY, tip);
    } catch (e) {
      // ignore storage errors
    }
    tipElement.textContent = tip;
  }

  // Exposed so the planner / pomodoro / cards can refresh home KPIs.
  window.refreshHomeMastery = function () {
    updateMasteryProgress();
    updateStudyStreak();
  };

  if (!storageAvailable()) {
    // localStorage can be blocked (private mode); the page still works without saving.
  }

  // Initialize when DOM is loaded
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initHomeFeatures);
  } else {
    initHomeFeatures();
  }
})();
