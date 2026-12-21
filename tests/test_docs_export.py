import json
import unittest

from helpers import DOCS, node_available, read_doc, run_node


class TestDocsExport(unittest.TestCase):
    def test_export_js_exists(self):
        src = read_doc("js/export.js")
        for token in ["ExportEngine", "BACKUP_PREFIX", "buildBackup", "parseBackup", "backupFilename",
                      "study-export", "export-backup", "import-backup", "export-cheatsheet",
                      "cheatsheet-print", "printing-cheatsheet", "window.print"]:
            self.assertIn(token, src)

    def test_export_wired_in_index(self):
        html = read_doc("index.html")
        self.assertIn('src="js/export.js"', html)

    def test_print_css_a4_landscape_bw(self):
        css = read_doc("css/styles.css")
        self.assertIn("@page", css)
        self.assertIn("landscape", css)
        self.assertIn("printing-cheatsheet", css)
        self.assertIn("cheatsheet-print", css)
        self.assertIn("column-count", css)
        self.assertIn("cheat-item", css)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_backup_roundtrip_and_errors(self):
        out = run_node(
            "require('./docs/js/export.js');"
            "const E = globalThis.ExportEngine;"
            "const b = E.buildBackup({'bacforge_grade_data':{cc:12}}, '2026-01-05T10:00:00.000Z');"
            "const text = JSON.stringify(b);"
            "const parsed = E.parseBackup(text);"
            "let badJson=''; let badApp='';"
            "try { E.parseBackup('{oops'); } catch (e) { badJson = e.message; }"
            "try { E.parseBackup(JSON.stringify({app:'other', data:{}})); } catch (e) { badApp = e.message; }"
            "console.log(JSON.stringify({app:b.app, version:b.version, exportedAt:b.exportedAt,"
            "roundtrip:parsed.data, file:E.backupFilename('2026-01-05T10:00:00.000Z'),"
            "prefix:E.BACKUP_PREFIX, badJson:badJson, badApp:badApp}));"
        )
        data = json.loads(out)
        self.assertEqual(data["app"], "bacforge")
        self.assertEqual(data["version"], 1)
        self.assertEqual(data["exportedAt"], "2026-01-05T10:00:00.000Z")
        self.assertEqual(data["roundtrip"], {"bacforge_grade_data": {"cc": 12}})
        self.assertEqual(data["file"], "bacforge-backup-2026-01-05.json")
        self.assertEqual(data["prefix"], "bacforge_")
        self.assertIn("JSON", data["badJson"])
        self.assertIn("bacforge", data["badApp"])

    def test_all_localstorage_keys_are_prefixed(self):
        # Every script must use the bacforge_ prefix so backup/restore covers all data.
        js_dir = DOCS / "js"
        for path in sorted(js_dir.glob("*.js")):
            src = path.read_text(encoding="utf-8")
            self.assertNotIn('="bacforge', src, f"{path.name}: keys must start with bacforge_")
            import re
            for m in re.finditer(r'_KEY\s*=\s*"([^"]+)"', src):
                self.assertTrue(m.group(1).startswith("bacforge_"), f"{path.name}: {m.group(1)} must start with bacforge_")


if __name__ == "__main__":
    unittest.main()
