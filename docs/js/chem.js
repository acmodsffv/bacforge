// bacforge — Chemistry Interactive Lab (formula parser, molar mass, solutions, advancement table, pH, Faraday, Nernst)
(function (root) {
  const F_CONST = 96485; // C/mol
  const R_GAS = 8.314; // J/(mol·K)
  const KW = 1e-14;

  const ATOMIC_MASSES = {
    H: 1.008, He: 4.0026, Li: 6.94, C: 12.011, N: 14.007, O: 15.999, F: 18.998,
    Na: 22.99, Mg: 24.305, Al: 26.982, Si: 28.085, P: 30.974, S: 32.06, Cl: 35.45,
    K: 39.098, Ca: 40.078, Cr: 51.996, Mn: 54.938, Fe: 55.845, Ni: 58.693,
    Cu: 63.546, Zn: 65.38, Br: 79.904, Ag: 107.868, Sn: 118.71, I: 126.904,
    Ba: 137.327, Pb: 207.2,
  };

  function r4(v) {
    if (!Number.isFinite(v)) return String(v);
    const n = Number(v.toFixed(4));
    return Object.is(n, -0) ? 0 : n;
  }

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function requirePositive(name, value) {
    if (!Number.isFinite(value) || value <= 0) throw new Error("Valeur invalide pour " + name);
  }

  // ---------- Pure calculation helpers ----------

  // Parse a chemical formula (supports nested parentheses and indices).
  function parseFormula(formula) {
    const s = String(formula || "").replace(/\s+/g, "");
    if (!s) throw new Error("Formule vide");
    const stack = [{}];
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (ch === "(") {
        stack.push({});
        i++;
        continue;
      }
      if (ch === ")") {
        if (stack.length === 1) throw new Error("Parenthèses non équilibrées");
        i++;
        let num = "";
        while (i < s.length && /[0-9]/.test(s[i])) num += s[i++];
        const mult = num ? parseInt(num, 10) : 1;
        if (!(mult >= 1)) throw new Error("Indice invalide");
        const group = stack.pop();
        const parent = stack[stack.length - 1];
        for (const el of Object.keys(group)) {
          parent[el] = (parent[el] || 0) + group[el] * mult;
        }
        continue;
      }
      if (/[A-Z]/.test(ch)) {
        let sym = ch;
        i++;
        while (i < s.length && /[a-z]/.test(s[i])) sym += s[i++];
        let num = "";
        while (i < s.length && /[0-9]/.test(s[i])) num += s[i++];
        const count = num ? parseInt(num, 10) : 1;
        if (!(count >= 1)) throw new Error("Indice invalide");
        if (!(sym in ATOMIC_MASSES)) throw new Error("Élément inconnu : " + sym);
        const top = stack[stack.length - 1];
        top[sym] = (top[sym] || 0) + count;
        continue;
      }
      throw new Error("Caractère invalide : " + ch);
    }
    if (stack.length !== 1) throw new Error("Parenthèses non équilibrées");
    const counts = stack[0];
    if (Object.keys(counts).length === 0) throw new Error("Formule vide");
    return counts;
  }

  function molarMassDetail(formula) {
    const counts = parseFormula(formula);
    let mass = 0;
    for (const el of Object.keys(counts)) {
      mass += counts[el] * ATOMIC_MASSES[el];
    }
    return { formula: String(formula).replace(/\s+/g, ""), counts: counts, mass: mass };
  }

  function molarMass(formula) {
    return molarMassDetail(formula).mass;
  }

  // Préparation d'une solution : m = C · M · V (V en litres) -> grammes
  function solutionPrep(o) {
    const C = Number(o.C);
    const M = Number(o.M);
    const V = Number(o.V);
    requirePositive("C", C);
    requirePositive("M", M);
    requirePositive("V", V);
    return { mass: C * M * V, C: C, M: M, V: V };
  }

  // Dilution C₁·V₁ = C₂·V₂ : laisser exactement une valeur undefined/null
  function dilution(o) {
    const keys = ["C1", "V1", "C2", "V2"];
    const vals = {};
    const missing = [];
    for (const k of keys) {
      const v = o[k];
      if (v === undefined || v === null || v === "") missing.push(k);
      else {
        const n = Number(v);
        requirePositive(k, n);
        vals[k] = n;
      }
    }
    if (missing.length !== 1) throw new Error("اترك قيمة واحدة فقط فارغة");
    const k = missing[0];
    if (k === "C1") vals.C1 = (vals.C2 * vals.V2) / vals.V1;
    if (k === "V1") vals.V1 = (vals.C2 * vals.V2) / vals.C1;
    if (k === "C2") vals.C2 = (vals.C1 * vals.V1) / vals.V2;
    if (k === "V2") vals.V2 = (vals.C1 * vals.V1) / vals.C2;
    vals.solved = k;
    return vals;
  }

  // Parse "N2 + 3H2 -> 2NH3"
  function parseEquation(eq) {
    const s = String(eq || "").replace(/→/g, "->").replace(/=/g, "->").trim();
    if (!s) throw new Error("Équation vide");
    const sides = s.split("->");
    if (sides.length !== 2) throw new Error(" Utilisez une seule flèche ->");
    function parseSide(side) {
      const terms = side.split("+").map(function (t) {
        return t.trim();
      }).filter(Boolean);
      if (!terms.length) throw new Error("Côté d'équation vide");
      return terms.map(function (term) {
        const m = term.match(/^(\d+(?:\.\d+)?)?\s*(.+)$/);
        const coeff = m[1] ? Number(m[1]) : 1;
        if (!(coeff > 0)) throw new Error("Coefficient invalide : " + term);
        return { coeff: coeff, formula: m[2].replace(/\s+/g, "") };
      });
    }
    const reactants = parseSide(sides[0]);
    const products = parseSide(sides[1]);
    reactants.forEach(function (r) {
      parseFormula(r.formula);
    });
    products.forEach(function (p) {
      parseFormula(p.formula);
    });
    return { reactants: reactants, products: products };
  }

  // Tableau d'avancement : equation (string), initialMoles aligned with reactants
  function advancementTable(o) {
    const eq = typeof o.equation === "string" ? parseEquation(o.equation) : o.equation;
    const initial = o.initialMoles || [];
    if (!Array.isArray(initial) || initial.length !== eq.reactants.length) {
      throw new Error("عدد المولات الابتدائية يجب أن يساوي عدد المتفاعلات (" + eq.reactants.length + ")");
    }
    let xmax = Infinity;
    let limitIdx = 0;
    eq.reactants.forEach(function (r, idx) {
      const n0 = Number(initial[idx]);
      if (!Number.isFinite(n0) || n0 < 0) throw new Error("كمية ابتدائية غير صالحة");
      const candidate = n0 / r.coeff;
      if (candidate < xmax - 1e-12) {
        xmax = candidate;
        limitIdx = idx;
      }
    });
    const rows = [];
    eq.reactants.forEach(function (r, idx) {
      const n0 = Number(initial[idx]);
      const fin = n0 - r.coeff * xmax;
      rows.push({
        type: "reactant",
        formula: r.formula,
        coeff: r.coeff,
        initial: n0,
        change: -r.coeff * xmax,
        final: Math.abs(fin) < 1e-9 ? 0 : fin,
      });
    });
    eq.products.forEach(function (p) {
      rows.push({
        type: "product",
        formula: p.formula,
        coeff: p.coeff,
        initial: 0,
        change: p.coeff * xmax,
        final: p.coeff * xmax,
      });
    });
    return {
      xmax: xmax,
      limiting: eq.reactants[limitIdx].formula,
      limitingIndex: limitIdx,
      rows: rows,
    };
  }

  function phStrongAcid(C) {
    C = Number(C);
    requirePositive("C", C);
    return -Math.log10(C);
  }

  function phStrongBase(C) {
    C = Number(C);
    requirePositive("C", C);
    return 14 + Math.log10(C);
  }

  function henderson(o) {
    const pKa = Number(o.pKa);
    const acid = Number(o.acid);
    const base = Number(o.base);
    if (!Number.isFinite(pKa)) throw new Error("Valeur invalide pour pKa");
    requirePositive("acid", acid);
    requirePositive("base", base);
    return pKa + Math.log10(base / acid);
  }

  // Cₐ·Vₐ = C_b·V_b : laisser exactement une valeur non définie
  function equivalence(o) {
    const keys = ["Ca", "Va", "Cb", "Vb"];
    const vals = {};
    const missing = [];
    for (const k of keys) {
      const v = o[k];
      if (v === undefined || v === null || v === "") missing.push(k);
      else {
        const n = Number(v);
        requirePositive(k, n);
        vals[k] = n;
      }
    }
    if (missing.length !== 1) throw new Error("اترك قيمة واحدة فقط فارغة");
    const k = missing[0];
    if (k === "Ca") vals.Ca = (vals.Cb * vals.Vb) / vals.Va;
    if (k === "Va") vals.Va = (vals.Cb * vals.Vb) / vals.Ca;
    if (k === "Cb") vals.Cb = (vals.Ca * vals.Va) / vals.Vb;
    if (k === "Vb") vals.Vb = (vals.Ca * vals.Va) / vals.Cb;
    vals.solved = k;
    return vals;
  }

  // Électrolyse : Q = I·t ; n = Q/(z·F) ; m = n·M (si M fourni)
  function faraday(o) {
    const I = Number(o.I);
    const t = Number(o.t);
    const z = o.z === undefined ? 1 : Number(o.z);
    requirePositive("I", I);
    requirePositive("t", t);
    requirePositive("z", z);
    const Q = I * t;
    const n = Q / (z * F_CONST);
    const out = { Q: Q, n: n, z: z };
    if (o.M !== undefined && o.M !== null && o.M !== "") {
      const M = Number(o.M);
      requirePositive("M", M);
      out.m = n * M;
      out.M = M;
    }
    return out;
  }

  // Potentiel de Nernst : E = E⁰ - (R·T/(n·F))·ln Q
  function nernst(o) {
    const E0 = Number(o.E0);
    const n = Number(o.n);
    const Q = Number(o.Q);
    const T = o.T === undefined ? 298 : Number(o.T);
    if (!Number.isFinite(E0)) throw new Error("Valeur invalide pour E⁰");
    requirePositive("n", n);
    requirePositive("Q", Q);
    requirePositive("T", T);
    return { E: E0 - ((R_GAS * T) / (n * F_CONST)) * Math.log(Q), E0: E0, n: n, Q: Q, T: T };
  }

  root.ChemCalc = {
    ATOMIC_MASSES: ATOMIC_MASSES,
    parseFormula: parseFormula,
    molarMass: molarMass,
    molarMassDetail: molarMassDetail,
    solutionPrep: solutionPrep,
    dilution: dilution,
    parseEquation: parseEquation,
    advancementTable: advancementTable,
    phStrongAcid: phStrongAcid,
    phStrongBase: phStrongBase,
    henderson: henderson,
    equivalence: equivalence,
    faraday: faraday,
    nernst: nernst,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = root.ChemCalc;

  // ---------- UI ----------
  if (typeof document === "undefined") return;

  function optNum(id) {
    const raw = document.getElementById(id).value.trim();
    return raw === "" ? undefined : Number(raw);
  }

  function buildChemPanel() {
    const panel = document.getElementById("panel-chem");
    if (!panel || panel.dataset.built === "1") return;
    panel.dataset.built = "1";

    const massRows = Object.keys(ATOMIC_MASSES).map(function (el) {
      return "<tr><td>" + el + "</td><td>" + ATOMIC_MASSES[el] + "</td></tr>";
    }).join("");

    panel.innerHTML = `
      <div class="card">
        <h2>🧪 مختبر الكيمياء</h2>
        <p class="muted">حساب الكتل المولية، تحضير المحاليل، جدول التقدم، pH، فاراداي ونيرنست.</p>
      </div>

      <div class="card" id="chem-mass">
        <h3>① الكتلة المولية</h3>
        <div class="grid">
          <div>
            <label for="chem-formula">الصيغة الكيميائية (مثال: Fe2(SO4)3)</label>
            <input id="chem-formula" type="text" value="H2SO4" dir="ltr" />
          </div>
        </div>
        <button class="btn primary" id="chem-mass-run" type="button">احسب الكتلة المولية</button>
        <div class="result-box" id="chem-mass-result" dir="ltr"></div>
        <details class="details-box">
          <summary>جدول الكتل المولية للعناصر (g/mol)</summary>
          <table class="data-table"><thead><tr><th>العنصر</th><th>M (g/mol)</th></tr></thead><tbody>${massRows}</tbody></table>
        </details>
      </div>

      <div class="card" id="chem-solution">
        <h3>② تحضير محلول والتخفيف</h3>
        <div class="grid">
          <div><label for="sol-c">C (mol/L)</label><input id="sol-c" type="number" step="any" value="0.5" dir="ltr" /></div>
          <div><label for="sol-m">M (g/mol)</label><input id="sol-m" type="number" step="any" value="106" dir="ltr" /></div>
          <div><label for="sol-v">V (L)</label><input id="sol-v" type="number" step="any" value="0.25" dir="ltr" /></div>
        </div>
        <button class="btn primary" id="sol-run" type="button">احسب الكتلة m = C·M·V</button>
        <div class="result-box" id="sol-result" dir="ltr"></div>

        <h4>التخفيف C₁·V₁ = C₂·V₂ (اترك خانة واحدة فارغة)</h4>
        <div class="grid">
          <div><label for="dil-c1">C₁ (mol/L)</label><input id="dil-c1" type="number" step="any" value="0.1" dir="ltr" /></div>
          <div><label for="dil-v1">V₁ (mL)</label><input id="dil-v1" type="number" step="any" value="10" dir="ltr" /></div>
          <div><label for="dil-c2">C₂ (mol/L)</label><input id="dil-c2" type="number" step="any" value="0.02" dir="ltr" /></div>
          <div><label for="dil-v2">V₂ (mL)</label><input id="dil-v2" type="number" step="any" value="" dir="ltr" /></div>
        </div>
        <button class="btn primary" id="dil-run" type="button">احسب القيمة الناقصة</button>
        <div class="result-box" id="dil-result" dir="ltr"></div>
      </div>

      <div class="card" id="chem-table">
        <h3>③ جدول التقدم (Tableau d'avancement)</h3>
        <div class="grid">
          <div>
            <label for="adv-eq">المعادلة (استعمل ->)</label>
            <input id="adv-eq" type="text" value="N2 + 3H2 -> 2NH3" dir="ltr" />
          </div>
          <div>
            <label for="adv-init">المولات الابتدائية للمتفاعلات (مفصولة بفاصلة)</label>
            <input id="adv-init" type="text" value="1, 3" dir="ltr" />
          </div>
        </div>
        <button class="btn primary" id="adv-run" type="button">أنشئ جدول التقدم</button>
        <div class="result-box" id="adv-summary" dir="ltr"></div>
        <div id="adv-table-wrap"></div>
      </div>

      <div class="card" id="chem-ph">
        <h3>④ الأحماض والقواعد و pH</h3>
        <div class="grid">
          <div><label for="ph-ca">حمض قوي: C (mol/L)</label><input id="ph-ca" type="number" step="any" value="0.01" dir="ltr" /></div>
          <div><label for="ph-cb">قاعدة قوية: C (mol/L)</label><input id="ph-cb" type="number" step="any" value="0.01" dir="ltr" /></div>
        </div>
        <button class="btn primary" id="ph-strong-run" type="button">احسب pH</button>
        <div class="result-box" id="ph-strong-result" dir="ltr"></div>

        <h4>Henderson-Hasselbalch : pH = pKa + log([A⁻]/[AH])</h4>
        <div class="grid">
          <div><label for="hh-pka">pKa</label><input id="hh-pka" type="number" step="any" value="4.75" dir="ltr" /></div>
          <div><label for="hh-acid">[AH] (mol/L)</label><input id="hh-acid" type="number" step="any" value="0.1" dir="ltr" /></div>
          <div><label for="hh-base">[A⁻] (mol/L)</label><input id="hh-base" type="number" step="any" value="0.1" dir="ltr" /></div>
        </div>
        <button class="btn primary" id="hh-run" type="button">احسب pH</button>
        <div class="result-box" id="hh-result" dir="ltr"></div>

        <h4>نقطة التكافؤ Cₐ·Vₐ = C_b·V_b (اترك خانة واحدة فارغة)</h4>
        <div class="grid">
          <div><label for="eq-ca">Cₐ (mol/L)</label><input id="eq-ca" type="number" step="any" value="0.1" dir="ltr" /></div>
          <div><label for="eq-va">Vₐ (mL)</label><input id="eq-va" type="number" step="any" value="20" dir="ltr" /></div>
          <div><label for="eq-cb">C_b (mol/L)</label><input id="eq-cb" type="number" step="any" value="0.2" dir="ltr" /></div>
          <div><label for="eq-vb">V_b (mL)</label><input id="eq-vb" type="number" step="any" value="" dir="ltr" /></div>
        </div>
        <button class="btn primary" id="eq-run" type="button">احسب القيمة الناقصة</button>
        <div class="result-box" id="eq-result" dir="ltr"></div>
      </div>

      <div class="card" id="chem-electro">
        <h3>⑤ فاراداي وجهد نيرنست</h3>
        <h4>التحليل الكهربائي: Q = I·t ; n = Q/(z·F) ; m = n·M</h4>
        <div class="grid">
          <div><label for="far-i">I (A)</label><input id="far-i" type="number" step="any" value="2" dir="ltr" /></div>
          <div><label for="far-t">t (s)</label><input id="far-t" type="number" step="any" value="9650" dir="ltr" /></div>
          <div><label for="far-z">z (عدد الإلكترونات)</label><input id="far-z" type="number" step="any" value="1" dir="ltr" /></div>
          <div><label for="far-m">M (g/mol)</label><input id="far-m" type="number" step="any" value="63.5" dir="ltr" /></div>
        </div>
        <button class="btn primary" id="far-run" type="button">احسب فاراداي</button>
        <div class="result-box" id="far-result" dir="ltr"></div>

        <h4>نيرنست : E = E⁰ - (R·T/(n·F))·ln Q</h4>
        <div class="grid">
          <div><label for="ner-e0">E⁰ (V)</label><input id="ner-e0" type="number" step="any" value="1.1" dir="ltr" /></div>
          <div><label for="ner-n">n</label><input id="ner-n" type="number" step="any" value="2" dir="ltr" /></div>
          <div><label for="ner-q">Q</label><input id="ner-q" type="number" step="any" value="1" dir="ltr" /></div>
        </div>
        <button class="btn primary" id="ner-run" type="button">احسب E</button>
        <div class="result-box" id="ner-result" dir="ltr"></div>
      </div>
    `;

    const txt = function (id) {
      return document.getElementById(id).value;
    };
    const val = function (id) {
      return Number(document.getElementById(id).value);
    };

    document.getElementById("chem-mass-run").addEventListener("click", function () {
      const out = document.getElementById("chem-mass-result");
      try {
        const d = molarMassDetail(txt("chem-formula"));
        const breakdown = Object.keys(d.counts).map(function (el) {
          return d.counts[el] + " × " + ATOMIC_MASSES[el] + " (" + el + ")";
        }).join(" + ");
        out.textContent =
          "M(" + d.formula + ") = " + breakdown + "\n= " + r4(d.mass) + " g/mol";
      } catch (err) {
        out.textContent = "خطأ: " + err.message;
      }
    });

    document.getElementById("sol-run").addEventListener("click", function () {
      const out = document.getElementById("sol-result");
      try {
        const r = solutionPrep({ C: val("sol-c"), M: val("sol-m"), V: val("sol-v") });
        out.textContent = "m = C·M·V = " + r4(r.mass) + " g";
      } catch (err) {
        out.textContent = "خطأ: " + err.message;
      }
    });

    document.getElementById("dil-run").addEventListener("click", function () {
      const out = document.getElementById("dil-result");
      try {
        const r = dilution({
          C1: optNum("dil-c1"), V1: optNum("dil-v1"),
          C2: optNum("dil-c2"), V2: optNum("dil-v2"),
        });
        out.textContent =
          "C₁ = " + r4(r.C1) + " ; V₁ = " + r4(r.V1) + "\n" +
          "C₂ = " + r4(r.C2) + " ; V₂ = " + r4(r.V2) + "\n" +
          "القيمة المحسوبة : " + r.solved;
      } catch (err) {
        out.textContent = "خطأ: " + err.message;
      }
    });

    document.getElementById("adv-run").addEventListener("click", function () {
      const out = document.getElementById("adv-summary");
      const wrap = document.getElementById("adv-table-wrap");
      try {
        const initial = txt("adv-init").split(/[,،;\s]+/).filter(Boolean).map(Number);
        const res = advancementTable({ equation: txt("adv-eq"), initialMoles: initial });
        out.textContent =
          "x_max = " + r4(res.xmax) + " mol ; المتفاعل المحدود : " + res.limiting;
        const rowsHtml = res.rows.map(function (row) {
          const cls = row.type === "reactant" ? "row-reactant" : "row-product";
          const typeLabel = row.type === "reactant" ? "متفاعل" : "ناتج";
          return (
            '<tr class="' + cls + '"><td>' + typeLabel + "</td><td>" + esc(row.formula) + "</td><td>" + row.coeff + "</td><td>" +
            r4(row.initial) + "</td><td>" + (row.change > 0 ? "+" : "") + r4(row.change) +
            "</td><td>" + r4(row.final) + "</td></tr>"
          );
        }).join("");
        wrap.innerHTML =
          '<table class="data-table advance-table"><thead><tr>' +
          "<th>النوع</th><th>المتفاعل/الناتج</th><th>المعامل</th><th>n₀ (mol)</th><th>التغير</th><th>n_f (mol)</th></tr></thead><tbody>" +
          rowsHtml +
          "</tbody></table>";
      } catch (err) {
        out.textContent = "خطأ: " + err.message;
        wrap.innerHTML = "";
      }
    });

    document.getElementById("ph-strong-run").addEventListener("click", function () {
      const out = document.getElementById("ph-strong-result");
      try {
        const a = phStrongAcid(val("ph-ca"));
        const b = phStrongBase(val("ph-cb"));
        out.textContent = "حمض قوي pH = -log C = " + r4(a) + "\nقاعدة قوية pH = 14 + log C = " + r4(b);
      } catch (err) {
        out.textContent = "خطأ: " + err.message;
      }
    });

    document.getElementById("hh-run").addEventListener("click", function () {
      const out = document.getElementById("hh-result");
      try {
        const ph = henderson({ pKa: val("hh-pka"), acid: val("hh-acid"), base: val("hh-base") });
        out.textContent = "pH = " + r4(ph);
      } catch (err) {
        out.textContent = "خطأ: " + err.message;
      }
    });

    document.getElementById("eq-run").addEventListener("click", function () {
      const out = document.getElementById("eq-result");
      try {
        const r = equivalence({
          Ca: optNum("eq-ca"), Va: optNum("eq-va"),
          Cb: optNum("eq-cb"), Vb: optNum("eq-vb"),
        });
        out.textContent =
          "Cₐ = " + r4(r.Ca) + " ; Vₐ = " + r4(r.Va) + "\n" +
          "C_b = " + r4(r.Cb) + " ; V_b = " + r4(r.Vb) + "\n" +
          "القيمة المحسوبة : " + r.solved;
      } catch (err) {
        out.textContent = "خطأ: " + err.message;
      }
    });

    document.getElementById("far-run").addEventListener("click", function () {
      const out = document.getElementById("far-result");
      try {
        const r = faraday({ I: val("far-i"), t: val("far-t"), z: val("far-z"), M: val("far-m") });
        out.textContent =
          "Q = I·t = " + r4(r.Q) + " C\n" +
          "n = Q/(z·F) = " + r4(r.n) + " mol\n" +
          "m = n·M = " + r4(r.m) + " g";
      } catch (err) {
        out.textContent = "خطأ: " + err.message;
      }
    });

    document.getElementById("ner-run").addEventListener("click", function () {
      const out = document.getElementById("ner-result");
      try {
        const r = nernst({ E0: val("ner-e0"), n: val("ner-n"), Q: val("ner-q") });
        out.textContent = "E = " + r4(r.E) + " V";
      } catch (err) {
        out.textContent = "خطأ: " + err.message;
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildChemPanel);
  } else {
    buildChemPanel();
  }
})(typeof window !== "undefined" ? window : globalThis);
