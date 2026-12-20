// bacforge — Core Navigation, Theme & LocalStorage Helpers
(function () {
  const THEME_KEY = "bacforge_theme";

  function applyTheme(mode) {
    document.documentElement.classList.toggle("light", mode === "light");
    const btn = document.getElementById("themeToggle");
    if (btn) btn.textContent = mode === "light" ? "🌙 داكن" : "☀️ فاتح";
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY) || "dark";
    applyTheme(saved);
    const btn = document.getElementById("themeToggle");
    if (btn) {
      btn.addEventListener("click", () => {
        const next = document.documentElement.classList.contains("light") ? "dark" : "light";
        localStorage.setItem(THEME_KEY, next);
        applyTheme(next);
      });
    }
  }

  function switchTab(tabName) {
    document.querySelectorAll(".tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tabName);
    });
    document.querySelectorAll(".panel").forEach((p) => {
      p.classList.toggle("active", p.id === `panel-${tabName}`);
    });
    window.dispatchEvent(new CustomEvent("bacforge:tab", { detail: { tab: tabName } }));
  }

  function initTabs() {
    document.querySelectorAll(".tab").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });
  }

  window.BacForge = {
    switchTab,
    loadJSON(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    },
    saveJSON(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // Ignore storage quota errors
      }
    },
    esc(str) {
      return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    },
  };

  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initTabs();
  });
})();
