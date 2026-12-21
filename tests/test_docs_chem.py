import json
import unittest

from helpers import node_available, read_doc, run_node


class TestDocsChem(unittest.TestCase):
    def test_chem_exists(self):
        src = read_doc("js/chem.js")
        for token in ["ChemCalc", "parseFormula", "molarMass", "solutionPrep", "dilution",
                      "ATOMIC_MASSES", "panel-chem", "chem-mass"]:
            self.assertIn(token, src)

    def test_chem_wired_in_index(self):
        html = read_doc("index.html")
        self.assertIn('id="panel-chem"', html)
        self.assertIn('src="js/chem.js"', html)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_formula_parser(self):
        out = run_node(
            "require('./docs/js/chem.js');"
            "const C = globalThis.ChemCalc;"
            "console.log(JSON.stringify({"
            "h2so4:C.parseFormula('H2SO4'), caoh2:C.parseFormula('Ca(OH)2'),"
            "fe2so43:C.parseFormula('Fe2(SO4)3'), nested:C.parseFormula('Al2(SO4)3'),"
            "alum:C.parseFormula('KAl(SO4)2'), water:C.molarMass('H2O'), sulfuric:C.molarMass('H2SO4'),"
            "complex:C.molarMass('Fe2(SO4)3')}));"
        )
        data = json.loads(out)
        self.assertEqual(data["h2so4"], {"H": 2, "S": 1, "O": 4})
        self.assertEqual(data["caoh2"], {"Ca": 1, "O": 2, "H": 2})
        self.assertEqual(data["fe2so43"], {"Fe": 2, "S": 3, "O": 12})
        self.assertEqual(data["nested"], {"Al": 2, "S": 3, "O": 12})
        self.assertEqual(data["alum"], {"K": 1, "Al": 1, "S": 2, "O": 8})
        self.assertAlmostEqual(data["water"], 18.015, places=3)
        self.assertAlmostEqual(data["sulfuric"], 2 * 1.008 + 32.06 + 4 * 15.999, places=3)
        self.assertAlmostEqual(data["complex"], 2 * 55.845 + 3 * 32.06 + 12 * 15.999, places=3)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_formula_errors(self):
        out = run_node(
            "require('./docs/js/chem.js');"
            "const C = globalThis.ChemCalc;"
            "const msgs = {};"
            "for (const [k, f] of Object.entries({unknown:'Xx2', unbalanced:'Ca(OH2', empty:'   ', bad:'h2o'})) {"
            "  try { C.parseFormula(f); msgs[k] = ''; } catch (e) { msgs[k] = e.message; }"
            "}"
            "console.log(JSON.stringify(msgs));"
        )
        data = json.loads(out)
        self.assertIn("inconnu", data["unknown"])
        self.assertIn("Parenthèses", data["unbalanced"])
        self.assertIn("vide", data["empty"])
        self.assertNotEqual(data["bad"], "")

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_solution_and_dilution(self):
        out = run_node(
            "require('./docs/js/chem.js');"
            "const C = globalThis.ChemCalc;"
            "console.log(JSON.stringify({"
            "prep:C.solutionPrep({C:0.5, M:106, V:0.25}),"
            "d1:C.dilution({C1:2, V1:10, C2:0.5}),"
            "d2:C.dilution({C1:2, V1:10, V2:40}),"
            "d3:C.dilution({C1:2, C2:0.5, V2:40})}));"
        )
        data = json.loads(out)
        self.assertAlmostEqual(data["prep"]["mass"], 13.25)
        self.assertAlmostEqual(data["d1"]["V2"], 40.0)
        self.assertEqual(data["d1"]["solved"], "V2")
        self.assertAlmostEqual(data["d2"]["C2"], 0.5)
        self.assertAlmostEqual(data["d3"]["V1"], 10.0)


if __name__ == "__main__":
    unittest.main()
