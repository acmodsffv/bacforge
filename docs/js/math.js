// bacforge — Mathematics Interactive Lab (quadratic, function study, complex, sequences, ODE)
(function (root) {
  function r4(v) {
    if (!Number.isFinite(v)) return String(v);
    const n = Number(v.toFixed(4));
    return Object.is(n, -0) ? 0 : n;
  }

  function getEvaluator() {
    if (!root.MathEval) throw new Error("MathEval not loaded");
    return new root.MathEval();
  }

  // ---------- Pure calculation helpers ----------

  function quadratic(a, b, c) {
    a = Number(a);
    b = Number(b);
    c = Number(c);
    if (!a) throw new Error("a doit être différent de 0");
    const delta = b * b - 4 * a * c;
    const vertex = { x: -b / (2 * a), y: c - (b * b) / (4 * a) };
    let roots;
    if (delta > 0) {
      const sq = Math.sqrt(delta);
      roots = [
        { re: (-b - sq) / (2 * a), im: 0 },
        { re: (-b + sq) / (2 * a), im: 0 },
      ];
    } else if (delta === 0) {
      roots = [{ re: -b / (2 * a), im: 0 }];
    } else {
      const sq = Math.sqrt(-delta);
      roots = [
        { re: -b / (2 * a), im: -sq / (2 * a) },
        { re: -b / (2 * a), im: sq / (2 * a) },
      ];
    }
    return { delta: delta, roots: roots, vertex: vertex };
  }

  function derivativeNumeric(expr, x0, h) {
    h = h || 1e-5;
    const ev = getEvaluator();
    x0 = Number(x0);
    return (ev.evaluate(expr, x0 + h) - ev.evaluate(expr, x0 - h)) / (2 * h);
  }

  function simpson(expr, a, b, n) {
    n = n || 200;
    if (n % 2 !== 0) n += 1;
    a = Number(a);
    b = Number(b);
    if (!(b > a)) throw new Error("Il faut b > a");
    const ev = getEvaluator();
    const h = (b - a) / n;
    let sum = 0;
    for (let i = 0; i <= n; i++) {
      const y = ev.evaluate(expr, a + i * h);
      if (!Number.isFinite(y)) throw new Error("f(x) n'est pas définie sur [a, b]");
      sum += i === 0 || i === n ? y : (i % 2 ? 4 : 2) * y;
    }
    return (sum * h) / 3;
  }

  function complexInfo(re, im) {
    re = Number(re);
    im = Number(im);
    if (!Number.isFinite(re) || !Number.isFinite(im)) throw new Error("Entrez une partie réelle et imaginaire valides");
    const r = Math.hypot(re, im);
    const theta = Math.atan2(im, re);
    const deg = (theta * 180) / Math.PI;
    return {
      re: re,
      im: im,
      modulus: r,
      argumentRad: theta,
      argumentDeg: deg,
      trigForm: r4(r) + " (cos(" + r4(deg) + "°) + i sin(" + r4(deg) + "°))",
      expForm: r4(r) + " e^(i·" + r4(deg) + "°)",
    };
  }

  function complexRoots(re, im, n) {
    re = Number(re);
    im = Number(im);
    n = Math.round(Number(n));
    if (n < 1) throw new Error("n doit être un entier >= 1");
    const r = Math.hypot(re, im);
    const theta = Math.atan2(im, re);
    const rootR = Math.pow(r, 1 / n);
    const out = [];
    for (let k = 0; k < n; k++) {
      const ang = (theta + 2 * Math.PI * k) / n;
      out.push({
        modulus: rootR,
        argumentRad: ang,
        argumentDeg: (ang * 180) / Math.PI,
        re: rootR * Math.cos(ang),
        im: rootR * Math.sin(ang),
      });
    }
    return out;
  }

  // kind: "arithmetic" | "geometric"; p = d or q; n is 0-based index
  function sequence(kind, a0, p, n) {
    a0 = Number(a0);
    p = Number(p);
    n = Math.round(Number(n));
    if (!Number.isFinite(a0) || !Number.isFinite(p) || n < 0) throw new Error("Paramètres de suite invalides");
    if (kind === "geometric" || kind === "geo") {
      const un = a0 * Math.pow(p, n);
      const sum = p === 1 ? a0 * (n + 1) : (a0 * (1 - Math.pow(p, n + 1))) / (1 - p);
      return { un: un, sum: sum };
    }
    const un = a0 + n * p;
    const sum = ((n + 1) * (a0 + un)) / 2;
    return { un: un, sum: sum };
  }

  // y' = a*y + b with y(x0) = y0
  function solveODE(a, b, x0, y0) {
    a = Number(a);
    b = Number(b);
    x0 = Number(x0);
    y0 = Number(y0);
    if (![a, b, x0, y0].every(Number.isFinite)) throw new Error("Paramètres ODE invalides");
    if (a === 0) {
      return {
        particular: null,
        formula: "y(x) = " + r4(y0) + " + (" + r4(b) + ")·(x - " + r4(x0) + ")",
        evaluate: function (x) {
          return y0 + b * (x - x0);
        },
      };
    }
    const yp = -b / a;
    const C = y0 - yp;
    return {
      particular: yp,
      formula: "y(x) = " + r4(C) + "·e^(" + r4(a) + "·(x - " + r4(x0) + ")) + (" + r4(yp) + ")",
      evaluate: function (x) {
        return C * Math.exp(a * (x - x0)) + yp;
      },
    };
  }

  root.MathLab = {
    quadratic: quadratic,
    derivativeNumeric: derivativeNumeric,
    simpson: simpson,
    complexInfo: complexInfo,
    complexRoots: complexRoots,
    sequence: sequence,
    solveODE: solveODE,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = root.MathLab;

  // ---------- UI ----------
  if (typeof document === "undefined") return;

  function fmtRoot(rt) {
    if (Math.abs(rt.im) < 1e-9) return "x = " + r4(rt.re);
    const sign = rt.im > 0 ? " + " : " - ";
    return "x = " + r4(rt.re) + sign + r4(Math.abs(rt.im)) + "i";
  }

  function argandSvg(re, im, roots) {
    const w = 340;
    const h = 340;
    const cx = w / 2;
    const cy = h / 2;
    const all = [{ re: re, im: im }].concat(roots || []);
    let maxAbs = 1;
    all.forEach(function (p) {
      maxAbs = Math.max(maxAbs, Math.abs(p.re), Math.abs(p.im));
    });
    const scale = (Math.min(cx, cy) - 26) / maxAbs;
    const pts = all.map(function (p, i) {
      const px = (cx + p.re * scale).toFixed(2);
      const py = (cy - p.im * scale).toFixed(2);
      const color = i === 0 ? "#38bdf8" : "#22c55e";
      return (
        '<circle cx="' + px + '" cy="' + py + '" r="5" fill="' + color + '"/>' +
        '<text x="' + px + '" y="' + (Number(py) - 9) + '" text-anchor="middle" font-size="11" fill="var(--text,#eef2ff)">' +
        (i === 0 ? "z" : "z" + i) + "</text>"
      );
    });
    const zx = cx + re * scale;
    const zy = cy - im * scale;

    // Angle arc for z
    const rArc = Math.min(46, Math.hypot(zx - cx, zy - cy) * 0.5);
    const ang = Math.atan2(-(im), re);
    const ax = cx + rArc * Math.cos(ang);
    const ay = cy + rArc * Math.sin(ang);

    return (
      '<svg class="plot-svg" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Plan d\'Argand" xmlns="http://www.w3.org/2000/svg">' +
      '<line x1="12" y1="' + cy + '" x2="' + (w - 12) + '" y2="' + cy + '" stroke="var(--muted,#9aa7cc)" stroke-width="1.4"/>' +
      '<line x1="' + cx + '" y1="12" x2="' + cx + '" y2="' + (h - 12) + '" stroke="var(--muted,#9aa7cc)" stroke-width="1.4"/>' +
      '<line x1="' + cx + '" y1="' + cy + '" x2="' + zx.toFixed(2) + '" y2="' + zy.toFixed(2) + '" stroke="#38bdf8" stroke-width="2"/>' +
      '<path d="M ' + cx + " " + cy + " L " + ax.toFixed(2) + " " + ay.toFixed(2) + '" fill="none" stroke="#f59e0b" stroke-width="2"/>' +
      '<text x="' + (w - 16) + '" y="' + (cy - 6) + '" font-size="12" fill="var(--muted,#9aa7cc)">Re</text>' +
      '<text x="' + (cx + 8) + '" y="20" font-size="12" fill="var(--muted,#9aa7cc)">Im</text>' +
      pts.join("") +
      "</svg>"
    );
  }

  function buildMathPanel() {
    const panel = document.getElementById("panel-math");
    if (!panel || panel.dataset.built === "1") return;
    panel.dataset.built = "1";
    panel.innerHTML = `
      <div class="card">
        <h2>📐 مختبر الرياضيات</h2>
        <p class="muted">حسابات فورية مع رسوم SVG تفاعلية — كل الحسابات تتم داخل متصفحك.</p>
      </div>

      <div class="card" id="math-quad">
        <h3>① حل المعادلة من الدرجة الثانية <span class="ltr">ax² + bx + c = 0</span></h3>
        <div class="grid">
          <div><label for="quad-a">a</label><input id="quad-a" type="number" step="any" value="1" dir="ltr" /></div>
          <div><label for="quad-b">b</label><input id="quad-b" type="number" step="any" value="-3" dir="ltr" /></div>
          <div><label for="quad-c">c</label><input id="quad-c" type="number" step="any" value="2" dir="ltr" /></div>
        </div>
        <button class="btn primary" id="quad-solve" type="button">حل المعادلة</button>
        <div class="result-box" id="quad-result" dir="ltr"></div>
        <div class="plot-box" id="quad-plot"></div>
      </div>

      <div class="card" id="math-fn">
        <h3>② دراسة دالة عددية</h3>
        <div class="grid">
          <div><label for="fn-expr">f(x) =</label><input id="fn-expr" type="text" value="x^2 - 2" dir="ltr" /></div>
          <div><label for="fn-x0">x₀</label><input id="fn-x0" type="number" step="any" value="1" dir="ltr" /></div>
          <div><label for="fn-a">a (التكامل)</label><input id="fn-a" type="number" step="any" value="0" dir="ltr" /></div>
          <div><label for="fn-b">b (التكامل)</label><input id="fn-b" type="number" step="any" value="2" dir="ltr" /></div>
        </div>
        <button class="btn primary" id="fn-run" type="button">احسب وارسم</button>
        <div class="result-box" id="fn-result" dir="ltr"></div>
        <div class="plot-box" id="fn-plot"></div>
      </div>

      <div class="card" id="math-complex">
        <h3>③ مختبر الأعداد العقدية</h3>
        <div class="grid">
          <div><label for="cx-re">الجزء الحقيقي Re(z)</label><input id="cx-re" type="number" step="any" value="1" dir="ltr" /></div>
          <div><label for="cx-im">الجزء التخيلي Im(z)</label><input id="cx-im" type="number" step="any" value="1" dir="ltr" /></div>
          <div><label for="cx-n">n (الجذور من الرتبة n)</label><input id="cx-n" type="number" min="1" step="1" value="3" dir="ltr" /></div>
        </div>
        <button class="btn primary" id="cx-run" type="button">احسب وارسم</button>
        <div class="result-box" id="complex-result" dir="ltr"></div>
        <div class="plot-box" id="complex-plot"></div>
      </div>

      <div class="card" id="math-seq">
        <h3>④ المتتاليات العددية</h3>
        <div class="grid">
          <div>
            <label for="seq-kind">النوع</label>
            <select id="seq-kind">
              <option value="arithmetic">حسابية uₙ = u₀ + n·d</option>
              <option value="geometric">هندسية uₙ = u₀·qⁿ</option>
            </select>
          </div>
          <div><label for="seq-a0">u₀</label><input id="seq-a0" type="number" step="any" value="2" dir="ltr" /></div>
          <div><label for="seq-p">d أو q</label><input id="seq-p" type="number" step="any" value="3" dir="ltr" /></div>
          <div><label for="seq-n">n</label><input id="seq-n" type="number" min="0" step="1" value="4" dir="ltr" /></div>
        </div>
        <button class="btn primary" id="seq-run" type="button">احسب uₙ و Sₙ</button>
        <div class="result-box" id="seq-result" dir="ltr"></div>
      </div>

      <div class="card" id="math-ode">
        <h3>⑤ المعادلة التفاضلية من الدرجة الأولى <span class="ltr">y' = a·y + b</span></h3>
        <div class="grid">
          <div><label for="ode-a">a</label><input id="ode-a" type="number" step="any" value="-2" dir="ltr" /></div>
          <div><label for="ode-b">b</label><input id="ode-b" type="number" step="any" value="4" dir="ltr" /></div>
          <div><label for="ode-x0">x₀</label><input id="ode-x0" type="number" step="any" value="0" dir="ltr" /></div>
          <div><label for="ode-y0">y₀</label><input id="ode-y0" type="number" step="any" value="0" dir="ltr" /></div>
        </div>
        <button class="btn primary" id="ode-run" type="button">احسب وارسم</button>
        <div class="result-box" id="ode-result" dir="ltr"></div>
        <div class="plot-box" id="ode-plot"></div>
      </div>
    `;

    const val = function (id) {
      return Number(document.getElementById(id).value);
    };
    const txt = function (id) {
      return document.getElementById(id).value;
    };

    document.getElementById("quad-solve").addEventListener("click", function () {
      const out = document.getElementById("quad-result");
      const plotBox = document.getElementById("quad-plot");
      try {
        const a = val("quad-a");
        const b = val("quad-b");
        const c = val("quad-c");
        const res = quadratic(a, b, c);
        const lines = [
          "Δ = b² - 4ac = " + r4(res.delta),
          ...res.roots.map(function (rt) {
            return fmtRoot(rt);
          }),
          "Sommet S(" + r4(res.vertex.x) + " ; " + r4(res.vertex.y) + ")",
        ];
        out.textContent = lines.join("\n");
        const xv = res.vertex.x;
        const span = 4;
        plotBox.innerHTML = root.MathPlot.plot(
          [{ fn: function (x) { return a * x * x + b * x + c; }, color: "#38bdf8" }],
          { xMin: xv - span, xMax: xv + span, title: "ax² + bx + c" }
        );
      } catch (err) {
        out.textContent = "خطأ: " + err.message;
        plotBox.innerHTML = "";
      }
    });

    document.getElementById("fn-run").addEventListener("click", function () {
      const out = document.getElementById("fn-result");
      const plotBox = document.getElementById("fn-plot");
      try {
        const expr = txt("fn-expr");
        const x0 = val("fn-x0");
        const a = val("fn-a");
        const b = val("fn-b");
        const ev = getEvaluator();
        const fx0 = ev.evaluate(expr, x0);
        const dfx0 = derivativeNumeric(expr, x0);
        const integral = simpson(expr, a, b);
        out.textContent =
          "f(" + r4(x0) + ") = " + r4(fx0) + "\n" +
          "f'(" + r4(x0) + ") ≈ " + r4(dfx0) + "\n" +
          "∫ de " + r4(a) + " إلى " + r4(b) + " ≈ " + r4(integral);
        plotBox.innerHTML = root.MathPlot.plot(
          [
            { expr: expr, color: "#22c55e", label: "f(x) = " + expr },
            { fn: function (x) { return fx0 + dfx0 * (x - x0); }, color: "#f59e0b", label: "tangente en x₀" },
          ],
          { xMin: -5, xMax: 5, title: "f(x) = " + expr }
        );
      } catch (err) {
        out.textContent = "خطأ: " + err.message;
        plotBox.innerHTML = "";
      }
    });

    document.getElementById("cx-run").addEventListener("click", function () {
      const out = document.getElementById("complex-result");
      const plotBox = document.getElementById("complex-plot");
      try {
        const re = val("cx-re");
        const im = val("cx-im");
        const n = val("cx-n");
        const info = complexInfo(re, im);
        const roots = complexRoots(re, im, n);
        const lines = [
          "z = " + r4(re) + (im >= 0 ? " + " : " - ") + r4(Math.abs(im)) + "i",
          "|z| = " + r4(info.modulus),
          "arg(z) = " + r4(info.argumentRad) + " rad = " + r4(info.argumentDeg) + "°",
          "Forme trigonométrique : " + info.trigForm,
          "Forme exponentielle : " + info.expForm,
          "الجذور من الرتبة " + roots.length + " :",
        ].concat(
          roots.map(function (rt, k) {
            return "  z" + (k + 1) + " : |z| = " + r4(rt.modulus) + " ; arg = " + r4(rt.argumentDeg) + "°  →  " +
              r4(rt.re) + (rt.im >= 0 ? " + " : " - ") + r4(Math.abs(rt.im)) + "i";
          })
        );
        out.textContent = lines.join("\n");
        plotBox.innerHTML = argandSvg(re, im, roots);
      } catch (err) {
        out.textContent = "خطأ: " + err.message;
        plotBox.innerHTML = "";
      }
    });

    document.getElementById("seq-run").addEventListener("click", function () {
      const out = document.getElementById("seq-result");
      try {
        const res = sequence(document.getElementById("seq-kind").value, val("seq-a0"), val("seq-p"), val("seq-n"));
        out.textContent = "uₙ = " + r4(res.un) + "\nSₙ = u₀ + … + uₙ = " + r4(res.sum);
      } catch (err) {
        out.textContent = "خطأ: " + err.message;
      }
    });

    document.getElementById("ode-run").addEventListener("click", function () {
      const out = document.getElementById("ode-result");
      const plotBox = document.getElementById("ode-plot");
      try {
        const sol = solveODE(val("ode-a"), val("ode-b"), val("ode-x0"), val("ode-y0"));
        const x0 = val("ode-x0");
        const lines = [];
        if (sol.particular !== null) {
          lines.push("الحل الخاص الثابت y_p = -b/a = " + r4(sol.particular));
        }
        lines.push("الحل : " + sol.formula);
        lines.push("y(" + r4(x0) + ") = " + r4(sol.evaluate(x0)));
        out.textContent = lines.join("\n");
        plotBox.innerHTML = root.MathPlot.plot(
          [{ fn: sol.evaluate, color: "#a78bfa", label: "y(x)" }],
          { xMin: x0 - 2, xMax: x0 + 6, title: "Solution y' = a·y + b" }
        );
      } catch (err) {
        out.textContent = "خطأ: " + err.message;
        plotBox.innerHTML = "";
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildMathPanel);
  } else {
    buildMathPanel();
  }
})(typeof window !== "undefined" ? window : globalThis);
