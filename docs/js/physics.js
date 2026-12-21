// bacforge — Physics Interactive Lab (RC/RL, RLC, waves, nuclear, projectile)
(function (root) {
  const LN2 = Math.LN2;
  const H_PLANCK = 6.62607015e-34;
  const C_LIGHT = 3e8;
  const EV_J = 1.602176634e-19;
  const MEV_PER_U = 931.494;

  function r4(v) {
    if (!Number.isFinite(v)) return String(v);
    const n = Number(v.toFixed(4));
    return Object.is(n, -0) ? 0 : n;
  }

  function requirePositive(name, value) {
    if (!Number.isFinite(value) || value <= 0) throw new Error("Valeur invalide pour " + name);
  }

  // ---------- Pure calculation helpers ----------

  // Dipôle RC : R (Ω), C (F), E (V)
  function rc(o) {
    const R = Number(o.R);
    const C = Number(o.C);
    const E = Number(o.E);
    requirePositive("R", R);
    requirePositive("C", C);
    if (!Number.isFinite(E)) throw new Error("Valeur invalide pour E");
    const tau = R * C;
    return {
      tau: tau,
      fiveTau: 5 * tau,
      iMax: E / R,
      eFinal: 0.5 * C * E * E,
      uC: "u_C(t) = E·(1 - e^(-t/τ))",
      i: "i(t) = (E/R)·e^(-t/τ)",
      charge: function (t) {
        return E * (1 - Math.exp(-t / tau));
      },
      current: function (t) {
        return (E / R) * Math.exp(-t / tau);
      },
    };
  }

  // Dipôle RL : R (Ω), L (H), E (V)
  function rl(o) {
    const R = Number(o.R);
    const L = Number(o.L);
    const E = Number(o.E);
    requirePositive("R", R);
    requirePositive("L", L);
    if (!Number.isFinite(E)) throw new Error("Valeur invalide pour E");
    const tau = L / R;
    const iMax = E / R;
    return {
      tau: tau,
      fiveTau: 5 * tau,
      iMax: iMax,
      eFinal: 0.5 * L * iMax * iMax,
      i: "i(t) = (E/R)·(1 - e^(-t/τ))",
      uL: "u_L(t) = E·e^(-t/τ)",
      current: function (t) {
        return iMax * (1 - Math.exp(-t / tau));
      },
      voltageL: function (t) {
        return E * Math.exp(-t / tau);
      },
    };
  }

  // Circuit RLC série : R (Ω), L (H), C (F)
  function rlc(o) {
    const R = Number(o.R);
    const L = Number(o.L);
    const C = Number(o.C);
    requirePositive("R", R);
    requirePositive("L", L);
    requirePositive("C", C);
    const omega0 = 1 / Math.sqrt(L * C);
    const f0 = omega0 / (2 * Math.PI);
    const Q = (1 / R) * Math.sqrt(L / C);
    const bandwidthRad = R / L;
    const bandwidthHz = bandwidthRad / (2 * Math.PI);
    return {
      omega0: omega0,
      f0: f0,
      Q: Q,
      bandwidthRad: bandwidthRad,
      bandwidthHz: bandwidthHz,
    };
  }

  // Impédance à la fréquence f : R (Ω), L (H), C (F), f (Hz), E (V, défaut 1)
  function rlcImpedance(o) {
    const R = Number(o.R);
    const L = Number(o.L);
    const C = Number(o.C);
    const f = Number(o.f);
    const E = o.E === undefined ? 1 : Number(o.E);
    requirePositive("R", R);
    requirePositive("L", L);
    requirePositive("C", C);
    requirePositive("f", f);
    const omega = 2 * Math.PI * f;
    const XL = L * omega;
    const XC = 1 / (C * omega);
    const Z = Math.hypot(R, XL - XC);
    const phi = Math.atan2(XL - XC, R);
    return {
      omega: omega,
      XL: XL,
      XC: XC,
      Z: Z,
      phi: phi,
      phiDeg: (phi * 180) / Math.PI,
      I: E / Z,
    };
  }

  function resonanceCurve(R, L, C, fMin, fMax, points) {
    points = points || 120;
    const out = [];
    for (let i = 0; i <= points; i++) {
      const f = fMin + ((fMax - fMin) * i) / points;
      out.push({ f: f, I: rlcImpedance({ R: R, L: L, C: C, f: f }).I });
    }
    return out;
  }

  // Onde mécanique progressive : v (m/s), f (Hz), d (m)
  function mechanicalWave(o) {
    const v = Number(o.v);
    const f = Number(o.f);
    const d = Number(o.d);
    requirePositive("v", v);
    requirePositive("f", f);
    if (!Number.isFinite(d) || d < 0) throw new Error("Valeur invalide pour d");
    const T = 1 / f;
    const lambda = v / f;
    const tau = d / v;
    const phaseDiff = (2 * Math.PI * d) / lambda;
    const ratio = d / lambda;
    const frac = ratio - Math.round(ratio);
    let state;
    if (Math.abs(frac) < 1e-6) state = "en phase";
    else if (Math.abs(Math.abs(frac) - 0.5) < 1e-6) state = "en opposition de phase";
    else state = "déphasage quelconque";
    return {
      T: T,
      lambda: lambda,
      tau: tau,
      phaseDiff: phaseDiff,
      ratio: ratio,
      state: state,
    };
  }

  // Décroissance radioactive : halfLife (s), N0, t (s)
  function nuclear(o) {
    const halfLife = Number(o.halfLife);
    const N0 = Number(o.N0);
    const t = Number(o.t);
    requirePositive("T½", halfLife);
    requirePositive("N0", N0);
    if (!Number.isFinite(t) || t < 0) throw new Error("Valeur invalide pour t");
    const lambda = LN2 / halfLife;
    const N = N0 * Math.exp(-lambda * t);
    return {
      lambda: lambda,
      N: N,
      A: lambda * N,
      remainingPercent: (N / N0) * 100,
      decay: function (x) {
        return N0 * Math.exp(-lambda * x);
      },
    };
  }

  // Énergie de liaison : défaut de masse en u -> MeV
  function bindingEnergy(massDefectU) {
    const dm = Number(massDefectU);
    if (!Number.isFinite(dm)) throw new Error("Valeur invalide pour Δm");
    return dm * MEV_PER_U;
  }

  // Énergie d'un photon : lambdaNm (nm) -> J et eV
  function photonEnergy(lambdaNm) {
    const lambda = Number(lambdaNm) * 1e-9;
    requirePositive("λ", lambda);
    const joules = (H_PLANCK * C_LIGHT) / lambda;
    return { joules: joules, eV: joules / EV_J };
  }

  // Mouvement d'un projectile : v0 (m/s), alphaDeg (°), y0 (m), g (m/s²)
  function projectile(o) {
    const v0 = Number(o.v0);
    const alphaDeg = Number(o.alphaDeg);
    const y0 = o.y0 === undefined ? 0 : Number(o.y0);
    const g = o.g === undefined ? 9.81 : Number(o.g);
    requirePositive("v0", v0);
    requirePositive("g", g);
    if (!Number.isFinite(alphaDeg)) throw new Error("Valeur invalide pour α");
    if (!Number.isFinite(y0)) throw new Error("Valeur invalide pour y₀");
    const alpha = (alphaDeg * Math.PI) / 180;
    const vx = v0 * Math.cos(alpha);
    const vy = v0 * Math.sin(alpha);
    if (vx <= 1e-12) throw new Error("α doit être strictement inférieur à 90°");
    const disc = vy * vy + 2 * g * y0;
    const flightTime = (vy + Math.sqrt(Math.max(0, disc))) / g;
    const maxHeight = vy > 0 ? y0 + (vy * vy) / (2 * g) : y0;
    const range = vx * flightTime;
    const y = function (x) {
      return y0 + Math.tan(alpha) * x - (g * x * x) / (2 * vx * vx);
    };
    return {
      vx: vx,
      vy: vy,
      flightTime: flightTime,
      maxHeight: maxHeight,
      range: range,
      alphaRad: alpha,
      equation: "y(x) = " + r4(y0) + " + " + r4(Math.tan(alpha)) + "·x - " + r4(g / (2 * vx * vx)) + "·x²",
      y: y,
    };
  }

  root.PhysicsLab = {
    rc: rc,
    rl: rl,
    rlc: rlc,
    rlcImpedance: rlcImpedance,
    resonanceCurve: resonanceCurve,
    mechanicalWave: mechanicalWave,
    nuclear: nuclear,
    bindingEnergy: bindingEnergy,
    photonEnergy: photonEnergy,
    projectile: projectile,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = root.PhysicsLab;

  // ---------- UI ----------
  if (typeof document === "undefined") return;

  function buildPhysicsPanel() {
    const panel = document.getElementById("panel-physics");
    if (!panel || panel.dataset.built === "1") return;
    panel.dataset.built = "1";
    panel.innerHTML = `
      <div class="card">
        <h2>⚡ مختبر الفيزياء</h2>
        <p class="muted">حسابات الكهرباء والموجات والنووي وحركة القذيفة، مع منحنيات SVG مباشرة.</p>
      </div>

      <div class="card" id="phys-dipole">
        <h3>① ثنائي القطب RC / RL</h3>
        <div class="grid">
          <div>
            <label for="dip-type">النوع</label>
            <select id="dip-type">
              <option value="rc">RC (مكثف)</option>
              <option value="rl">RL (وشيعة)</option>
            </select>
          </div>
          <div><label for="dip-r">R (Ω)</label><input id="dip-r" type="number" step="any" value="1000" dir="ltr" /></div>
          <div><label for="dip-c">C (µF)</label><input id="dip-c" type="number" step="any" value="1000" dir="ltr" /></div>
          <div><label for="dip-l">L (mH)</label><input id="dip-l" type="number" step="any" value="100" dir="ltr" /></div>
          <div><label for="dip-e">E (V)</label><input id="dip-e" type="number" step="any" value="10" dir="ltr" /></div>
        </div>
        <button class="btn primary" id="dip-run" type="button">احسب وارسم</button>
        <div class="result-box" id="dip-result" dir="ltr"></div>
        <div class="plot-box" id="dip-plot"></div>
      </div>

      <div class="card" id="phys-rlc">
        <h3>② دارة RLC المتوالية والرنين</h3>
        <div class="grid">
          <div><label for="rlc-r">R (Ω)</label><input id="rlc-r" type="number" step="any" value="20" dir="ltr" /></div>
          <div><label for="rlc-l">L (mH)</label><input id="rlc-l" type="number" step="any" value="100" dir="ltr" /></div>
          <div><label for="rlc-c">C (µF)</label><input id="rlc-c" type="number" step="any" value="1" dir="ltr" /></div>
          <div><label for="rlc-f">f (Hz)</label><input id="rlc-f" type="number" step="any" value="503.3" dir="ltr" /></div>
        </div>
        <button class="btn primary" id="rlc-run" type="button">احسب وارسم</button>
        <div class="result-box" id="rlc-result" dir="ltr"></div>
        <div class="plot-box" id="rlc-plot"></div>
      </div>

      <div class="card" id="phys-waves">
        <h3>③ الموجات الميكانيكية والفيزياء النووية</h3>
        <div class="grid">
          <div><label for="wav-v">v (m/s)</label><input id="wav-v" type="number" step="any" value="340" dir="ltr" /></div>
          <div><label for="wav-f">f (Hz)</label><input id="wav-f" type="number" step="any" value="170" dir="ltr" /></div>
          <div><label for="wav-d">d (m)</label><input id="wav-d" type="number" step="any" value="1" dir="ltr" /></div>
        </div>
        <button class="btn primary" id="wav-run" type="button">احسب الموجة</button>
        <div class="result-box" id="wav-result" dir="ltr"></div>

        <h4>التناقص الإشعاعي</h4>
        <div class="grid">
          <div><label for="nuc-t">T½ (s)</label><input id="nuc-t" type="number" step="any" value="10" dir="ltr" /></div>
          <div><label for="nuc-n0">N₀</label><input id="nuc-n0" type="number" step="any" value="1000" dir="ltr" /></div>
          <div><label for="nuc-time">t (s)</label><input id="nuc-time" type="number" step="any" value="20" dir="ltr" /></div>
        </div>
        <button class="btn primary" id="nuc-run" type="button">احسب وارسم</button>
        <div class="result-box" id="nuc-result" dir="ltr"></div>
        <div class="plot-box" id="nuc-plot"></div>

        <h4>طاقة الربط وطاقة الفوتون</h4>
        <div class="grid">
          <div><label for="nuc-dm">Δm (u)</label><input id="nuc-dm" type="number" step="any" value="0.0304" dir="ltr" /></div>
          <div><label for="nuc-lambda">λ (nm)</label><input id="nuc-lambda" type="number" step="any" value="500" dir="ltr" /></div>
        </div>
        <button class="btn primary" id="energy-run" type="button">احسب الطاقات</button>
        <div class="result-box" id="energy-result" dir="ltr"></div>
      </div>

      <div class="card" id="phys-proj">
        <h3>④ حركة القذيفة</h3>
        <div class="grid">
          <div><label for="prj-v0">v₀ (m/s)</label><input id="prj-v0" type="number" step="any" value="20" dir="ltr" /></div>
          <div><label for="prj-alpha">α (°)</label><input id="prj-alpha" type="number" step="any" value="45" dir="ltr" /></div>
          <div><label for="prj-y0">y₀ (m)</label><input id="prj-y0" type="number" step="any" value="0" dir="ltr" /></div>
          <div><label for="prj-g">g (m/s²)</label><input id="prj-g" type="number" step="any" value="9.81" dir="ltr" /></div>
        </div>
        <button class="btn primary" id="prj-run" type="button">احسب وارسم</button>
        <div class="result-box" id="prj-result" dir="ltr"></div>
        <div class="plot-box" id="prj-plot"></div>
      </div>
    `;

    const val = function (id) {
      return Number(document.getElementById(id).value);
    };

    document.getElementById("dip-run").addEventListener("click", function () {
      const out = document.getElementById("dip-result");
      const plotBox = document.getElementById("dip-plot");
      try {
        const type = document.getElementById("dip-type").value;
        const R = val("dip-r");
        const E = val("dip-e");
        const lines = [];
        let curveA;
        let curveB;
        let labelA;
        let labelB;
        let tau;
        if (type === "rc") {
          const res = rc({ R: R, C: val("dip-c") * 1e-6, E: E });
          tau = res.tau;
          lines.push("τ = R·C = " + r4(res.tau) + " s");
          lines.push("5τ = " + r4(res.fiveTau) + " s");
          lines.push("I_max = E/R = " + r4(res.iMax) + " A");
          lines.push("E_c = ½·C·E² = " + r4(res.eFinal) + " J");
          lines.push(res.uC);
          lines.push(res.i);
          curveA = res.charge;
          curveB = function (t) { return R * res.current(t); };
          labelA = "u_C(t) [V]";
          labelB = "R·i(t) [V]";
        } else {
          const res = rl({ R: R, L: val("dip-l") * 1e-3, E: E });
          tau = res.tau;
          lines.push("τ = L/R = " + r4(res.tau) + " s");
          lines.push("5τ = " + r4(res.fiveTau) + " s");
          lines.push("I_max = E/R = " + r4(res.iMax) + " A");
          lines.push("E_m = ½·L·I² = " + r4(res.eFinal) + " J");
          lines.push(res.i);
          lines.push(res.uL);
          curveA = function (t) { return R * res.current(t); };
          curveB = res.voltageL;
          labelA = "R·i(t) [V]";
          labelB = "u_L(t) [V]";
        }
        out.textContent = lines.join("\n");
        plotBox.innerHTML = root.MathPlot.plot(
          [
            { fn: curveA, color: "#38bdf8", label: labelA },
            { fn: curveB, color: "#f59e0b", label: labelB },
          ],
          { xMin: 0, xMax: 5 * tau, yMin: 0, yMax: E * 1.08, title: type.toUpperCase() + " : charge" }
        );
      } catch (err) {
        out.textContent = "خطأ: " + err.message;
        plotBox.innerHTML = "";
      }
    });

    document.getElementById("rlc-run").addEventListener("click", function () {
      const out = document.getElementById("rlc-result");
      const plotBox = document.getElementById("rlc-plot");
      try {
        const R = val("rlc-r");
        const L = val("rlc-l") * 1e-3;
        const C = val("rlc-c") * 1e-6;
        const f = val("rlc-f");
        const base = rlc({ R: R, L: L, C: C });
        const imp = rlcImpedance({ R: R, L: L, C: C, f: f });
        out.textContent = [
          "ω₀ = 1/√(L·C) = " + r4(base.omega0) + " rad/s",
          "f₀ = ω₀/2π = " + r4(base.f0) + " Hz",
          "Q = (1/R)·√(L/C) = " + r4(base.Q),
          "Δω = R/L = " + r4(base.bandwidthRad) + " rad/s",
          "Δf = R/(2π·L) = " + r4(base.bandwidthHz) + " Hz",
          "--- عند f = " + r4(f) + " Hz ---",
          "Z = √(R² + (Lω - 1/(Cω))²) = " + r4(imp.Z) + " Ω",
          "φ = " + r4(imp.phi) + " rad = " + r4(imp.phiDeg) + "°",
          "I (من أجل E = 1 V) = " + r4(imp.I) + " A",
        ].join("\n");
        plotBox.innerHTML = root.MathPlot.plot(
          [{
            fn: function (x) { return 1 / rlcImpedance({ R: R, L: L, C: C, f: x }).Z; },
            color: "#22c55e",
            label: "I(f) pour E = 1 V",
          }],
          { xMin: base.f0 / 4, xMax: base.f0 * 4, yMin: 0, title: "Courbe de résonance" }
        );
      } catch (err) {
        out.textContent = "خطأ: " + err.message;
        plotBox.innerHTML = "";
      }
    });

    document.getElementById("wav-run").addEventListener("click", function () {
      const out = document.getElementById("wav-result");
      try {
        const res = mechanicalWave({ v: val("wav-v"), f: val("wav-f"), d: val("wav-d") });
        out.textContent = [
          "T = 1/f = " + r4(res.T) + " s",
          "λ = v/f = " + r4(res.lambda) + " m",
          "τ = d/v = " + r4(res.tau) + " s",
          "Δφ = 2π·d/λ = " + r4(res.phaseDiff) + " rad",
          "d/λ = " + r4(res.ratio),
          "حالة الاهتزاز : " + res.state,
        ].join("\n");
      } catch (err) {
        out.textContent = "خطأ: " + err.message;
      }
    });

    document.getElementById("nuc-run").addEventListener("click", function () {
      const out = document.getElementById("nuc-result");
      const plotBox = document.getElementById("nuc-plot");
      try {
        const halfLife = val("nuc-t");
        const res = nuclear({ halfLife: halfLife, N0: val("nuc-n0"), t: val("nuc-time") });
        out.textContent = [
          "λ = ln2/T½ = " + r4(res.lambda) + " s⁻¹",
          "N(t) = N₀·e^(-λt) = " + r4(res.N),
          "A(t) = λ·N(t) = " + r4(res.A) + " Bq",
          "النسبة المتبقية = " + r4(res.remainingPercent) + " %",
        ].join("\n");
        const xMax = Math.max(5 * halfLife, val("nuc-time") * 1.2);
        plotBox.innerHTML = root.MathPlot.plot(
          [{ fn: res.decay, color: "#f59e0b", label: "N(t)" }],
          { xMin: 0, xMax: xMax, yMin: 0, title: "Décroissance radioactive" }
        );
      } catch (err) {
        out.textContent = "خطأ: " + err.message;
        plotBox.innerHTML = "";
      }
    });

    document.getElementById("energy-run").addEventListener("click", function () {
      const out = document.getElementById("energy-result");
      try {
        const mev = bindingEnergy(val("nuc-dm"));
        const ph = photonEnergy(val("nuc-lambda"));
        out.textContent = [
          "E_liaison = Δm × 931.494 = " + r4(mev) + " MeV",
          "E_photon = h·c/λ = " + Number(ph.joules.toExponential(4)) + " J",
          "          = " + r4(ph.eV) + " eV",
        ].join("\n");
      } catch (err) {
        out.textContent = "خطأ: " + err.message;
      }
    });

    document.getElementById("prj-run").addEventListener("click", function () {
      const out = document.getElementById("prj-result");
      const plotBox = document.getElementById("prj-plot");
      try {
        const res = projectile({
          v0: val("prj-v0"),
          alphaDeg: val("prj-alpha"),
          y0: val("prj-y0"),
          g: val("prj-g"),
        });
        out.textContent = [
          "v_x = v₀·cos α = " + r4(res.vx) + " m/s",
          "v_y = v₀·sin α = " + r4(res.vy) + " m/s",
          "مدة الطيران T = " + r4(res.flightTime) + " s",
          "الارتفاع الأقصى H = " + r4(res.maxHeight) + " m",
          "المدى الأقصى x = " + r4(res.range) + " m",
          "المعادلة : " + res.equation,
        ].join("\n");
        plotBox.innerHTML = root.MathPlot.plot(
          [{ fn: res.y, color: "#38bdf8", label: "Trajectoire y(x)" }],
          {
            xMin: 0,
            xMax: res.range,
            yMin: 0,
            yMax: res.maxHeight * 1.15 + 0.1,
            title: "Trajectoire du projectile",
          }
        );
      } catch (err) {
        out.textContent = "خطأ: " + err.message;
        plotBox.innerHTML = "";
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildPhysicsPanel);
  } else {
    buildPhysicsPanel();
  }
})(typeof window !== "undefined" ? window : globalThis);
