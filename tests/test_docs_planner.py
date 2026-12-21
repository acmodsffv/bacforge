import json
import unittest

from helpers import node_available, read_doc, run_node


class TestDocsPlanner(unittest.TestCase):
    def test_planner_js_exists(self):
        src = read_doc("js/planner.js")
        for token in ["PlannerEngine", "MASTERY_KEY", "prioritize", "weeklyPlan", "mastery-slider",
                      "data/syllabus_math.json", "data/syllabus_pc.json", "data/syllabus_other.json",
                      "study-planner", "planner-run"]:
            self.assertIn(token, src)

    def test_planner_wired_in_index(self):
        html = read_doc("index.html")
        self.assertIn('src="js/planner.js"', html)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_weight_and_priority(self):
        out = run_node(
            "require('./docs/js/planner.js');"
            "const P = globalThis.PlannerEngine;"
            "function it(id, coeff, mastery) { return {subject:'s', subjectTitle:'S', coeff:coeff, chapter:{id:id}, mastery:mastery}; }"
            "const items = [it('A',7,100), it('B',2,0), it('C',7,50), it('D',5,20), it('E',7,0)];"
            "const sorted = P.prioritize(items);"
            "const plan = P.weeklyPlan(sorted, 7, 2);"
            "console.log(JSON.stringify({"
            "w1:P.weight(7,50), w2:P.weight(7,100), w3:P.weight(7,150), w4:P.weight(7,-10),"
            "order:sorted.map(x=>x.chapter.id), weights:sorted.map(x=>x.weight),"
            "days:plan.length, sizes:plan.map(d=>d.sessions.length), labels:plan.map(d=>d.label),"
            "flat:plan.flatMap(d=>d.sessions.map(s=>s.chapter.id))}));"
        )
        data = json.loads(out)
        self.assertAlmostEqual(data["w1"], 350.0)
        self.assertAlmostEqual(data["w2"], 0.0)
        self.assertAlmostEqual(data["w3"], 0.0)
        self.assertAlmostEqual(data["w4"], 700.0)
        self.assertEqual(data["order"], ["E", "D", "C", "B", "A"])
        self.assertEqual(data["weights"], [700, 400, 350, 200, 0])
        self.assertEqual(data["days"], 7)
        self.assertEqual(data["sizes"], [2, 2, 1, 0, 0, 0, 0])
        self.assertEqual(data["flat"], ["E", "D", "C", "B", "A"])
        self.assertIn("السبت", data["labels"])

    def test_chem_ids_match_syllabus_pc(self):
        import json as _json
        from helpers import DOCS
        chapters = _json.loads((DOCS / "data" / "syllabus_pc.json").read_text(encoding="utf-8"))
        ids = {c["id"] for c in chapters}
        out = run_node(
            "require('./docs/js/planner.js');"
            "console.log(JSON.stringify(globalThis.PlannerEngine.CHEM_IDS));"
        )
        chem_ids = json.loads(out)
        for cid in chem_ids:
            self.assertIn(cid, ids)
        self.assertEqual(len(ids) - len(chem_ids), 7, "physics should keep 7 chapters")


if __name__ == "__main__":
    unittest.main()
