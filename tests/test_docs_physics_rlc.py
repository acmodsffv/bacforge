import json
import math
import unittest

from helpers import node_available, read_doc, run_node


class TestDocsPhysicsRlc(unittest.TestCase):
    def test_rlc_in_physics_js(self):
        src = read_doc("js/physics.js")
        for token in ["function rlc(", "rlcImpedance", "resonanceCurve", "phys-rlc", "rlc-plot", "Courbe de résonance"]:
            self.assertIn(token, src)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_rlc_resonance(self):
        out = run_node(
            "require('./docs/js/physics.js');"
            "const P = globalThis.PhysicsLab;"
            "const b = P.rlc({R:10, L:0.1, C:1e-6});"
            "const at0 = P.rlcImpedance({R:10, L:0.1, C:1e-6, f:b.f0, E:10});"
            "const off = P.rlcImpedance({R:10, L:0.1, C:1e-6, f:b.f0/2});"
            "const curve = P.resonanceCurve(10, 0.1, 1e-6, b.f0/4, b.f0*4, 40);"
            "console.log(JSON.stringify({base:b, at0:at0, off:off, n:curve.length, peak:Math.max(...curve.map(p=>p.I))}));"
        )
        data = json.loads(out)
        base = data["base"]
        self.assertAlmostEqual(base["omega0"], 1 / math.sqrt(0.1 * 1e-6), places=6)
        self.assertAlmostEqual(base["f0"], base["omega0"] / (2 * math.pi), places=6)
        self.assertAlmostEqual(base["Q"], (1 / 10) * math.sqrt(0.1 / 1e-6), places=6)
        self.assertAlmostEqual(base["bandwidthRad"], 100.0, places=6)
        self.assertAlmostEqual(base["bandwidthHz"], 100 / (2 * math.pi), places=6)
        self.assertAlmostEqual(data["at0"]["Z"], 10.0, places=6)
        self.assertAlmostEqual(data["at0"]["phi"], 0.0, places=6)
        self.assertAlmostEqual(data["at0"]["I"], 1.0, places=6)
        self.assertEqual(data["n"], 41)
        self.assertGreater(data["off"]["Z"], 10.0)
        self.assertLess(data["off"]["phiDeg"], 0.0)
        self.assertAlmostEqual(data["peak"], 0.1, places=2)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_rlc_rejects_bad_frequency(self):
        out = run_node(
            "require('./docs/js/physics.js');"
            "let msg='';"
            "try { globalThis.PhysicsLab.rlcImpedance({R:10, L:0.1, C:1e-6, f:0}); } catch (e) { msg = e.message; }"
            "console.log(msg);"
        )
        self.assertIn("f", out)


if __name__ == "__main__":
    unittest.main()
