import json
import unittest

from helpers import node_available, read_doc, run_node


class TestDocsCards(unittest.TestCase):
    def test_cards_js_exists(self):
        src = read_doc("js/cards.js")
        for token in ["CardsEngine", "function sm2(", "SM-2", "toAnkiCSV", "localStorage",
                      "panel-cards", "STATE_KEY", "CUSTOM_KEY", "flashcard", "cards-export"]:
            self.assertIn(token, src)

    def test_cards_wired_in_index(self):
        html = read_doc("index.html")
        self.assertIn('id="panel-cards"', html)
        self.assertIn('src="js/cards.js"', html)
        self.assertIn('src="js/app.js"', html)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_sm2_progression(self):
        out = run_node(
            "require('./docs/js/cards.js');"
            "const E = globalThis.CardsEngine;"
            "const now = new Date(2026, 0, 10, 12).getTime();"
            "const day = 24*60*60*1000;"
            "const s1 = E.sm2(null, 4, now);"
            "const s2 = E.sm2(s1, 4, now);"
            "const s3 = E.sm2(s2, 4, now);"
            "const s4 = E.sm2(s3, 5, now);"
            "const fail = E.sm2(s4, 0, now);"
            "console.log(JSON.stringify({s1, s2, s3, s4, fail, base:E.todayISO(now), day}));"
        )
        data = json.loads(out)
        base = data["base"]
        day = data["day"]
        self.assertEqual(data["s1"]["repetitions"], 1)
        self.assertEqual(data["s1"]["interval"], 1)
        self.assertAlmostEqual(data["s1"]["ease"], 2.5)
        self.assertEqual(data["s1"]["due"], base + day)
        self.assertEqual(data["s2"]["repetitions"], 2)
        self.assertEqual(data["s2"]["interval"], 6)
        self.assertEqual(data["s3"]["repetitions"], 3)
        self.assertEqual(data["s3"]["interval"], 15)
        self.assertAlmostEqual(data["s3"]["ease"], 2.5)
        self.assertGreater(data["s4"]["ease"], 2.5)
        self.assertEqual(data["s4"]["repetitions"], 4)
        self.assertEqual(data["fail"]["repetitions"], 0)
        self.assertEqual(data["fail"]["interval"], 1)
        self.assertEqual(data["fail"]["due"], base + day)

    @unittest.skipUnless(node_available(), "node is not installed")
    def test_anki_csv_and_filters(self):
        out = run_node(
            "require('./docs/js/cards.js');"
            "const E = globalThis.CardsEngine;"
            "const cards = ["
            "{id:'a', subject:'math', front:'a \"b\"', back:'c,d'},"
            "{id:'b', subject:'chem', front:'pH؟', back:'-log C'}];"
            "const csv = E.toAnkiCSV(cards);"
            "console.log(JSON.stringify({"
            "lines:csv.trim().split('\\n'), "
            "math:E.filterCards(cards,'math','').map(c=>c.id), "
            "search:E.filterCards(cards,'all','log').map(c=>c.id)}));"
        )
        data = json.loads(out)
        self.assertEqual(data["lines"][0], "#separator:Comma")
        self.assertIn('"a ""b""","c,d"', data["lines"])
        self.assertIn('"pH؟","-log C"', data["lines"])
        self.assertEqual(data["math"], ["a"])
        self.assertEqual(data["search"], ["b"])


if __name__ == "__main__":
    unittest.main()
