import json
import math
import unittest

from helpers import node_available, read_doc, run_node


class TestDocsPhysicsProjectile(unittest.TestCase):
    def test_projectile_in_physics_js(self):
        src = read_doc("js/physics.js")
        for token in ["function projectile(", "flightTime", "maxHeight", "range", "equation", "phys-proj", "prj-plot", "Trajectoire"]:
            self.assertIn(token, src)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_projectile_level_ground(self):
        out = run_node(
            "require('./docs/js/physics.js');"
            "const r = globalThis.PhysicsLab.projectile({v0:20, alphaDeg:45, y0:0, g:10});"
            "console.log(JSON.stringify({vx:r.vx, vy:r.vy, T:r.flightTime, H:r.maxHeight, R:r.range,"
            "y10:r.y(10), y40:r.y(40), eq:r.equation}));"
        )
        data = json.loads(out)
        self.assertAlmostEqual(data["vx"], 20 * math.cos(math.pi / 4), places=6)
        self.assertAlmostEqual(data["vy"], 20 * math.sin(math.pi / 4), places=6)
        self.assertAlmostEqual(data["T"], 2 * 20 * math.sin(math.pi / 4) / 10, places=6)
        self.assertAlmostEqual(data["H"], (20 * math.sin(math.pi / 4)) ** 2 / (2 * 10), places=6)
        self.assertAlmostEqual(data["R"], data["vx"] * data["T"], places=6)
        self.assertAlmostEqual(data["y10"], 10 - 10 * 100 / 400, places=6)
        self.assertAlmostEqual(data["y40"], 0.0, places=6)
        self.assertIn("y(x)", data["eq"])
        self.assertIn("x²", data["eq"])

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_projectile_from_height(self):
        out = run_node(
            "require('./docs/js/physics.js');"
            "const r = globalThis.PhysicsLab.projectile({v0:10, alphaDeg:0, y0:5, g:10});"
            "console.log(JSON.stringify({vx:r.vx, vy:r.vy, T:r.flightTime, H:r.maxHeight, R:r.range}));"
        )
        data = json.loads(out)
        self.assertAlmostEqual(data["vx"], 10.0, places=6)
        self.assertAlmostEqual(data["vy"], 0.0, places=6)
        self.assertAlmostEqual(data["T"], math.sqrt(2 * 5 / 10), places=6)
        self.assertAlmostEqual(data["H"], 5.0, places=6)
        self.assertAlmostEqual(data["R"], 10 * math.sqrt(1.0), places=6)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_projectile_rejects_vertical_launch(self):
        out = run_node(
            "require('./docs/js/physics.js');"
            "let msg='';"
            "try { globalThis.PhysicsLab.projectile({v0:20, alphaDeg:90, y0:0, g:10}); } catch (e) { msg = e.message; }"
            "console.log(msg);"
        )
        self.assertIn("90", out)


if __name__ == "__main__":
    unittest.main()
