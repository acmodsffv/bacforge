import json
import unittest

from helpers import node_available, read_doc, run_node


class TestDocsPhysics(unittest.TestCase):
    def test_physics_exists(self):
        src = read_doc("js/physics.js")
        for token in ["PhysicsLab", "function rc(", "function rl(", "panel-physics", "MathPlot", "dip-plot"]:
            self.assertIn(token, src)

    def test_physics_wired_in_index(self):
        html = read_doc("index.html")
        self.assertIn('id="panel-physics"', html)
        self.assertIn('src="js/physics.js"', html)
        self.assertLess(html.index("js/math_plot.js"), html.index("js/physics.js"))

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_rc_and_rl(self):
        out = run_node(
            "require('./docs/js/physics.js');"
            "const P = globalThis.PhysicsLab;"
            "const a = P.rc({R:1000, C:1e-3, E:10});"
            "const b = P.rl({R:100, L:0.5, E:10});"
            "console.log(JSON.stringify({"
            "rc:{tau:a.tau, five:a.fiveTau, imax:a.iMax, e:a.eFinal, u1:a.charge(a.tau), i0:a.current(0)},"
            "rl:{tau:b.tau, five:b.fiveTau, imax:b.iMax, e:b.eFinal, i1:b.current(b.tau), u0:b.voltageL(0)}}));"
        )
        data = json.loads(out)
        self.assertAlmostEqual(data["rc"]["tau"], 1.0)
        self.assertAlmostEqual(data["rc"]["five"], 5.0)
        self.assertAlmostEqual(data["rc"]["imax"], 0.01)
        self.assertAlmostEqual(data["rc"]["e"], 0.05)
        self.assertAlmostEqual(data["rc"]["u1"], 10 * (1 - 2.718281828459045 ** -1), places=5)
        self.assertAlmostEqual(data["rc"]["i0"], 0.01)
        self.assertAlmostEqual(data["rl"]["tau"], 0.005)
        self.assertAlmostEqual(data["rl"]["five"], 0.025)
        self.assertAlmostEqual(data["rl"]["imax"], 0.1)
        self.assertAlmostEqual(data["rl"]["e"], 0.0025)
        self.assertAlmostEqual(data["rl"]["i1"], 0.1 * (1 - 2.718281828459045 ** -1), places=5)
        self.assertAlmostEqual(data["rl"]["u0"], 10.0)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_rc_rejects_bad_values(self):
        out = run_node(
            "require('./docs/js/physics.js');"
            "let msg='';"
            "try { globalThis.PhysicsLab.rc({R:-1, C:1e-3, E:5}); } catch (e) { msg = e.message; }"
            "console.log(msg);"
        )
        self.assertIn("R", out)


if __name__ == "__main__":
    unittest.main()
