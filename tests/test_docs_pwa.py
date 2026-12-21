import json
import re
import unittest

from helpers import DOCS, node_available, read_doc, run_node


class TestDocsPwa(unittest.TestCase):
    def test_manifest_exists_and_valid(self):
        path = DOCS / "manifest.json"
        self.assertTrue(path.is_file(), "manifest.json should exist")
        manifest = json.loads(path.read_text(encoding="utf-8"))
        for key in ("name", "short_name", "start_url", "display", "icons"):
            self.assertIn(key, manifest)
        self.assertEqual(manifest["display"], "standalone")
        self.assertTrue(manifest["icons"], "manifest needs at least one icon")
        for icon in manifest["icons"]:
            self.assertIn("src", icon)
            self.assertTrue((DOCS / icon["src"]).is_file(), f"icon {icon['src']} should exist")

    def test_inline_svg_favicon(self):
        html = read_doc("index.html")
        self.assertRegex(html, r'<link[^>]+rel="icon"[^>]+href="data:image/svg\+xml')
        self.assertIn('rel="manifest"', html)
        self.assertIn("serviceWorker", html)
        self.assertIn('register("sw.js")', html)

    def test_service_worker(self):
        path = DOCS / "sw.js"
        self.assertTrue(path.is_file(), "sw.js should exist")
        src = path.read_text(encoding="utf-8")
        for token in ["CACHE_NAME", "CORE_ASSETS", 'addEventListener("install"', 'addEventListener("activate"',
                      'addEventListener("fetch"', "caches.open", "caches.match"]:
            self.assertIn(token, src)
        # Every asset cached by the service worker must exist.
        block = src.split("CORE_ASSETS = [", 1)[1].split("];", 1)[0]
        assets = re.findall(r'"([^"]+)"', block)
        self.assertGreater(len(assets), 20)
        for asset in assets:
            if asset == "./":
                continue
            self.assertTrue((DOCS / asset).is_file(), f"SW asset missing: {asset}")
        for asset in ("index.html", "js/app.js", "js/export.js", "data/quiz_2bac_pc.json", "css/styles.css"):
            self.assertIn(asset, assets)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_service_worker_syntax(self):
        out = run_node(
            "const fs=require('fs');const vm=require('vm');"
            "const src=fs.readFileSync('docs/sw.js','utf8');"
            "new vm.Script(src);"
            "console.log('ok');"
        )
        self.assertEqual(out, "ok")


if __name__ == "__main__":
    unittest.main()
