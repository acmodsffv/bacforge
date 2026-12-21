import json
import math
import unittest

from helpers import node_available, read_doc, run_node


class TestDocsPhysicsWavesNuclear(unittest.TestCase):
    def test_waves_and_nuclear_in_physics_js(self):
        src = read_doc("js/physics.js")
        for token in ["mechanicalWave", "function nuclear(", "bindingEnergy", "photonEnergy",
                      "931.494", "phys-waves", "nuc-plot", "Décroissance radioactive"]:
            self.assertIn(token, src)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_mechanical_wave(self):
        out = run_node(
            "require('./docs/js/physics.js');"
            "const W = globalThis.PhysicsLab.mechanicalWave;"
            "console.log(JSON.stringify({"
            "a:W({v:340, f:170, d:2}), b:W({v:340, f:170, d:1}), c:W({v:340, f:170, d:0.5})}));"
        )
        data = json.loads(out)
        self.assertAlmostEqual(data["a"]["T"], 1 / 170, places=9)
        self.assertAlmostEqual(data["a"]["lambda"], 2.0)
        self.assertAlmostEqual(data["a"]["tau"], 2 / 340, places=9)
        self.assertEqual(data["a"]["state"], "en phase")
        self.assertEqual(data["b"]["state"], "en opposition de phase")
        self.assertAlmostEqual(data["b"]["phaseDiff"], math.pi, places=9)
        self.assertEqual(data["c"]["state"], "déphasage quelconque")

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_nuclear_and_energies(self):
        out = run_node(
            "require('./docs/js/physics.js');"
            "const P = globalThis.PhysicsLab;"
            "const n = P.nuclear({halfLife:10, N0:1000, t:10});"
            "const ph = P.photonEnergy(500);"
            "console.log(JSON.stringify({"
            "lambda:n.lambda, N:n.N, A:n.A, pct:n.remainingPercent, N3:n.decay(30),"
            "bind:P.bindingEnergy(0.0304), joules:ph.joules, eV:ph.eV}));"
        )
        data = json.loads(out)
        self.assertAlmostEqual(data["lambda"], math.log(2) / 10, places=9)
        self.assertAlmostEqual(data["N"], 500.0, places=6)
        self.assertAlmostEqual(data["A"], (math.log(2) / 10) * 500.0, places=6)
        self.assertAlmostEqual(data["pct"], 50.0, places=6)
        self.assertAlmostEqual(data["N3"], 125.0, places=6)
        self.assertAlmostEqual(data["bind"], 0.0304 * 931.494, places=4)
        expected_j = 6.62607015e-34 * 3e8 / 500e-9
        self.assertAlmostEqual(data["joules"], expected_j, delta=1e-22)
        self.assertAlmostEqual(data["eV"], expected_j / 1.602176634e-19, places=3)


if __name__ == "__main__":
    unittest.main()
