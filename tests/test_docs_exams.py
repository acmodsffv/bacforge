import json
import unittest

from helpers import node_available, read_doc, run_node


class TestDocsExams(unittest.TestCase):
    def test_exams_js_exists(self):
        src = read_doc("js/exams.js")
        for token in ["ExamsEngine", "EXAMS_KEY", "TAGS", "weakAreas", "buildBarChart", "study-exams",
                      "Devoir Surveillé", "Watani", "حساب", "تعليل", "وحدات", "إشارة", "منهجية", "وقت"]:
            self.assertIn(token, src)

    def test_exams_wired_in_index(self):
        html = read_doc("index.html")
        self.assertIn('src="js/exams.js"', html)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_weak_areas_and_chart(self):
        out = run_node(
            "require('./docs/js/exams.js');"
            "const E = globalThis.ExamsEngine;"
            "const exams = ["
            "{tags:['وحدات','حساب']},"
            "{tags:['وحدات','منهجية','حساب']},"
            "{tags:['وقت']}];"
            "const areas = E.weakAreas(exams);"
            "const svg = E.buildBarChart(areas);"
            "const empty = E.buildBarChart(E.weakAreas([]));"
            "console.log(JSON.stringify({"
            "tags:E.TAGS, areas:areas, top:areas[0],"
            "bars:(svg.match(/class=\"bar\"/g)||[]).length,"
            "emptyBars:(empty.match(/class=\"bar\"/g)||[]).length,"
            "hasSvg:svg.startsWith('<svg'), hasZero:svg.includes('>0</text>'),"
            "added:E.addExam(exams, {tags:['حساب']}).length}));"
        )
        data = json.loads(out)
        self.assertEqual(data["tags"], ["حساب", "تعليل", "وحدات", "إشارة", "منهجية", "وقت"])
        counts = {a["tag"]: a["count"] for a in data["areas"]}
        self.assertEqual(counts, {"حساب": 2, "تعليل": 0, "وحدات": 2, "إشارة": 0, "منهجية": 1, "وقت": 1})
        self.assertEqual(data["top"]["count"], 2)
        self.assertEqual(data["bars"], 6)
        self.assertEqual(data["emptyBars"], 6)
        self.assertTrue(data["hasSvg"])
        self.assertTrue(data["hasZero"])
        self.assertEqual(data["added"], 4)


if __name__ == "__main__":
    unittest.main()
