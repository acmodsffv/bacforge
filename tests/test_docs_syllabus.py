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


if __name__ == "__main__":
    unittest.main()