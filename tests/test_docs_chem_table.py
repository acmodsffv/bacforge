import json
import unittest

from helpers import node_available, read_doc, run_node


class TestDocsChemTable(unittest.TestCase):
    def test_advancement_in_chem_js(self):
        src = read_doc("js/chem.js")
        for token in ["parseEquation", "advancementTable", "xmax", "limiting", "chem-table", "adv-table", "Tableau d'avancement"]:
            self.assertIn(token, src)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_parse_equation(self):
        out = run_node(
            "require('./docs/js/chem.js');"
            "const C = globalThis.ChemCalc;"
            "console.log(JSON.stringify({"
            "a:C.parseEquation('N2 + 3H2 -> 2NH3'),"
            "b:C.parseEquation('2 H2 + O2 = 2 H2O'),"
            "c:C.parseEquation('CH4 + 2O2 → CO2 + 2H2O')}));"
        )
        data = json.loads(out)
        self.assertEqual(data["a"]["reactants"], [{"coeff": 1, "formula": "N2"}, {"coeff": 3, "formula": "H2"}])
        self.assertEqual(data["a"]["products"], [{"coeff": 2, "formula": "NH3"}])
        self.assertEqual(data["b"]["reactants"][0], {"coeff": 2, "formula": "H2"})
        self.assertEqual(len(data["c"]["products"]), 2)
        self.assertEqual(data["c"]["reactants"][1], {"coeff": 2, "formula": "O2"})

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_advancement_table_limiting_reagent(self):
        out = run_node(
            "require('./docs/js/chem.js');"
            "const C = globalThis.ChemCalc;"
            "console.log(JSON.stringify({"
            "a:C.advancementTable({equation:'N2 + 3H2 -> 2NH3', initialMoles:[1, 3]}),"
            "b:C.advancementTable({equation:'N2 + 3H2 -> 2NH3', initialMoles:[0.5, 3]}),"
            "c:C.advancementTable({equation:'2 H2 + O2 -> 2 H2O', initialMoles:[4, 3]})}));"
        )
        data = json.loads(out)
        a = data["a"]
        self.assertAlmostEqual(a["xmax"], 1.0)
        self.assertEqual(a["limiting"], "N2")
        finals_a = {r["formula"]: r["final"] for r in a["rows"]}
        self.assertAlmostEqual(finals_a["N2"], 0.0)
        self.assertAlmostEqual(finals_a["H2"], 0.0)
        self.assertAlmostEqual(finals_a["NH3"], 2.0)
        self.assertEqual([r["type"] for r in a["rows"]], ["reactant", "reactant", "product"])

        b = data["b"]
        self.assertAlmostEqual(b["xmax"], 0.5)
        self.assertEqual(b["limiting"], "N2")
        finals_b = {r["formula"]: r["final"] for r in b["rows"]}
        self.assertAlmostEqual(finals_b["H2"], 1.5)
        self.assertAlmostEqual(finals_b["NH3"], 1.0)

        c = data["c"]
        self.assertAlmostEqual(c["xmax"], 2.0)
        self.assertEqual(c["limiting"], "H2")
        finals_c = {r["formula"]: r["final"] for r in c["rows"]}
        self.assertAlmostEqual(finals_c["O2"], 1.0)
        self.assertAlmostEqual(finals_c["H2O"], 4.0)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_advancement_errors(self):
        out = run_node(
            "require('./docs/js/chem.js');"
            "const C = globalThis.ChemCalc; let msg='';"
            "try { C.advancementTable({equation:'N2 + 3H2 -> 2NH3', initialMoles:[1]}); } catch (e) { msg = e.message; }"
            "console.log(msg);"
        )
        self.assertIn("2", out)


if __name__ == "__main__":
    unittest.main()
