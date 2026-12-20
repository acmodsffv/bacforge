#!/usr/bin/env python3
"""
Unit tests for bacforge home.js functionality
"""

import unittest
import os
import sys

# Add the project root to the path so we can import modules
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/..')

class TestHomeJS(unittest.TestCase):
    """Test cases for home.js functionality"""
    
    def test_home_js_exists(self):
        """Test that home.js file exists"""
        self.assertTrue(os.path.exists('docs/js/home.js'), "home.js file should exist")
    
    def test_home_js_structure(self):
        """Test that home.js has the expected structure"""
        with open('docs/js/home.js', 'r') as f:
            content = f.read()
        
        # Check for key functions
        self.assertIn('updateExamCountdown', content, "home.js should contain updateExamCountdown function")
        self.assertIn('createQuickJumpCards', content, "home.js should contain createQuickJumpCards function")
        self.assertIn('updateStudyStreak', content, "home.js should contain updateStudyStreak function")
        self.assertIn('updateMasteryProgress', content, "home.js should contain updateMasteryProgress function")
        self.assertIn('displayMotivationalTip', content, "home.js should contain displayMotivationalTip function")
        
        # Check for key variables
        self.assertIn('EXAM_DATE_KEY', content, "home.js should contain EXAM_DATE_KEY constant")
        self.assertIn('STUDY_STREAK_KEY', content, "home.js should contain STUDY_STREAK_KEY constant")
        self.assertIn('MOTIVATIONAL_TIP_KEY', content, "home.js should contain MOTIVATIONAL_TIP_KEY constant")
        
        # Check for exam date
        self.assertIn('2026-06-15', content, "home.js should contain exam date 2026-06-15")
    
    def test_html_has_home_features(self):
        """Test that index.html includes home panel features"""
        with open('docs/index.html', 'r') as f:
            content = f.read()
        
        # Check for countdown element
        self.assertIn('id="exam-countdown"', content, "index.html should contain exam countdown element")
        
        # Check for study streak element
        self.assertIn('id="study-streak"', content, "index.html should contain study streak element")
        
        # Check for mastery progress elements
        self.assertIn('id="mastery-progress"', content, "index.html should contain mastery progress element")
        self.assertIn('id="mastery-text"', content, "index.html should contain mastery text element")
        
        # Check for motivational tip element
        self.assertIn('id="motivational-tip"', content, "index.html should contain motivational tip element")
        
        # Check for quick jump cards container
        self.assertIn('id="quick-jump-cards"', content, "index.html should contain quick jump cards container")
        
        # Check that home.js is included in the script tags
        self.assertIn('js/home.js', content, "index.html should include home.js script")

if __name__ == '__main__':
    unittest.main()