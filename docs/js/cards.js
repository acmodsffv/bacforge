// bacforge — Formula Vault with SM-2 Spaced Repetition, search, custom cards and Anki CSV export
// Review state and custom cards are saved in localStorage through BacForge.loadJSON / saveJSON.
(function (root) {
  const STATE_KEY = "bacforge_cards_state";
  const CUSTOM_KEY = "bacforge_cards_custom";
  const DAY_MS = 24 * 60 * 60 * 1000;
  const FORMULA_FILES = {
    math: "data/formulas_math.json",
    physics: "data/formulas_physics.json",
    chem: "data/formulas_chem.json",
  };
  const SUBJECT_LABELS = { math: "📐 الرياضيات", physics: "⚡ الفيزياء", chem: "🧪 الكيمياء" };

  // ---------- Pure SM-2 helpers ----------
  function todayISO(now) {
    const d = now ? new Date(now) : new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  }

  function addDays(iso, days) {
    return iso + days * DAY_MS;
  }

  function defaultState() {
    return { ease: 2.5, interval: 0, repetitions: 0, due: 0, last: 0 };
  }

  // SM-2: quality 0..5. Below 3 = forgot -> restart.
  function sm2(prev, quality, now) {
    const q = Math.max(0, Math.min(5, Math.round(Number(quality))));
    const base = Object.assign({}, defaultState(), prev || {});
    const today = todayISO(now);
    let ease = Number(base.ease) || 2.5;
    let repetitions = Number(base.repetitions) || 0;
    let interval = Number(base.interval) || 0;
    if (q < 3) {
      repetitions = 0;
      interval = 1;
    } else {
      repetitions += 1;
      if (repetitions === 1) interval = 1;
      else if (repetitions === 2) interval = 6;
      else interval = Math.round(Math.max(1, interval) * ease);
      ease = ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
      if (ease < 1.3) ease = 1.3;
    }
    return {
      ease: Math.round(ease * 10000) / 10000,
      interval: interval,
      repetitions: repetitions,
      due: addDays(today, interval),
      last: today,
    };
  }

  function isDue(cardId, state, now) {
    const st = state && state[cardId];
    if (!st) return true;
    return Number(st.due || 0) <= todayISO(now);
  }

  function dueCards(cards, state, now) {
    return cards.filter(function (c) {
      return isDue(c.id, state, now);
    });
  }

  function csvCell(value) {
    const s = String(value === undefined || value === null ? "" : value).replace(/"/g, '""');
    return '"' + s + '"';
  }

  function toAnkiCSV(cards) {
    const lines = ["#separator:Comma", "#html:false", "#columns:Front,Back"];
    cards.forEach(function (c) {
      lines.push(csvCell(c.front) + "," + csvCell(c.back));
    });
    return lines.join("\n") + "\n";
  }

  function filterCards(cards, subject, query) {
    const q = String(query || "").trim().toLowerCase();
    return cards.filter(function (c) {
      if (subject && subject !== "all" && c.subject !== subject) return false;
      if (!q) return true;
      return (
        String(c.front).toLowerCase().indexOf(q) !== -1 ||
        String(c.back).toLowerCase().indexOf(q) !== -1
      );
    });
  }

  root.CardsEngine = {
    sm2: sm2,
    isDue: isDue,
    dueCards: dueCards,
    toAnkiCSV: toAnkiCSV,
    filterCards: filterCards,
    defaultState: defaultState,
    todayISO: todayISO,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = root.CardsEngine;

  // ---------- UI ----------
  if (typeof document === "undefined") return;

  function download(filename, text, mime) {
    const blob = new Blob([text], { type: mime || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 500);
  }

  function buildCardsPanel() {
    const panel = document.getElementById("panel-cards");
    if (!panel || panel.dataset.built === "1") return;
    panel.dataset.built = "1";

    let allCards = [];
    let customCards = [];
    let state = {};
    let viewCards = [];
    let current = null;
    let showBack = false;

    panel.innerHTML = `
      <div class="card">
        <h2>🗂️ بطاقات القوانين (SM-2)</h2>
        <p class="muted">مراجعة متباعدة زمنياً لقوانين الرياضيات والفيزياء والكيمياء — مع بطاقاتك الخاصة وتصدير Anki.</p>
        <div class="cards-toolbar">
          <div><label for="cards-subject">المادة</label>
            <select id="cards-subject">
              <option value="all">كل المواد</option>
              <option value="math">📐 الرياضيات</option>
              <option value="physics">⚡ الفيزياء</option>
              <option value="chem">🧪 الكيمياء</option>
            </select>
          </div>
          <div><label for="cards-search">بحث</label><input id="cards-search" type="search" placeholder="ابحث في البطاقات..." /></div>
          <div class="kpi-card small">
            <span class="kpi-value" id="cards-due-count">0</span>
            <span class="kpi-label">بطاقات مستحقة اليوم</span>
          </div>
        </div>
      </div>

      <div class="card">
        <div id="cards-stage"></div>
        <div class="cards-nav no-print">
          <button class="btn" id="cards-prev" type="button">→ السابقة</button>
          <button class="btn primary" id="cards-flip" type="button">↻ اقلب البطاقة</button>
          <button class="btn" id="cards-next" type="button">التالية ←</button>
        </div>
        <div class="cards-grade no-print" id="cards-grade">
          <button class="btn danger" data-q="0" type="button">لم أتذكر (0)</button>
          <button class="btn" data-q="3" type="button">صعب (3)</button>
          <button class="btn" data-q="4" type="button">جيد (4)</button>
          <button class="btn success" data-q="5" type="button">سهل (5)</button>
        </div>
      </div>

      <div class="card no-print">
        <h3>➕ إضافة بطاقة خاصة</h3>
        <div class="grid">
          <div><label for="card-new-subject">المادة</label>
            <select id="card-new-subject">
              <option value="math">📐 الرياضيات</option>
              <option value="physics">⚡ الفيزياء</option>
              <option value="chem">🧪 الكيمياء</option>
            </select>
          </div>
          <div><label for="card-new-front">الوجه (سؤال)</label><input id="card-new-front" type="text" /></div>
          <div><label for="card-new-back">الظهر (جواب)</label><input id="card-new-back" type="text" /></div>
        </div>
        <button class="btn primary" id="card-add" type="button">أضف البطاقة</button>
        <button class="btn" id="cards-export" type="button">⬇️ تصدير Anki CSV</button>
        <span class="muted" id="cards-status"></span>
      </div>
    `;

    state = root.BacForge ? root.BacForge.loadJSON(STATE_KEY, {}) : {};
    customCards = root.BacForge ? root.BacForge.loadJSON(CUSTOM_KEY, []) : [];

    function saveState() {
      if (root.BacForge) root.BacForge.saveJSON(STATE_KEY, state);
    }

    function refresh() {
      const subject = document.getElementById("cards-subject").value;
      const query = document.getElementById("cards-search").value;
      const filtered = filterCards(allCards, subject, query).filter(function (c) {
        return isDue(c.id, state);
      });
      viewCards = filtered;
      document.getElementById("cards-due-count").textContent = String(filtered.length);
      if (!viewCards.length) {
        current = null;
        document.getElementById("cards-stage").innerHTML =
          '<p class="muted center">🎉 لا توجد بطاقات مستحقة في هذا الاختيار. بدّل المادة أو أضف بطاقات جديدة.</p>';
        return;
      }
      if (!current || viewCards.indexOf(current) === -1) {
        current = viewCards[0];
        showBack = false;
      }
      renderCard();
    }

    function renderCard() {
      if (!current) return;
      const st = state[current.id] || defaultState();
      const esc = root.BacForge ? root.BacForge.esc : function (s) { return s; };
      const html =
        '<div class="flashcard' + (showBack ? " flipped" : "") + '" id="flashcard">' +
        '<div class="flashcard-meta">' + (SUBJECT_LABELS[current.subject] || current.subject) +
        ' · الفاصل الحالي: ' + (st.interval || 0) + ' يوم · سهولة: ' + st.ease + "</div>" +
        '<div class="flashcard-face"><div class="flashcard-label">السؤال</div><div class="flashcard-text">' + esc(current.front) + "</div></div>" +
        (showBack
          ? '<div class="flashcard-back"><div class="flashcard-label">الجواب</div><div class="flashcard-text ltr">' + esc(current.back) + "</div></div>"
          : '<div class="flashcard-hint muted">اضغط «اقلب البطاقة» أو انقر على البطاقة لرؤية الجواب</div>') +
        "</div>";
      const stage = document.getElementById("cards-stage");
      stage.innerHTML = html;
      const el = document.getElementById("flashcard");
      if (el) {
        el.addEventListener("click", function () {
          showBack = !showBack;
          renderCard();
        });
      }
    }

    function loadCards() {
      if (typeof fetch !== "function") return Promise.resolve();
      const urls = Object.keys(FORMULA_FILES).map(function (k) {
        return fetch(FORMULA_FILES[k]).then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.json();
        });
      });
      return Promise.all(urls).then(function (groups) {
        allCards = [].concat.apply([], groups).concat(customCards);
        refresh();
      }).catch(function (err) {
        document.getElementById("cards-stage").innerHTML =
          '<p class="muted">تعذر تحميل البطاقات: ' + err.message + "</p>";
      });
    }

    document.getElementById("cards-subject").addEventListener("change", refresh);
    document.getElementById("cards-search").addEventListener("input", refresh);
    document.getElementById("cards-flip").addEventListener("click", function () {
      showBack = !showBack;
      renderCard();
    });
    document.getElementById("cards-next").addEventListener("click", function () {
      if (!viewCards.length) return;
      const idx = viewCards.indexOf(current);
      current = viewCards[(idx + 1) % viewCards.length];
      showBack = false;
      renderCard();
    });
    document.getElementById("cards-prev").addEventListener("click", function () {
      if (!viewCards.length) return;
      const idx = viewCards.indexOf(current);
      current = viewCards[(idx - 1 + viewCards.length) % viewCards.length];
      showBack = false;
      renderCard();
    });
    document.getElementById("cards-grade").addEventListener("click", function (ev) {
      const btn = ev.target.closest("button[data-q]");
      if (!btn || !current) return;
      state[current.id] = sm2(state[current.id], Number(btn.dataset.q));
      saveState();
      current = null;
      refresh();
      if (typeof root.refreshHomeMastery === "function") root.refreshHomeMastery();
    });
    document.getElementById("card-add").addEventListener("click", function () {
      const front = document.getElementById("card-new-front").value.trim();
      const back = document.getElementById("card-new-back").value.trim();
      const subject = document.getElementById("card-new-subject").value;
      if (!front || !back) {
        document.getElementById("cards-status").textContent = " أدخل السؤال والجواب.";
        return;
      }
      const card = { id: "custom-" + Date.now(), subject: subject, chapter: "custom", front: front, back: back };
      customCards.push(card);
      allCards.push(card);
      if (root.BacForge) root.BacForge.saveJSON(CUSTOM_KEY, customCards);
      document.getElementById("card-new-front").value = "";
      document.getElementById("card-new-back").value = "";
      document.getElementById("cards-status").textContent = " تمت إضافة البطاقة.";
      refresh();
    });
    document.getElementById("cards-export").addEventListener("click", function () {
      download("bacforge-cards-anki.csv", toAnkiCSV(allCards), "text/csv;charset=utf-8");
    });

    loadCards();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildCardsPanel);
  } else {
    buildCardsPanel();
  }
})(typeof window !== "undefined" ? window : globalThis);
