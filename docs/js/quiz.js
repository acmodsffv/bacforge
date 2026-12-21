// bacforge — Interactive Quick Quiz Bank (filter, timed mode, instant feedback, best-score history)
(function (root) {
  const QUIZ_URL = "data/quiz_2bac_pc.json";
  const BEST_KEY = "bacforge_quiz_best";
  const QUESTION_TIME = 45; // seconds per question in timed mode

  // ---------- Pure helpers ----------
  function grade(question, choiceIndex) {
    const idx = Number(choiceIndex);
    const ok = idx === Number(question.correct_index);
    return { correct: ok, correct_index: Number(question.correct_index), explanation: question.explanation || "" };
  }

  function summarize(results) {
    const total = results.length;
    const correct = results.filter(function (r) {
      return r && r.correct;
    }).length;
    const wrong = total - correct;
    return {
      total: total,
      correct: correct,
      wrong: wrong,
      score: total ? Math.round((correct / total) * 100) : 0,
    };
  }

  function wrongIds(results) {
    return results.filter(function (r) { return r && !r.correct; }).map(function (r) { return r.id; });
  }

  function bestKey(subject, timed) {
    return (subject || "all") + (timed ? ":timed" : ":normal");
  }

  root.QuizEngine = { grade: grade, summarize: summarize, wrongIds: wrongIds, bestKey: bestKey };
  if (typeof module !== "undefined" && module.exports) module.exports = root.QuizEngine;

  // ---------- UI ----------
  if (typeof document === "undefined") return;

  function buildQuizPanel() {
    const panel = document.getElementById("panel-quiz");
    if (!panel || panel.dataset.built === "1") return;
    panel.dataset.built = "1";
    const esc = root.BacForge ? root.BacForge.esc : function (s) { return s; };

    let allQuestions = [];
    let session = null;
    let timerId = null;
    let remaining = QUESTION_TIME;

    panel.innerHTML = `
      <div class="card">
        <h2>🧠 الاختبارات السريعة</h2>
        <p class="muted">24 سؤالاً متعدد الاختيارات (رياضيات، فيزياء، كيمياء) مع تصحيح فوري وشرح خطوة بخطوة.</p>
        <div class="quiz-toolbar">
          <div><label for="quiz-subject">المادة</label>
            <select id="quiz-subject">
              <option value="all">كل المواد</option>
              <option value="math">📐 الرياضيات</option>
              <option value="physics">⚡ الفيزياء</option>
              <option value="chem">🧪 الكيمياء</option>
            </select>
          </div>
          <div class="quiz-check"><label><input type="checkbox" id="quiz-timed" /> وضع التوقيت (45 ثانية للسؤال)</label></div>
          <button class="btn primary" id="quiz-start" type="button">ابدأ الاختبار</button>
        </div>
        <div class="muted" id="quiz-best"></div>
      </div>

      <div class="card" id="quiz-card">
        <p class="muted center">اختر المادة واضغط «ابدأ الاختبار».</p>
      </div>
    `;

    function bestScores() {
      return root.BacForge ? root.BacForge.loadJSON(BEST_KEY, {}) : {};
    }

    function renderBest() {
      const best = bestScores();
      const subject = document.getElementById("quiz-subject").value;
      const timed = document.getElementById("quiz-timed").checked;
      const key = bestKey(subject, timed);
      const val = best[key];
      const el = document.getElementById("quiz-best");
      if (!el) return;
      el.textContent = val
        ? "أفضل نتيجة لهذا الاختيار: " + val.score + "% (" + val.correct + "/" + val.total + ")"
        : "لا توجد نتيجة محفوظة بعد لهذا الاختيار.";
    }

    function clearTimer() {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
    }

    function startTimer(cardEl) {
      clearTimer();
      if (!session.timed) return;
      remaining = QUESTION_TIME;
      const timerEl = cardEl.querySelector("#quiz-timer");
      const tick = function () {
        if (timerEl) timerEl.textContent = "⏱ " + remaining + " s";
        if (remaining <= 0) {
          clearTimer();
          answer(-1);
        } else {
          remaining -= 1;
        }
      };
      tick();
      timerId = setInterval(tick, 1000);
    }

    function start(list) {
      clearTimer();
      session = {
        list: list,
        index: 0,
        results: [],
        answered: false,
        timed: document.getElementById("quiz-timed").checked,
        subject: document.getElementById("quiz-subject").value,
      };
      renderQuestion();
    }

    function renderQuestion() {
      if (!session) return;
      const card = document.getElementById("quiz-card");
      if (session.index >= session.list.length) {
        renderSummary();
        return;
      }
      session.answered = false;
      const q = session.list[session.index];
      const total = session.list.length;
      const choicesHtml = q.choices.map(function (choice, i) {
        return '<button class="quiz-choice" data-index="' + i + '" type="button" dir="auto">' + esc(choice) + "</button>";
      }).join("");
      card.innerHTML =
        '<div class="quiz-progress">السؤال ' + (session.index + 1) + " / " + total +
        (session.timed ? ' <span id="quiz-timer" class="quiz-timer"></span>' : "") + "</div>" +
        '<h3 class="quiz-question">' + esc(q.question) + "</h3>" +
        '<div class="quiz-choices" id="quiz-choices">' + choicesHtml + "</div>" +
        '<div id="quiz-feedback" class="quiz-feedback"></div>' +
        '<button class="btn primary no-print" id="quiz-next" type="button" style="display:none">السؤال التالي ←</button>';

      card.querySelectorAll(".quiz-choice").forEach(function (btn) {
        btn.addEventListener("click", function () {
          answer(Number(btn.dataset.index));
        });
      });
      document.getElementById("quiz-next").addEventListener("click", function () {
        session.index += 1;
        renderQuestion();
      });
      startTimer(card);
    }

    function answer(choiceIndex) {
      if (!session || session.answered) return;
      session.answered = true;
      clearTimer();
      const q = session.list[session.index];
      const res = grade(q, choiceIndex);
      session.results.push({ id: q.id, correct: res.correct, choice: choiceIndex });
      const card = document.getElementById("quiz-card");
      card.querySelectorAll(".quiz-choice").forEach(function (btn, i) {
        btn.disabled = true;
        if (i === res.correct_index) btn.classList.add("correct");
        else if (i === choiceIndex) btn.classList.add("wrong");
      });
      const fb = document.getElementById("quiz-feedback");
      const head = res.correct
        ? "✅ إجابة صحيحة!"
        : choiceIndex === -1
          ? "⏱ انتهى الوقت! الجواب الصحيح: " + esc(q.choices[res.correct_index])
          : "❌ إجابة خاطئة. الجواب الصحيح: " + esc(q.choices[res.correct_index]);
      fb.innerHTML = '<p class="quiz-feedback-head">' + head + '</p><p class="quiz-explanation" dir="auto">' +
        esc(res.explanation) + "</p>";
      fb.style.display = "block";
      document.getElementById("quiz-next").style.display = "inline-block";
    }

    function renderSummary() {
      const sum = summarize(session.results);
      const best = bestScores();
      const key = bestKey(session.subject, session.timed);
      const prev = best[key];
      if (!prev || sum.score > prev.score) {
        best[key] = { score: sum.score, correct: sum.correct, total: sum.total, date: new Date().toISOString() };
        if (root.BacForge) root.BacForge.saveJSON(BEST_KEY, best);
      }
      const wrong = wrongIds(session.results);
      const card = document.getElementById("quiz-card");
      card.innerHTML =
        '<h3>📊 نتيجة الاختبار</h3>' +
        '<div class="result-box" dir="ltr">Score: ' + sum.score + "%  (" + sum.correct + "/" + sum.total +
        ")\nWrong answers: " + sum.wrong + "</div>" +
        '<p class="muted">أفضل نتيجة محفوظة: ' + (best[key] ? best[key].score + "%" : "-") + "</p>" +
        '<button class="btn primary" id="quiz-again" type="button">إعادة الاختبار</button> ' +
        (wrong.length
          ? '<button class="btn" id="quiz-retry-wrong" type="button">إعادة الأسئلة الخاطئة (' + wrong.length + ")</button> "
          : "");
      document.getElementById("quiz-again").addEventListener("click", function () {
        start(allQuestions.filter(function (q) {
          return session.subject === "all" || q.subject === session.subject;
        }));
      });
      const retry = document.getElementById("quiz-retry-wrong");
      if (retry) {
        retry.addEventListener("click", function () {
          const subset = allQuestions.filter(function (q) {
            return wrong.indexOf(q.id) !== -1;
          });
          start(subset);
        });
      }
      renderBest();
    }

    document.getElementById("quiz-subject").addEventListener("change", renderBest);
    document.getElementById("quiz-timed").addEventListener("change", renderBest);
    document.getElementById("quiz-start").addEventListener("click", function () {
      const subject = document.getElementById("quiz-subject").value;
      const list = allQuestions.filter(function (q) {
        return subject === "all" || q.subject === subject;
      });
      if (!list.length) return;
      start(list);
    });

    renderBest();
    if (typeof fetch !== "function") return;
    fetch(QUIZ_URL).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (data) {
      allQuestions = data;
    }).catch(function (err) {
      document.getElementById("quiz-card").innerHTML =
        '<p class="muted">تعذر تحميل الأسئلة: ' + esc(err.message) + "</p>";
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildQuizPanel);
  } else {
    buildQuizPanel();
  }
})(typeof window !== "undefined" ? window : globalThis);
