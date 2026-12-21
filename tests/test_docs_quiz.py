import json
import unittest

from helpers import DOCS, node_available, read_doc, run_node

DATA = DOCS / "data"


class TestDocsQuiz(unittest.TestCase):
    def test_quiz_data_exists_and_schema(self):
        path = DATA / "quiz_2bac_pc.json"
        self.assertTrue(path.is_file(), "quiz_2bac_pc.json should exist")
        data = json.loads(path.read_text(encoding="utf-8"))
        self.assertIsInstance(data, list)
        self.assertEqual(len(data), 24, "quiz bank should hold 24 questions")
        counts = {"math": 0, "physics": 0, "chem": 0}
        seen = set()
        for q in data:
            for key in ("id", "subject", "question", "choices", "correct_index", "explanation"):
                self.assertIn(key, q, f"question missing {key}")
            self.assertIn(q["subject"], counts)
            counts[q["subject"]] += 1
            self.assertEqual(len(q["choices"]), 4)
            self.assertTrue(all(isinstance(c, str) and c.strip() for c in q["choices"]))
            self.assertIsInstance(q["correct_index"], int)
            self.assertGreaterEqual(q["correct_index"], 0)
            self.assertLess(q["correct_index"], 4)
            self.assertTrue(q["explanation"].strip(), "explanation must not be empty")
            self.assertNotIn(q["id"], seen)
            seen.add(q["id"])
        self.assertEqual(counts, {"math": 8, "physics": 8, "chem": 8})

    def test_quiz_js_exists(self):
        src = read_doc("js/quiz.js")
        for token in ["QuizEngine", "function grade(", "function summarize(", "panel-quiz",
                      "BEST_KEY", "quiz-timed", "quiz-retry-wrong", "quiz-explanation", "bestKey"]:
            self.assertIn(token, src)

    def test_quiz_wired_in_index(self):
        html = read_doc("index.html")
        self.assertIn('id="panel-quiz"', html)
        self.assertIn('src="js/quiz.js"', html)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_quiz_helpers(self):
        data = json.loads((DATA / "quiz_2bac_pc.json").read_text(encoding="utf-8"))
        q = json.loads(
            run_node(
                "const fs=require('fs');" + f"const q=JSON.parse(fs.readFileSync('docs/data/quiz_2bac_pc.json','utf8'))[{0}];" +
                "require('./docs/js/quiz.js');"
                "const E=globalThis.QuizEngine;"
                "const results=[E.grade(q, q.correct_index), E.grade(q, (q.correct_index+1)%4)];"
                "console.log(JSON.stringify({qId:q.id, results, sum:E.summarize(results), wrong:E.wrongIds(results.map((r,i)=>Object.assign({id:'q'+i},r))), key:E.bestKey('math', true)}));"
            )
        )
        self.assertEqual(q["qId"], data[0]["id"])
        self.assertTrue(q["results"][0]["correct"])
        self.assertFalse(q["results"][1]["correct"])
        self.assertEqual(q["results"][1]["correct_index"], data[0]["correct_index"])
        self.assertEqual(q["sum"]["total"], 2)
        self.assertEqual(q["sum"]["correct"], 1)
        self.assertEqual(q["sum"]["wrong"], 1)
        self.assertEqual(q["sum"]["score"], 50)
        self.assertEqual(q["wrong"], ["q1"])
        self.assertEqual(q["key"], "math:timed")


if __name__ == "__main__":
    unittest.main()
