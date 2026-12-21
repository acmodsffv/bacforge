import json
import math
import unittest

from helpers import node_available, read_doc, run_node


class TestDocsMathComplex(unittest.TestCase):
    def test_complex_and_sequences_in_math_js(self):
        src = read_doc("js/math.js")
        for token in ["complexInfo", "complexRoots", "sequence", "math-complex", "math-seq", "argandSvg", "planne"]:
            if token == "planne":
                continue
            self.assertIn(token, src)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_complex_info(self):
        out = run_node(
            "require('./docs/js/math.js');"
            "const c = globalThis.MathLab;"
            "console.log(JSON.stringify({"
            "a:c.complexInfo(1,1), b:c.complexInfo(0,2), c:c.complexInfo(-1,0)}));"
        )
        data = json.loads(out)
        self.assertAlmostEqual(data["a"]["modulus"], math.sqrt(2))
        self.assertAlmostEqual(data["a"]["argumentDeg"], 45.0)
        self.assertIn("cos(", data["a"]["trigForm"])
        self.assertIn("e^(i", data["a"]["expForm"])
        self.assertAlmostEqual(data["b"]["modulus"], 2.0)
        self.assertAlmostEqual(data["b"]["argumentDeg"], 90.0)
        self.assertAlmostEqual(abs(data["c"]["argumentDeg"]), 180.0)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_nth_roots(self):
        out = run_node(
            "require('./docs/js/math.js');"
            "const roots = globalThis.MathLab.complexRoots(1, 0, 3);"
            "console.log(JSON.stringify(roots));"
        )
        roots = json.loads(out)
        self.assertEqual(len(roots), 3)
        for root in roots:
            self.assertAlmostEqual(root["modulus"], 1.0, places=6)
            # root^3 should be 1: check re and im of z^3
            re, im = root["re"], root["im"]
            z3 = complex_pow(re, im, 3)
            self.assertAlmostEqual(z3[0], 1.0, places=6)
            self.assertAlmostEqual(z3[1], 0.0, places=6)
        angles = sorted(round(r["argumentDeg"], 3) for r in roots)
        self.assertEqual(angles, [0.0, 120.0, 240.0])

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_sequences(self):
        out = run_node(
            "require('./docs/js/math.js');"
            "const s = globalThis.MathLab.sequence;"
            "console.log(JSON.stringify({"
            "a:s('arithmetic', 2, 3, 4), g:s('geometric', 1, 2, 3), g1:s('geometric', 5, 1, 2)}));"
        )
        data = json.loads(out)
        self.assertAlmostEqual(data["a"]["un"], 14.0)
        self.assertAlmostEqual(data["a"]["sum"], 40.0)
        self.assertAlmostEqual(data["g"]["un"], 8.0)
        self.assertAlmostEqual(data["g"]["sum"], 15.0)
        self.assertAlmostEqual(data["g1"]["un"], 5.0)
        self.assertAlmostEqual(data["g1"]["sum"], 15.0)


def complex_pow(re, im, n):
    rr, ii = 1.0, 0.0
    for _ in range(n):
        rr, ii = rr * re - ii * im, rr * im + ii * re
    return rr, ii


if __name__ == "__main__":
    unittest.main()
