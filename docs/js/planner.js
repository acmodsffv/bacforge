// bacforge — Smart Weekly Study Planner (mastery sliders + weighted revision schedule)
(function (root) {
  const MASTERY_KEY = "bacforge_mastery";
  const OTHER_FILE = "data/syllabus_other.json";
  const DAYS = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
  const CHEM_IDS = ["atomic_structure", "chemical_reactions", "acids_basics", "solution_chemistry", "organic_chemistry"];
  const SUBJECT_DEFS = [
    { key: "math", title: "📐 الرياضيات", coeff: 7, url: "data/syllabus_math.json", kind: "list" },
    { key: "physics", title: "⚡ الفيزياء", coeff: 7, url: "data/syllabus_pc.json", kind: "pc", take: "physics" },
    { key: "chem", title: "🧪 الكيمياء", coeff: 5, url: "data/syllabus_pc.json", kind: "pc", take: "chem" },
    { key: "other", title: "📚 المواد الأخرى", coeff: 2, url: OTHER_FILE, kind: "other" },
  ];

  // ---------- Pure helpers ----------
  function weight(coeff, mastery) {
    const m = Math.max(0, Math.min(100, Number(mastery) || 0));
    return Number(coeff) * (100 - m);
  }

  // items: [{subject, subjectTitle, coeff, chapter:{id,title,semester}, mastery}]
  function prioritize(items) {
    return (items || [])
      .map(function (it) {
        return Object.assign({}, it, { weight: weight(it.coeff, it.mastery) });
      })
      .sort(function (a, b) {
        if (b.weight !== a.weight) return b.weight - a.weight;
        if (b.coeff !== a.coeff) return b.coeff - a.coeff;
        return String(a.chapter.id).localeCompare(String(b.chapter.id));
      });
  }

  // Build a weekly schedule: each day gets up to slotsPerDay distinct chapters from the priority list.
  function weeklyPlan(prioritized, days, slotsPerDay) {
    days = days || 7;
    slotsPerDay = slotsPerDay || 2;
    const out = [];
    let idx = 0;
    const list = prioritized || [];
    for (let d = 0; d < days; d++) {
      const sessions = [];
      for (let s = 0; s < slotsPerDay && idx < list.length; s++) {
        sessions.push(list[idx]);
        idx += 1;
      }
      out.push({ day: d + 1, label: DAYS[d % DAYS.length], sessions: sessions });
    }
    return out;
  }

  root.PlannerEngine = {
    MASTERY_KEY: MASTERY_KEY,
    DAYS: DAYS,
    CHEM_IDS: CHEM_IDS,
    weight: weight,
    prioritize: prioritize,
    weeklyPlan: weeklyPlan,
    SUBJECT_DEFS: SUBJECT_DEFS,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = root.PlannerEngine;

  // ---------- UI ----------
  if (typeof document === "undefined") return;

  function buildPlanner() {
    const panel = document.getElementById("panel-study");
    if (!panel || document.getElementById("study-planner")) return;
    const card = document.createElement("div");
    card.className = "card";
    card.id = "study-planner";
    card.innerHTML = `
      <h2>🗓️ مخطط المراجعة الأسبوعي الذكي</h2>
      <p class="muted">حدد مستوى تمكّنك (0–100%) من كل درس، وسيُبني جدول أسبوعي مرتّب حسب <span dir="ltr">المعامل × (100 − التمكن)</span>.</p>
      <div id="planner-subjects"><p class="muted">جارٍ تحميل المقرر...</p></div>
      <div class="no-print" style="margin-top:10px">
        <button class="btn primary" id="planner-run" type="button">🗓️ أنشئ البرنامج الأسبوعي</button>
        <button class="btn" id="planner-clear" type="button">↺ تصفير نسب التمكن</button>
      </div>
      <div id="planner-output"></div>
    `;
    panel.appendChild(card);

    let groups = [];
    let mastery = root.BacForge ? root.BacForge.loadJSON(MASTERY_KEY, {}) : {};

    function saveMastery() {
      if (root.BacForge) root.BacForge.saveJSON(MASTERY_KEY, mastery);
      if (typeof root.refreshHomeMastery === "function") root.refreshHomeMastery();
    }

    function mKey(subject, chapterId) {
      return subject + ":" + chapterId;
    }

    function collectItems() {
      const items = [];
      groups.forEach(function (g) {
        g.chapters.forEach(function (ch) {
          items.push({
            subject: g.subject,
            subjectTitle: g.subjectTitle,
            coeff: g.coeff,
            chapter: ch,
            mastery: Number(mastery[mKey(g.subject, ch.id)]) || 0,
          });
        });
      });
      return items;
    }

    function renderOutput() {
      const plan = weeklyPlan(prioritize(collectItems()), 7, 2);
      const esc = root.BacForge ? root.BacForge.esc : function (s) { return s; };
      const html = plan.map(function (day) {
        const rows = day.sessions.length
          ? day.sessions.map(function (it) {
              return (
                '<li><strong>' + esc(it.chapter.title) + "</strong> — " + esc(it.subjectTitle) +
                ' <span class="badge weight-badge">أولوية ' + Math.round(it.weight) + "</span>" +
                ' <span class="muted">(تمكن ' + Math.round(it.mastery) + "%)</span></li>"
              );
            }).join("")
          : '<li class="muted">راحة / مراجعة حرة</li>';
        return '<div class="plan-day"><h4>' + day.label + "</h4><ul>" + rows + "</ul></div>";
      }).join("");
      document.getElementById("planner-output").innerHTML =
        '<h3>📅 برنامجك المقترح لهذا الأسبوع</h3><div class="plan-grid">' + html + "</div>";
    }

    function renderSubjects() {
      const esc = root.BacForge ? root.BacForge.esc : function (s) { return s; };
      const html = groups.map(function (g) {
        const rows = g.chapters.map(function (ch) {
          const key = mKey(g.subject, ch.id);
          const value = Number(mastery[key]) || 0;
          return (
            '<div class="mastery-row">' +
            '<div class="mastery-title">' + esc(ch.title) + ' <span class="muted">(S' + ch.semester + " · " + ch.hours + "h)</span></div>" +
            '<div class="mastery-control">' +
            '<input type="range" min="0" max="100" step="5" value="' + value + '" data-key="' + esc(key) + '" class="mastery-slider" aria-label="' + esc(ch.title) + '" />' +
            '<span class="mastery-value" data-value-for="' + esc(key) + '" dir="ltr">' + value + "%</span>" +
            "</div></div>"
          );
        }).join("");
        return (
          '<details class="subject-group" open><summary>' + esc(g.subjectTitle) +
          ' <span class="badge">معامل ' + g.coeff + "</span> <span class=\"muted\">" + g.chapters.length + " دروس</span></summary>" +
          rows + "</details>"
        );
      }).join("");
      const box = document.getElementById("planner-subjects");
      box.innerHTML = html;
      box.querySelectorAll(".mastery-slider").forEach(function (slider) {
        slider.addEventListener("input", function () {
          const key = slider.dataset.key;
          mastery[key] = Number(slider.value);
          const label = box.querySelector('[data-value-for="' + key + '"]');
          if (label) label.textContent = slider.value + "%";
          saveMastery();
        });
      });
    }

    function normalize(sources) {
      const result = [];
      sources.forEach(function (pair) {
        const def = pair.def;
        const data = pair.data;
        if (def.kind === "list") {
          result.push({ subject: def.key, subjectTitle: def.title, coeff: def.coeff, chapters: data });
        } else if (def.kind === "pc") {
          const chapters = data.filter(function (ch) {
            return def.take === "chem" ? CHEM_IDS.indexOf(ch.id) !== -1 : CHEM_IDS.indexOf(ch.id) === -1;
          });
          result.push({ subject: def.key, subjectTitle: def.title, coeff: def.coeff, chapters: chapters });
        } else if (def.kind === "other") {
          data.forEach(function (subj) {
            result.push({
              subject: subj.id,
              subjectTitle: subj.title,
              coeff: subj.coefficient,
              chapters: subj.chapters || [],
            });
          });
        }
      });
      return result;
    }

    document.getElementById("planner-run").addEventListener("click", renderOutput);
    document.getElementById("planner-clear").addEventListener("click", function () {
      mastery = {};
      saveMastery();
      renderSubjects();
      document.getElementById("planner-output").innerHTML = "";
    });

    if (typeof fetch !== "function") return;
    Promise.all(
      SUBJECT_DEFS.map(function (def) {
        return fetch(def.url).then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.json();
        }).then(function (data) {
          return { def: def, data: data };
        });
      })
    ).then(function (sources) {
      groups = normalize(sources);
      renderSubjects();
    }).catch(function (err) {
      document.getElementById("planner-subjects").innerHTML =
        '<p class="muted">تعذر تحميل المقرر: ' + err.message + "</p>";
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildPlanner);
  } else {
    buildPlanner();
  }
})(typeof window !== "undefined" ? window : globalThis);
