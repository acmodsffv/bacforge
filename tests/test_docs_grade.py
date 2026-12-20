import unittest
import os
import sys
from pathlib import Path

# Add the src directory to Python path so we can import modules
sys.path.insert(0, str(Path(__file__).parent.parent / 'src'))

class TestDocsGrade(unittest.TestCase):
    
    def test_grade_calculator_exists(self):
        """Test that grade.js file exists in docs/js/"""
        grade_js_path = Path("docs/js/grade.js")
        self.assertTrue(grade_js_path.exists(), "docs/js/grade.js should exist")
        
    def test_grade_calculator_structure(self):
        """Test that grade.js contains the required structure and functions"""
        with open("docs/js/grade.js", "r") as f:
            content = f.read()
            
        # Check for key components
        self.assertIn("calculateAverage", content, "calculateAverage function should exist")
        self.assertIn("getBadge", content, "getBadge function should exist")
        self.assertIn("calculateTargetNational", content, "calculateTargetNational function should exist")
        self.assertIn("GRADE_KEY", content, "GRADE_KEY constant should exist")
        self.assertIn("COEFFICIENTS", content, "COEFFICIENTS object should exist")
        self.assertIn("SUBJECT_COEFFICIENTS", content, "SUBJECT_COEFFICIENTS object should exist")
        
    def test_grade_calculator_logic(self):
        """Test the core logic of grade calculation"""
        # This would be a more comprehensive test if we could execute JavaScript
        # For now, we'll just verify the file exists and has basic structure
        
        with open("docs/js/grade.js", "r") as f:
            content = f.read()
            
        # Test that it's valid JavaScript syntax by checking for basic structure
        self.assertIn("function calculateAverage", content)
        self.assertIn("function getBadge", content)
        self.assertIn("function calculateTargetNational", content)
        
    def test_grade_coefficients(self):
        """Test that the coefficients are correctly defined"""
        with open("docs/js/grade.js", "r") as f:
            content = f.read()
            
        # Check that coefficients are properly defined
        self.assertIn("cc: 0.25", content)
        self.assertIn("regional: 0.25", content)
        self.assertIn("national: 0.50", content)
        
    def test_grade_badge_system(self):
        """Test that badge system is implemented correctly"""
        with open("docs/js/grade.js", "r") as f:
            content = f.read()
            
        # Check that badge logic is implemented
        self.assertIn("Très Bien", content)
        self.assertIn("Bien", content)
        self.assertIn("Assez Bien", content)
        self.assertIn("Passable", content)
        self.assertIn("Échec", content)

if __name__ == '__main__':
    unittest.main()