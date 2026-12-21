// bacforge — JSON Backup/Restore and Printable A4 Landscape Formula Cheatsheet
(function (root) {
  const BACKUP_PREFIX = "bacforge_";
  const FORMULA_FILES = [
    { subject: "📐 الرياضيات", url: "data/formulas_math.json" },
    { subject: "⚡ الفيزياء", url: "data/formulas_physics.json" },
    { subject: "🧪 الكيمياء", url: "data/formulas_chem.json" },
  ];

  // ---------- Pure helpers ----------
  function buildBackup(data, exportedAt) {
    return {
      app: "bacforge",
      version: 1,
      exportedAt: exportedAt || new Date().toISOString(),
      data: data || {},
    };
  }

  function parseBackup(text) {
    let obj;
    try {
      obj = JSON.parse(text);
    } catch (e) {
      throw new Error("ملف JSON غير صالح");
    }
    if (!obj || typeof obj !== "object" || obj.app !== "bacforge" || !obj.data || typeof obj.data !== "object" || Array.isArray(obj.data)) {
      throw new Error("نسخة احتياطية غير معروفة — يجب أن تكون من bacforge");
    }
    return obj;
  }

  function backupFilename(date) {
    const d = date ? new Date(date) : new Date();
    const stamp =
      d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    return "bacforge-backup-" + stamp + ".json";
  }

  root.ExportEngine = {
    BACKUP_PREFIX: BACKUP_PREFIX,
    buildBackup: buildBackup,
    parseBackup: parseBackup,
    backupFilename: backupFilename,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = root.ExportEngine;

  // ---------- UI ----------
  if (typeof document === "undefined") return;

  function download(filename, text, mime) {
    const blob = new Blob([text], { type: mime || "application/json;charset=utf-8" });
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

  function collectBackupData() {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.indexOf(BACKUP_PREFIX) === 0) {
        const raw = localStorage.getItem(key);
        try {
          data[key] = JSON.parse(raw);
        } catch (e) {
          data[key] = raw;
        }
      }
    }
    return data;
  }

  function buildCheatsheetHtml(groups) {
    const esc = root.BacForge ? root.BacForge.esc : function (s) { return s; };
    return groups.map(function (group) {
      const items = group.cards.map(function (c) {
        return (
          '<div class="cheat-item"><div class="cheat-q">' + esc(c.front) + '</div><div class="cheat-a" dir="ltr">' + esc(c.back) + "</div></div>"
        );
      }).join("");
      return '<section class="cheat-section"><h3>' + group.subject + "</h3>" + items + "</section>";
    }).join("");
  }

  function buildExport() {
    const panel = document.getElementById("panel-study");
    if (!panel || document.getElementById("study-export")) return;
    const card = document.createElement("div");
    card.className = "card";
    card.id = "study-export";
    card.innerHTML = `
      <h2>💾 النسخ الاحتياطي والطباعة</h2>
      <p class="muted">صدّر تقدمك كملف JSON (واسترجعه لاحقاً)، أو اطبع مطوية القوانين على ورقة A4 أفقية بالأبيض والأسود.</p>
      <div class="no-print">
        <button class="btn primary" id="export-backup" type="button">⬇️ تنزيل نسخة احتياطية JSON</button>
        <label class="btn file-btn" for="import-backup">⬆️ استرجاع نسخة احتياطية<input id="import-backup" type="file" accept="application/json,.json" hidden /></label>
        <button class="btn" id="export-cheatsheet" type="button">🖨️ طباعة مطوية القوانين (A4 أفقي)</button>
        <span class="muted" id="export-status"></span>
      </div>
      <div id="cheatsheet-print" aria-hidden="true"></div>
    `;
    panel.appendChild(card);

    const statusEl = document.getElementById("export-status");
    let formulaGroups = null;

    document.getElementById("export-backup").addEventListener("click", function () {
      const backup = buildBackup(collectBackupData());
      download(backupFilename(), JSON.stringify(backup, null, 2));
      statusEl.textContent = " تم تنزيل النسخة الاحتياطية.";
    });

    document.getElementById("import-backup").addEventListener("change", function (ev) {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () {
        try {
          const backup = parseBackup(String(reader.result));
          let restored = 0;
          Object.keys(backup.data).forEach(function (key) {
            if (key.indexOf(BACKUP_PREFIX) !== 0) return;
            const value = backup.data[key];
            localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
            restored += 1;
          });
          statusEl.textContent = " تم استرجاع " + restored + " عنصراً. أعد تحميل الصفحة لرؤية التغييرات.";
        } catch (err) {
          statusEl.textContent = " خطأ: " + err.message;
        }
      };
      reader.readAsText(file);
    });

    function loadFormulas() {
      if (formulaGroups) return Promise.resolve(formulaGroups);
      if (typeof fetch !== "function") return Promise.resolve([]);
      return Promise.all(
        FORMULA_FILES.map(function (f) {
          return fetch(f.url).then(function (r) {
            if (!r.ok) throw new Error("HTTP " + r.status);
            return r.json();
          }).then(function (cards) {
            return { subject: f.subject, cards: cards };
          });
        })
      ).then(function (groups) {
        formulaGroups = groups;
        return groups;
      });
    }

    document.getElementById("export-cheatsheet").addEventListener("click", function () {
      loadFormulas().then(function (groups) {
        document.getElementById("cheatsheet-print").innerHTML = buildCheatsheetHtml(groups);
        document.body.classList.add("printing-cheatsheet");
        const cleanup = function () {
          document.body.classList.remove("printing-cheatsheet");
          window.removeEventListener("afterprint", cleanup);
        };
        window.addEventListener("afterprint", cleanup);
        window.print();
        setTimeout(cleanup, 2000);
      }).catch(function (err) {
        statusEl.textContent = " خطأ: " + err.message;
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildExport);
  } else {
    buildExport();
  }
})(typeof window !== "undefined" ? window : globalThis);
