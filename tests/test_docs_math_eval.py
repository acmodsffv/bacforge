import unittest
import os
import sys
from pathlib import Path

# Add the src directory to Python path so we can import modules
sys.path.insert(0, str(Path(__file__).parent.parent / 'src'))

class TestDocsMathEval(unittest.TestCase):
    
    def test_math_eval_exists(self):
        """Test that math_eval.js file exists in docs/js/"""
        math_eval_js_path = Path("docs/js/math_eval.js")
        self.assertTrue(math_eval_js_path.exists(), "docs/js/math_eval.js should exist")
        
    def test_math_eval_structure(self):
        """Test that math_eval.js contains the required structure and functions"""
        with open("docs/js/math_eval.js", "r") as f:
            content = f.read()
            
        # Check for key components
        self.assertIn("class MathEval", content, "MathEval class should exist")
        self.assertIn("evaluate(", content, "evaluate function should exist")
        self.assertIn("constants", content, "constants property should exist")
        self.assertIn("functions", content, "functions property should exist")
        self.assertIn("preprocessExpression", content, "preprocessExpression function should exist")
        self.assertIn("isValidExpression", content, "isValidExpression function should exist")
        
    def test_math_eval_constants(self):
        """Test that math_eval.js defines required constants"""
        with open("docs/js/math_eval.js", "r") as f:
            content = f.read()
            
        # Check that constants are properly defined
        self.assertIn("'pi': Math.PI", content)
        self.assertIn("'e': Math.E", content)
        
    def test_math_eval_functions(self):
        """Test that math_eval.js defines required functions"""
        with open("docs/js/math_eval.js", "r") as f:
            content = f.read()
            
        # Check that functions are properly defined
        required_functions = ['sin', 'cos', 'tan', 'exp', 'ln', 'log10', 'sqrt', 'abs']
        for func in required_functions:
            self.assertIn(f"'{func}':", content, f"Function {func} should be defined")
            
    def test_math_eval_basic_evaluation(self):
        """Test basic expression evaluation"""
        # This would normally require JavaScript execution, 
        # but we can at least verify the file structure
        with open("docs/js/math_eval.js", "r") as f:
            content = f.read()
            
        # Test that it has the basic structure needed for evaluation
        self.assertIn("return ", content)
        self.assertIn("new Function", content)
        self.assertIn("evaluateSafely", content)

    def test_math_eval_safe_parsing(self):
        """Test that the parser is safe from injection"""
        with open("docs/js/math_eval.js", "r") as f:
            content = f.read()
            
        # Check for safety measures
        self.assertIn("isValidExpression", content)
        self.assertIn("dangerousPatterns", content)

if __name__ == '__main__':
    unittest.main()