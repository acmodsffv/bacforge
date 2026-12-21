// bacforge — Mock Exam Logger & Mistake Tags with SVG weak-area bar chart
(function (root) {
  const EXAMS_KEY = "bacforge_exams";
  const TAGS = ["حساب", "تعليل", "وحدات", "إشارة", "منهجية", "وقت"];
  const EXAM_TYPES = ["Devoir Surveillé", "Watani"];
  const SUBJECTS = [
    { id: "math", title: "📐 الرياضيات" },
    { id: "physics", title: "⚡ الفيزياء" },
    { id: "chem", title: "🧪 الكيمياء" },
  ];

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // ---------- Pure helpers ----------
  function weakAreas(exams) {
    const counts = {};
    TAGS.forEach(function (t) {
      counts[t] = 0;
    });
    (Array.isArray(exams) ? exams : []).forEach(function (ex) {
      (ex && ex.tags ? ex.tags : []).forEach(function (t) {
        if (Object.prototype.hasOwnProperty.call(counts, t)) counts[t] += 1;
      });
    });
    return TAGS.map(function (t) {
      return { tag: t, count: counts[t] };
    }).sort(function (a, b) {
      return b.count - a.count || TAGS.indexOf(a.tag) - TAGS.indexOf(b.tag);
    });
  }

  function buildBarChart(data) {
    const width = 560;
    const rowH = 34;
    const padL = 90;
    const padR = 50;
    const padT = 18;
    const padB = 14;
    const barH = 20;
    const height = padT + padB + Math.max(1, data.length) * rowH;
    const maxCount = Math.max(1, Math.max.apply(null, data.map(function (d) { return d.count; })));
    const chartW = width - padL - padR;
    const parts = [
      '<svg class="plot-svg bar-chart" viewBox="0 0 ' + width + " " + height +
      '" role="img" aria-label="توزيع الأخطاء حسب النوع" xmlns="http://www.w3.org/2000/svg">',
    ];
    data.forEach(function (d, i) {
      const y = padT + i * rowH;
      const w = Math.round((d.count / maxCount) * chartW * 100) / 100;
      const color = d.count === 0 ? "var(--border,#2a3763)" : i === 0 ? "#ef4444" : i === 1 ? "#f59e0b" : "#38bdf8";
      parts.push(
        '<text x="' + (padL - 10) + '" y="' + (y + barH / 2) + '" text-anchor="end" dominant-baseline="middle" font-size="13" fill="var(--text,#eef2ff)">' +
        esc(d.tag) + "</text>"
      );
      parts.push(
        '<rect class="bar-bg" x="' + padL + '" y="' + y + '" width="' + chartW + '" height="' + barH + '" rx="5" fill="var(--surface-2,#1a2346)"/>'
      );
      parts.push(
        '<rect class="bar" data-tag="' + esc(d.tag) + '" x="' + padL + '" y="' + y + '" width="' + w + '" height="' + barH +
        '" rx="5" fill="' + color + '"/>'
      );
      parts.push(
        '<text x="' + (padL + chartW + 8) + '" y="' + (y + barH / 2) + '" dominant-baseline="middle" font-size="12" fill="var(--muted,#9aa7cc)">' +
        d.count + "</text>"
      );
    });
    parts.push("</svg>");
    return parts.join("");
  }

  function addExam(exams, exam) {
    const list = Array.isArray(exams) ? exams.slice() : [];
    list.push(exam);
    return list;
  }

  root.ExamsEngine = {
    EXAMS_KEY: EXAMS_KEY,
    TAGS: TAGS,
    EXAM_TYPES: EXAM_TYPES,
    weakAreas: weakAreas,
    buildBarChart: buildBarChart,
    addExam: addExam,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = root.ExamsEngine;

  // ---------- UI ----------
  if (typeof document === "undefined") return;

  function buildExams() {
    const panel = document.getElementById("panel-study");
    if (!panel || document.getElementById("study-exams")) return;
    const card = document.createElement("div");
    card.className = "card";
    card.id = "study-exams";
    const today = new Date().toISOString().slice(0, 10);
    card.innerHTML = `
      <h2>📝 سجل الفروض والأخطاء</h2>
      <p class="muted">سجّل نقط فروضك (Devoir Surveillé / Watani) وصنّف أخطاءك لتعرف أضعف المجالات.</p>
      <div class="grid">
        <div>
          <label for="exam-type">نوع الامتحان</label>
          <select id="exam-type">
            <option value="Devoir Surveillé">Devoir Surveillé (فرض محروس)</option>
            <option value="Watani">Watani (وطني تجريبي)</option>
          </select>
        </div>
        <div>
          <label for="exam-subject">المادة</label>
          <select id="exam-subject">
            ${SUBJECTS.map(function (s) { return '<option value="' + s.id + '">' + s.title + "</option>"; }).join("")}
          </select>
        </div>
        <div><label for="exam-date">التاريخ</label><input id="exam-date" type="date" value="${today}" dir="ltr" /></div>
        <div><label for="exam-score">النقطة (/20)</label><input id="exam-score" type="number" min="0" max="20" step="0.25" value="12" dir="ltr" /></div>
      </div>
      <div class="exam-tags" id="exam-tags">
        ${TAGS.map(function (t) {
          return '<label class="tag-check"><input type="checkbox" value="' + esc(t) + '" /> ' + esc(t) + "</label>";
        }).join("")}
      </div>
      <button class="btn primary" id="exam-add" type="button">أضف الامتحان</button>
      <span class="muted" id="exam-status"></span>
      <div id="exam-list"></div>
      <h3>📊 أضعف المجالات</h3>
      <div id="exam-chart" class="plot-box"></div>
    `;
    panel.appendChild(card);

    function loadExams() {
      return root.BacForge ? root.BacForge.loadJSON(EXAMS_KEY, []) : [];
    }

    function saveExams(list) {
      if (root.BacForge) root.BacForge.saveJSON(EXAMS_KEY, list);
    }

    function render() {
      const exams = loadExams();
      const areas = weakAreas(exams);
      document.getElementById("exam-chart").innerHTML = buildBarChart(areas);
      const subjTitle = {};
      SUBJECTS.forEach(function (s) {
        subjTitle[s.id] = s.title;
      });
      const rows = exams.slice().reverse().map(function (ex) {
        return (
          "<tr><td>" + esc(ex.date) + "</td><td>" + esc(ex.type) + "</td><td>" +
          esc(subjTitle[ex.subject] || ex.subject) + "</td><td>" + esc(ex.score) + "</td><td>" +
          esc((ex.tags || []).join("، ")) + "</td></tr>"
        );
      }).join("");
      document.getElementById("exam-list").innerHTML = exams.length
        ? '<table class="data-table"><thead><tr><th>التاريخ</th><th>النوع</th><th>المادة</th><th>النقطة</th><th>الأخطاء</th></tr></thead><tbody>' +
          rows + "</tbody></table>"
        : "";
    }

    document.getElementById("exam-add").addEventListener("click", function () {
      const score = Number(document.getElementById("exam-score").value);
      if (!Number.isFinite(score) || score < 0 || score > 20) {
        document.getElementById("exam-status").textContent = " أدخل نقطة بين 0 و 20.";
        return;
      }
      const tags = [];
      card.querySelectorAll("#exam-tags input:checked").forEach(function (cb) {
        tags.push(cb.value);
      });
      const exam = {
        id: "exam-" + Date.now(),
        type: document.getElementById("exam-type").value,
        subject: document.getElementById("exam-subject").value,
        date: document.getElementById("exam-date").value,
        score: score,
        tags: tags,
        ts: Date.now(),
      };
      saveExams(addExam(loadExams(), exam));
      card.querySelectorAll("#exam-tags input:checked").forEach(function (cb) {
        cb.checked = false;
      });
      document.getElementById("exam-status").textContent = " تمت إضافة الامتحان.";
      render();
    });

    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildExams);
  } else {
    buildExams();
  }
})(typeof window !== "undefined" ? window : globalThis);
