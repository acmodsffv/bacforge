from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"


class TestDocsShell(unittest.TestCase):
    def test_core_files_exist(self) -> None:
        self.assertTrue((DOCS / "index.html").is_file())
        self.assertTrue((DOCS / "css" / "styles.css").is_file())
        self.assertTrue((DOCS / "js" / "app.js").is_file())
        self.assertTrue((DOCS / ".nojekyll").is_file())

    def test_index_is_rtl_arabic_student_shell(self) -> None:
        html = (DOCS / "index.html").read_text(encoding="utf-8")
        self.assertIn('lang="ar"', html)
        self.assertIn('dir="rtl"', html)
        self.assertIn("2BAC PC", html)
        self.assertIn("css/styles.css", html)
        self.assertIn("js/app.js", html)


if __name__ == "__main__":
    unittest.main()
