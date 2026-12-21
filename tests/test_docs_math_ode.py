import json
import math
import unittest

from helpers import node_available, read_doc, run_node


class TestDocsMathOde(unittest.TestCase):
    def test_ode_in_math_js(self):
        src = read_doc("js/math.js")
        for token in ["solveODE", "math-ode", "ode-run", "MathPlot", "formula", "evaluate"]:
            self.assertIn(token, src)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_ode_solution(self):
        out = run_node(
            "require('./docs/js/math.js');"
            "const s = globalThis.MathLab.solveODE;"
            "const a = s(2, -4, 0, 1);"
            "const b = s(0, 3, 1, 5);"
            "const c = s(-1, 0, 0, 2);"
            "console.log(JSON.stringify({"
            "yp:a.particular, f:a.formula, y0:a.evaluate(0), y1:a.evaluate(1),"
            "bf:b.formula, b0:b.evaluate(0), b2:b.evaluate(2), bpart:b.particular,"
            "c1:c.evaluate(1)}));"
        )
        data = json.loads(out)
        self.assertAlmostEqual(data["yp"], 2.0)
        self.assertIn("e^", data["f"])
        self.assertAlmostEqual(data["y0"], 1.0, places=9)
        self.assertAlmostEqual(data["y1"], -math.exp(2) + 2, places=9)
        self.assertAlmostEqual(data["bpart"], None)
        self.assertAlmostEqual(data["b0"], 2.0)
        self.assertAlmostEqual(data["b2"], 8.0)
        self.assertAlmostEqual(data["c1"], 2 * math.exp(-1), places=9)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_ode_rejects_bad_input(self):
        out = run_node(
            "require('./docs/js/math.js');"
            "let msg='';"
            "try { globalThis.MathLab.solveODE('a', 1, 0, 1); } catch (e) { msg = e.message; }"
            "console.log(msg);"
        )
        self.assertIn("invalides", out)


if __name__ == "__main__":
    unittest.main()
