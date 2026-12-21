import json
import unittest

from helpers import DOCS

DATA = DOCS / "data"

FILES = {
    "math": ("formulas_math.json", 20),
    "physics": ("formulas_physics.json", 20),
    "chem": ("formulas_chem.json", 15),
}


class TestDocsFormulas(unittest.TestCase):
    def _load(self, name):
        path = DATA / name
        self.assertTrue(path.is_file(), f"{name} should exist")
        return json.loads(path.read_text(encoding="utf-8"))

    def test_formula_files_counts_and_schema(self):
        seen_ids = set()
        for subject, (name, expected) in FILES.items():
            cards = self._load(name)
            self.assertIsInstance(cards, list)
            self.assertEqual(len(cards), expected, f"{name} should hold {expected} flashcards")
            for card in cards:
                for key in ("id", "subject", "chapter", "front", "back"):
                    self.assertIn(key, card, f"{name}: missing {key}")
                    self.assertIsInstance(card[key], str)
                    self.assertTrue(card[key].strip(), f"{name}: empty {key}")
                self.assertEqual(card["subject"], subject)
                self.assertNotIn(card["id"], seen_ids, "card ids must be unique")
                seen_ids.add(card["id"])

    def test_formulas_cover_math_topics(self):
        cards = self._load("formulas_math.json")
        text = " ".join(c["front"] + " " + c["back"] + " " + c["chapter"] for c in cards)
        for topic in ["limits", "derivatives", "exponential_logarithmic", "integrals",
                      "complex_numbers", "sequences", "first_order_ode"]:
            self.assertIn(topic, text, f"math formulas should cover {topic}")

    def test_formulas_cover_physics_topics(self):
        cards = self._load("formulas_physics.json")
        chapters = {c["chapter"] for c in cards}
        for topic in ["rc", "rl", "rlc", "waves", "nuclear", "projectile", "newton", "pendulum"]:
            self.assertIn(topic, chapters, f"physics formulas should cover {topic}")

    def test_formulas_cover_chem_topics(self):
        cards = self._load("formulas_chem.json")
        chapters = {c["chapter"] for c in cards}
        for topic in ["kinetics", "ph", "titration", "equilibrium", "esterification", "nernst", "faraday"]:
            self.assertIn(topic, chapters, f"chemistry formulas should cover {topic}")


if __name__ == "__main__":
    unittest.main()
