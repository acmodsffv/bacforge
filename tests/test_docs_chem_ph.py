import json
import math
import unittest

from helpers import node_available, read_doc, run_node


class TestDocsChemPh(unittest.TestCase):
    def test_ph_faraday_nernst_in_chem_js(self):
        src = read_doc("js/chem.js")
        for token in ["phStrongAcid", "phStrongBase", "henderson", "equivalence",
                      "faraday", "nernst", "96485", "chem-ph", "chem-electro"]:
            self.assertIn(token, src)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_ph_calculators(self):
        out = run_node(
            "require('./docs/js/chem.js');"
            "const C = globalThis.ChemCalc;"
            "console.log(JSON.stringify({"
            "a:C.phStrongAcid(0.01), b:C.phStrongBase(0.01), c:C.phStrongAcid(0.1),"
            "hh:C.henderson({pKa:4.74, acid:0.1, base:0.1}),"
            "hh2:C.henderson({pKa:4.75, acid:0.1, base:0.01})}));"
        )
        data = json.loads(out)
        self.assertAlmostEqual(data["a"], 2.0)
        self.assertAlmostEqual(data["b"], 12.0)
        self.assertAlmostEqual(data["c"], 1.0)
        self.assertAlmostEqual(data["hh"], 4.74)
        self.assertAlmostEqual(data["hh2"], 4.75 + math.log10(0.01 / 0.1), places=9)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_equivalence(self):
        out = run_node(
            "require('./docs/js/chem.js');"
            "const C = globalThis.ChemCalc;"
            "console.log(JSON.stringify({"
            "a:C.equivalence({Ca:0.1, Va:20, Cb:0.2}),"
            "b:C.equivalence({Ca:0.1, Va:20, Vb:10}),"
            "c:C.equivalence({Va:20, Cb:0.2, Vb:10})}));"
        )
        data = json.loads(out)
        self.assertAlmostEqual(data["a"]["Vb"], 10.0)
        self.assertEqual(data["a"]["solved"], "Vb")
        self.assertAlmostEqual(data["b"]["Cb"], 0.2)
        self.assertAlmostEqual(data["c"]["Ca"], 0.1)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_faraday_and_nernst(self):
        out = run_node(
            "require('./docs/js/chem.js');"
            "const C = globalThis.ChemCalc;"
            "console.log(JSON.stringify({"
            "far:C.faraday({I:2, t:9650, z:1, M:63.5}),"
            "far2:C.faraday({I:1, t:96485, z:2}),"
            "n1:C.nernst({E0:1.1, n:2, Q:1}),"
            "n2:C.nernst({E0:1.1, n:2, Q:100, T:298})}));"
        )
        data = json.loads(out)
        self.assertAlmostEqual(data["far"]["Q"], 19300.0)
        expected_n = 19300.0 / 96485.0
        self.assertAlmostEqual(data["far"]["n"], expected_n, places=9)
        self.assertAlmostEqual(data["far"]["m"], expected_n * 63.5, places=6)
        self.assertAlmostEqual(data["far2"]["n"], 0.5, places=6)
        self.assertNotIn("m", data["far2"])
        self.assertAlmostEqual(data["n1"]["E"], 1.1, places=9)
        expected = 1.1 - (8.314 * 298 / (2 * 96485)) * math.log(100)
        self.assertAlmostEqual(data["n2"]["E"], expected, places=9)


if __name__ == "__main__":
    unittest.main()
