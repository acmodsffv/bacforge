import re
import subprocess
import unittest
from html.parser import HTMLParser

from helpers import DOCS, node_available, read_doc


class _AssetCollector(HTMLParser):
    def __init__(self):
        super().__init__()
        self.assets = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "script" and attrs.get("src"):
            self.assets.append(attrs["src"])
        if tag == "link" and attrs.get("href") and attrs.get("rel") in ("stylesheet", "manifest"):
            self.assets.append(attrs["href"])


class TestDocsIntegrity(unittest.TestCase):
    def test_html_assets_exist(self):
        html = read_doc("index.html")
        parser = _AssetCollector()
        parser.feed(html)
        self.assertGreaterEqual(len(parser.assets), 14, "all feature scripts should be referenced")
        for asset in parser.assets:
            if asset.startswith(("http://", "https://", "data:")):
                continue
            self.assertTrue((DOCS / asset).is_file(), f"missing asset referenced by index.html: {asset}")

    def test_all_scripts_included_in_index(self):
        html = read_doc("index.html")
        scripts = sorted(p.name for p in (DOCS / "js").glob("*.js") if p.name != "sw.js")
        for name in scripts:
            self.assertIn(f'src="js/{name}"', html, f"{name} should be included in index.html")

    def test_fetch_paths_exist(self):
        checked = 0
        for path in sorted((DOCS / "js").glob("*.js")):
            src = path.read_text(encoding="utf-8")
            urls = set(re.findall(r'["\'](data/[^"\']+\.json)["\']', src))
            urls.update(u for u in re.findall(r'fetch\(\s*["\']([^"\']+)["\']', src) if not u.startswith(("http", "data:")))
            for url in sorted(urls):
                checked += 1
                self.assertTrue((DOCS / url).is_file(), f"{path.name}: fetch/data path missing: {url}")
        self.assertGreaterEqual(checked, 10, "expected fetch/data paths across cards, quiz, planner and export")

    def test_no_placeholder_text_left(self):
        html = read_doc("index.html")
        self.assertNotIn("قيد البناء", html)
        self.assertNotIn("سيُضاف المحتوى قريباً", html)
        for path in sorted((DOCS / "js").glob("*.js")):
            src = path.read_text(encoding="utf-8")
            self.assertNotIn("سيُضاف المحتوى قريباً", src, f"{path.name} should not keep placeholder text")

    def test_no_external_cdn(self):
        for path in [DOCS / "index.html", *sorted((DOCS / "js").glob("*.js"))]:
            src = path.read_text(encoding="utf-8")
            self.assertNotRegex(src, r'(?:src|href)\s*=\s*["\']https?://', f"{path.name} must not use a CDN")
            self.assertNotIn("cdn.", src)
            self.assertNotIn("unpkg.com", src)
            self.assertNotIn("jsdelivr", src)

    def test_js_syntax_with_node_check(self):
        if not node_available():
            self.skipTest("node is not installed")
        for path in sorted((DOCS / "js").glob("*.js")):
            proc = subprocess.run(["node", "--check", str(path)], cwd=str(DOCS.parent), capture_output=True, text=True)
            self.assertEqual(proc.returncode, 0, f"node --check failed for {path.name}: {proc.stderr}")
        proc = subprocess.run(["node", "--check", str(DOCS / "sw.js")], cwd=str(DOCS.parent), capture_output=True, text=True)
        self.assertEqual(proc.returncode, 0, f"node --check failed for sw.js: {proc.stderr}")

    def test_readme_lists_live_features(self):
        readme = (DOCS.parent / "README.md").read_text(encoding="utf-8")
        for token in ["حاسبة معدل", "مختبر الرياضيات", "مختبر الفيزياء", "مختبر الكيمياء", "SM-2",
                      "Quiz", "Pomodoro", "مخطط المراجعة", "JSON", "A4", "Anki"]:
            self.assertIn(token, readme, f"README should mention {token}")
        self.assertIn("https://acmodsffv.github.io/bacforge/", readme)

    def test_home_cards_point_to_real_tabs(self):
        home = read_doc("js/home.js")
        for tab in ("grade", "math", "physics", "chem", "cards", "quiz", "study"):
            self.assertIn(f'id: "{tab}"', home, f"home quick jump should include tab {tab}")
        self.assertNotIn("switchTab(subject);\n", home.replace("BacForge.switchTab", ""))


if __name__ == "__main__":
    unittest.main()
