import json
import unittest

from helpers import node_available, read_doc, run_node


class TestDocsMath(unittest.TestCase):
    def test_math_exists(self):
        src = read_doc("js/math.js")
        for token in ["quadratic", "derivativeNumeric", "simpson", "MathPlot", "panel-math", "MathEval"]:
            self.assertIn(token, src)

    def test_math_wired_in_index(self):
        html = read_doc("index.html")
        self.assertIn('id="panel-math"', html)
        self.assertIn('src="js/math_eval.js"', html)
        self.assertIn('src="js/math_plot.js"', html)
        self.assertIn('src="js/math.js"', html)
        self.assertNotIn('id="panel-math"><div class="card"><h2>📐 مختبر الرياضيات</h2><p class="muted">سيُضاف المحتوى قريباً', html)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_quadratic_real_and_complex(self):
        out = run_node(
            "require('./docs/js/math.js');"
            "const q = globalThis.MathLab.quadratic;"
            "console.log(JSON.stringify({"
            "real:q(1,-3,2), double:q(1,-2,1), complex:q(1,2,5), vertex:q(1,-3,2).vertex}));"
        )
        data = json.loads(out)
        self.assertAlmostEqual(data["real"]["delta"], 1.0)
        self.assertAlmostEqual(data["real"]["roots"][0]["re"], 1.0)
        self.assertAlmostEqual(data["real"]["roots"][1]["re"], 2.0)
        self.assertEqual(len(data["double"]["roots"]), 1)
        self.assertAlmostEqual(data["double"]["roots"][0]["re"], 1.0)
        self.assertAlmostEqual(data["complex"]["delta"], -16.0)
        self.assertAlmostEqual(data["complex"]["roots"][0]["re"], -1.0)
        self.assertAlmostEqual(abs(data["complex"]["roots"][0]["im"]), 2.0)
        self.assertAlmostEqual(data["vertex"]["x"], 1.5)
        self.assertAlmostEqual(data["vertex"]["y"], -0.25)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_derivative_and_simpson(self):
        out = run_node(
            "require('./docs/js/math_eval.js');require('./docs/js/math.js');"
            "const M = globalThis.MathLab;"
            "console.log(JSON.stringify({"
            "d:M.derivativeNumeric('x^2', 3), ds:M.derivativeNumeric('sin(x)', 0),"
            "i:M.simpson('x^2', 0, 3), is:M.simpson('sin(x)', 0, Math.PI)}));"
        )
        data = json.loads(out)
        self.assertAlmostEqual(data["d"], 6.0, places=3)
        self.assertAlmostEqual(data["ds"], 1.0, places=3)
        self.assertAlmostEqual(data["i"], 9.0, places=4)
        self.assertAlmostEqual(data["is"], 2.0, places=4)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_quadratic_rejects_zero_a(self):
        out = run_node(
            "require('./docs/js/math.js');"
            "let msg='';"
            "try { globalThis.MathLab.quadratic(0,1,1); } catch (e) { msg = e.message; }"
            "console.log(msg);"
        )
        self.assertIn("a", out)


if __name__ == "__main__":
    unittest.main()
