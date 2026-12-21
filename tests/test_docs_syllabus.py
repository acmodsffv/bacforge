from pathlib import Path
import json
import unittest

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
DATA = DOCS / "data"


class TestDocsSyllabus(unittest.TestCase):
    def test_syllabus_math_exists(self) -> None:
        """Test that the math syllabus file exists"""
        self.assertTrue((DATA / "syllabus_math.json").is_file())

    def test_syllabus_pc_exists(self) -> None:
        """Test that the physics and chemistry syllabus file exists"""
        self.assertTrue((DATA / "syllabus_pc.json").is_file())

    def test_syllabus_math_structure(self) -> None:
        """Test that the math syllabus has correct structure and data"""
        with open(DATA / "syllabus_math.json", "r", encoding="utf-8") as f:
            math_data = json.load(f)
        
        # Check that it's a list
        self.assertIsInstance(math_data, list)
        
        # Check that we have 10 chapters
        self.assertEqual(len(math_data), 10)
        
        # Check structure of each chapter
        for chapter in math_data:
            self.assertIn("id", chapter)
            self.assertIn("title", chapter)
            self.assertIn("semester", chapter)
            self.assertIn("hours", chapter)
            self.assertIn("key_topics", chapter)
            
            # Validate types
            self.assertIsInstance(chapter["id"], str)
            self.assertIsInstance(chapter["title"], str)
            self.assertIn(chapter["semester"], [1, 2])
            self.assertIsInstance(chapter["hours"], int)
            self.assertIsInstance(chapter["key_topics"], list)
            
            # Check that key_topics is not empty
            self.assertGreater(len(chapter["key_topics"]), 0)

    def test_syllabus_pc_structure(self) -> None:
        """Test that the physics and chemistry syllabus has correct structure and data"""
        with open(DATA / "syllabus_pc.json", "r", encoding="utf-8") as f:
            pc_data = json.load(f)
        
        # Check that it's a list
        self.assertIsInstance(pc_data, list)
        
        # Check that we have 12 chapters
        self.assertEqual(len(pc_data), 12)
        
        # Check structure of each chapter
        for chapter in pc_data:
            self.assertIn("id", chapter)
            self.assertIn("title", chapter)
            self.assertIn("semester", chapter)
            self.assertIn("hours", chapter)
            self.assertIn("key_topics", chapter)
            
            # Validate types
            self.assertIsInstance(chapter["id"], str)
            self.assertIsInstance(chapter["title"], str)
            self.assertIn(chapter["semester"], [1, 2])
            self.assertIsInstance(chapter["hours"], int)
            self.assertIsInstance(chapter["key_topics"], list)
            
            # Check that key_topics is not empty
            self.assertGreater(len(chapter["key_topics"]), 0)

    def test_syllabus_other_structure(self) -> None:
        """Test the SVT, Philosophy, French and English syllabus file"""
        path = DATA / "syllabus_other.json"
        self.assertTrue(path.is_file())
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
        self.assertIsInstance(data, list)
        subjects = {s["id"]: s for s in data}
        self.assertEqual(set(subjects.keys()), {"svt", "philosophy", "french", "english"})
        expected_coeff = {"svt": 2, "philosophy": 2, "french": 2, "english": 2}
        for sid, subj in subjects.items():
            self.assertEqual(subj["coefficient"], expected_coeff[sid])
            self.assertTrue(subj["title"].strip())
            self.assertIsInstance(subj["chapters"], list)
            self.assertGreaterEqual(len(subj["chapters"]), 4)
            for chapter in subj["chapters"]:
                for key in ("id", "title", "semester", "hours", "key_topics"):
                    self.assertIn(key, chapter)
                self.assertIn(chapter["semester"], [1, 2])
                self.assertIsInstance(chapter["hours"], int)
                self.assertGreater(len(chapter["key_topics"]), 0)

    def test_seven_subjects_total(self) -> None:
        """7 subjects across math + pc + other syllabus files"""
        math_data = json.loads((DATA / "syllabus_math.json").read_text(encoding="utf-8"))
        pc_data = json.loads((DATA / "syllabus_pc.json").read_text(encoding="utf-8"))
        other = json.loads((DATA / "syllabus_other.json").read_text(encoding="utf-8"))
        chem_ids = {"atomic_structure", "chemical_reactions", "acids_basics", "solution_chemistry", "organic_chemistry"}
        chem_count = sum(1 for c in pc_data if c["id"] in chem_ids)
        phys_count = len(pc_data) - chem_count
        self.assertGreater(len(math_data), 0)
        self.assertEqual(phys_count, 7)
        self.assertEqual(chem_count, 5)
        self.assertEqual(1 + 1 + 1 + len(other), 7)


if __name__ == "__main__":
    unittest.main()