"""
Unit tests for bacforge config module.
"""

import os
import sys
import unittest
from pathlib import Path

# Add src to the Python path so we can import bacforge modules
sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from bacforge.config import (
    DEFAULT_DB_PATH,
    REPO_DATA_DIR,
    BACFORGE_DB_ENV_VAR,
    SUBJECT_COEFFICIENTS
)


class TestConfig(unittest.TestCase):
    def test_default_db_path(self):
        """Test that DEFAULT_DB_PATH is correctly set to ~/.bacforge/bacforge.db"""
        expected_path = Path.home() / ".bacforge" / "bacforge.db"
        self.assertEqual(DEFAULT_DB_PATH, expected_path)
        
    def test_repo_data_dir(self):
        """Test that REPO_DATA_DIR points to the correct location"""
        expected_path = Path(__file__).parent.parent / "src" / "data"
        self.assertEqual(REPO_DATA_DIR, expected_path)
        
    def test_bacforge_db_env_var(self):
        """Test that BACFORGE_DB_ENV_VAR is correctly set"""
        self.assertEqual(BACFORGE_DB_ENV_VAR, "BACFORGE_DB")
        
    def test_subject_coefficients(self):
        """Test that SUBJECT_COEFFICIENTS contains the correct Moroccan 2BAC PC subjects and coefficients"""
        expected_coefficients = {
            "math": 4,
            "physics": 3,
            "chemistry": 2,
            "svt": 2,
            "philosophy": 1,
            "english": 1,
            "french": 1
        }
        
        self.assertEqual(SUBJECT_COEFFICIENTS, expected_coefficients)
        
        # Check that all expected subjects are present
        expected_subjects = {"math", "physics", "chemistry", "svt", "philosophy", "english", "french"}
        actual_subjects = set(SUBJECT_COEFFICIENTS.keys())
        self.assertEqual(actual_subjects, expected_subjects)
        
        # Check that all coefficients are positive integers
        for subject, coefficient in SUBJECT_COEFFICIENTS.items():
            self.assertIsInstance(coefficient, int)
            self.assertGreater(coefficient, 0)


if __name__ == "__main__":
    unittest.main()