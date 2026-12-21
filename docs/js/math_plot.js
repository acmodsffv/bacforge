// bacforge — Responsive SVG Function Plotter (zero dependencies)
(function (root) {
  const PALETTE = ["#38bdf8", "#22c55e", "#f59e0b", "#ef4444", "#a78bfa", "#ec4899"];

  function isFiniteNum(v) {
    return typeof v === "number" && Number.isFinite(v);
  }

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Pick a "nice" tick step (1, 2, 5, 10, ...) for a given span.
  function niceStep(span, target) {
    if (!(span > 0)) return 1;
    const raw = span / Math.max(1, target);
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    let step;
    if (norm <= 1) step = 1;
    else if (norm <= 2) step = 2;
    else if (norm <= 5) step = 5;
    else step = 10;
    return step * mag;
  }

  function ticksFor(min, max, target) {
    const step = niceStep(max - min, target);
    const start = Math.ceil(min / step - 1e-9) * step;
    const out = [];
    for (let v = start; v <= max + step * 1e-9; v += step) {
      const val = Math.abs(v) < step * 1e-9 ? 0 : Number(v.toFixed(10));
      out.push(val);
    }
    return out;
  }

  function fmtTick(v) {
    if (Number.isInteger(v)) return String(v);
    return String(Number(v.toFixed(3)));
  }

  function makeFn(curve, evalFn) {
    if (curve && typeof curve.fn === "function") return curve.fn;
    if (curve && typeof curve.expr === "string") {
      const ev = evalFn || (root.MathEval ? new root.MathEval() : null);
      if (!ev) throw new Error("MathEval is required for expression curves");
      return function (x) {
        return ev.evaluate(curve.expr, x);
      };
    }
    throw new Error("Curve needs fn or expr");
  }

  function autoRange(fns, xMin, xMax, samples) {
    let yMin = Infinity;
    let yMax = -Infinity;
    for (const fn of fns) {
      for (let i = 0; i <= samples; i++) {
        const x = xMin + ((xMax - xMin) * i) / samples;
        let y;
        try {
          y = fn(x);
        } catch (e) {
          continue;
        }
        if (isFiniteNum(y)) {
          if (y < yMin) yMin = y;
          if (y > yMax) yMax = y;
        }
      }
    }
    if (!Number.isFinite(yMin) || !Number.isFinite(yMax)) return [-5, 5];
    if (yMax - yMin < 1e-9) {
      yMin -= 1;
      yMax += 1;
    }
    const pad = (yMax - yMin) * 0.08;
    return [yMin - pad, yMax + pad];
  }

  /**
   * Build an SVG plot string.
   * curves: [{ fn: (x)=>y, color?, label? } | { expr: "x^2", color?, label? }]
   * opts: { width, height, xMin, xMax, yMin, yMax, title }
   */
  function plot(curves, opts) {
    opts = opts || {};
    curves = curves || [];
    const width = opts.width || 640;
    const height = opts.height || 380;
    const padL = 46;
    const padR = 14;
    const padT = 16;
    const padB = 30;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const xMin = opts.xMin !== undefined ? opts.xMin : -5;
    const xMax = opts.xMax !== undefined ? opts.xMax : 5;
    const fns = curves.map(function (c) {
      return makeFn(c);
    });
    let yMin = opts.yMin;
    let yMax = opts.yMax;
    if (yMin === undefined || yMax === undefined) {
      const auto = autoRange(fns, xMin, xMax, 200);
      if (yMin === undefined) yMin = auto[0];
      if (yMax === undefined) yMax = auto[1];
    }
    if (yMax - yMin < 1e-12) {
      yMax += 1;
      yMin -= 1;
    }

    const sx = function (x) {
      return padL + ((x - xMin) / (xMax - xMin)) * plotW;
    };
    const sy = function (y) {
      return padT + ((yMax - y) / (yMax - yMin)) * plotH;
    };
    const parts = [];
    parts.push(
      '<svg class="plot-svg" viewBox="0 0 ' + width + " " + height +
      '" role="img" aria-label="' + esc(opts.title || "graphique") +
      '" xmlns="http://www.w3.org/2000/svg">'
    );

    // Gridlines and tick labels
    const xTicks = ticksFor(xMin, xMax, Math.max(4, Math.round(plotW / 70)));
    const yTicks = ticksFor(yMin, yMax, Math.max(4, Math.round(plotH / 55)));
    for (const xv of xTicks) {
      const px = sx(xv).toFixed(2);
      parts.push(
        '<line class="grid" x1="' + px + '" y1="' + padT + '" x2="' + px + '" y2="' + (padT + plotH) +
        '" stroke="var(--border,#2a3763)" stroke-width="1" stroke-opacity="0.55"/>'
      );
      parts.push(
        '<text x="' + px + '" y="' + (padT + plotH + 16) +
        '" text-anchor="middle" font-size="10" fill="var(--muted,#9aa7cc)">' + fmtTick(xv) + "</text>"
      );
    }
    for (const yv of yTicks) {
      const py = sy(yv).toFixed(2);
      parts.push(
        '<line class="grid" x1="' + padL + '" y1="' + py + '" x2="' + (padL + plotW) + '" y2="' + py +
        '" stroke="var(--border,#2a3763)" stroke-width="1" stroke-opacity="0.55"/>'
      );
      parts.push(
        '<text x="' + (padL - 6) + '" y="' + py +
        '" text-anchor="end" dominant-baseline="middle" font-size="10" fill="var(--muted,#9aa7cc)">' + fmtTick(yv) + "</text>"
      );
    }

    // Axes (x = 0 and y = 0) when visible
    if (xMin <= 0 && xMax >= 0) {
      const px0 = sx(0).toFixed(2);
      parts.push(
        '<line class="axis" x1="' + px0 + '" y1="' + padT + '" x2="' + px0 + '" y2="' + (padT + plotH) +
        '" stroke="var(--muted,#9aa7cc)" stroke-width="1.4"/>'
      );
    }
    if (yMin <= 0 && yMax >= 0) {
      const py0 = sy(0).toFixed(2);
      parts.push(
        '<line class="axis" x1="' + padL + '" y1="' + py0 + '" x2="' + (padL + plotW) + '" y2="' + py0 +
        '" stroke="var(--muted,#9aa7cc)" stroke-width="1.4"/>'
      );
    }

    // Curves
    curves.forEach(function (curve, idx) {
      const color = curve.color || PALETTE[idx % PALETTE.length];
      const fn = fns[idx];
      const steps = 240;
      let d = "";
      let pen = false;
      for (let i = 0; i <= steps; i++) {
        const x = xMin + ((xMax - xMin) * i) / steps;
        let y;
        try {
          y = fn(x);
        } catch (e) {
          y = NaN;
        }
        if (!isFiniteNum(y)) {
          pen = false;
          continue;
        }
        const py = sy(y);
        if (py < padT - plotH * 4 || py > padT + plotH * 5) {
          pen = false;
          continue;
        }
        d += (pen ? "L" : "M") + sx(x).toFixed(2) + " " + py.toFixed(2) + " ";
        pen = true;
      }
      if (d) {
        parts.push(
          '<path class="curve" data-index="' + idx + '" d="' + d.trim() +
          '" fill="none" stroke="' + color + '" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>'
        );
      }
    });

    // Simple legend for multiple curves
    const labeled = curves.filter(function (c) {
      return c.label;
    });
    if (labeled.length > 0) {
      let lx = padL + 8;
      curves.forEach(function (curve, idx) {
        if (!curve.label) return;
        const color = curve.color || PALETTE[idx % PALETTE.length];
        parts.push('<rect x="' + lx + '" y="' + (padT + 4) + '" width="10" height="10" rx="2" fill="' + color + '"/>');
        parts.push(
          '<text x="' + (lx + 14) + '" y="' + (padT + 13) +
          '" font-size="11" fill="var(--text,#eef2ff)">' + esc(curve.label) + "</text>"
        );
        lx += 26 + String(curve.label).length * 7;
      });
    }

    parts.push("</svg>");
    return parts.join("");
  }

  root.MathPlot = { plot: plot, ticksFor: ticksFor, niceStep: niceStep, PALETTE: PALETTE };
  if (typeof module !== "undefined" && module.exports) module.exports = root.MathPlot;
})(typeof window !== "undefined" ? window : globalThis);
