"""
Unit tests for bacforge models.
"""

import unittest
from datetime import datetime
from src.bacforge.models import (
    Topic, StudySession, Flashcard, ExamRecord, ExamMistake, to_dict
)


class TestModels(unittest.TestCase):
    
    def test_topic_model(self):
        """Test Topic dataclass creation and to_dict method."""
        topic = Topic(
            id=1,
            subject="math",
            title="Calculus",
            coefficient=3.0,
            weight=0.25,
            semester=1,
            estimated_hours=40,
            mastery=75
        )
        
        self.assertEqual(topic.id, 1)
        self.assertEqual(topic.subject, "math")
        self.assertEqual(topic.title, "Calculus")
        self.assertEqual(topic.coefficient, 3.0)
        self.assertEqual(topic.weight, 0.25)
        self.assertEqual(topic.semester, 1)
        self.assertEqual(topic.estimated_hours, 40)
        self.assertEqual(topic.mastery, 75)
        
        # Test to_dict method
        topic_dict = topic.to_dict()
        self.assertIsInstance(topic_dict, dict)
        self.assertEqual(topic_dict['id'], 1)
        self.assertEqual(topic_dict['subject'], "math")
        self.assertEqual(topic_dict['title'], "Calculus")
        self.assertEqual(topic_dict['coefficient'], 3.0)
        self.assertEqual(topic_dict['weight'], 0.25)
        self.assertEqual(topic_dict['semester'], 1)
        self.assertEqual(topic_dict['estimated_hours'], 40)
        self.assertEqual(topic_dict['mastery'], 75)
    
    def test_study_session_model(self):
        """Test StudySession dataclass creation and to_dict method."""
        start_time = datetime(2023, 10, 15, 14, 30)
        end_time = datetime(2023, 10, 15, 16, 15)
        
        session = StudySession(
            id=1,
            topic_id=5,
            start_time=start_time,
            end_time=end_time,
            duration_minutes=90,
            subject="physics",
            notes="Reviewed mechanics and thermodynamics"
        )
        
        self.assertEqual(session.id, 1)
        self.assertEqual(session.topic_id, 5)
        self.assertEqual(session.start_time, start_time)
        self.assertEqual(session.end_time, end_time)
        self.assertEqual(session.duration_minutes, 90)
        self.assertEqual(session.subject, "physics")
        self.assertEqual(session.notes, "Reviewed mechanics and thermodynamics")
        
        # Test to_dict method
        session_dict = session.to_dict()
        self.assertIsInstance(session_dict, dict)
        self.assertEqual(session_dict['id'], 1)
        self.assertEqual(session_dict['topic_id'], 5)
        self.assertEqual(session_dict['start_time'], start_time)
        self.assertEqual(session_dict['end_time'], end_time)
        self.assertEqual(session_dict['duration_minutes'], 90)
        self.assertEqual(session_dict['subject'], "physics")
        self.assertEqual(session_dict['notes'], "Reviewed mechanics and thermodynamics")
    
    def test_flashcard_model(self):
        """Test Flashcard dataclass creation and to_dict method."""
        flashcard = Flashcard(
            id=1,
            topic_id=3,
            question="What is the derivative of x^2?",
            answer="2x",
            subject="math",
            difficulty=3,
            next_review=datetime(2023, 10, 20),
            interval=5,
            ease=2.5,
            repetitions=2
        )
        
        self.assertEqual(flashcard.id, 1)
        self.assertEqual(flashcard.topic_id, 3)
        self.assertEqual(flashcard.question, "What is the derivative of x^2?")
        self.assertEqual(flashcard.answer, "2x")
        self.assertEqual(flashcard.subject, "math")
        self.assertEqual(flashcard.difficulty, 3)
        self.assertEqual(flashcard.next_review, datetime(2023, 10, 20))
        self.assertEqual(flashcard.interval, 5)
        self.assertEqual(flashcard.ease, 2.5)
        self.assertEqual(flashcard.repetitions, 2)
        
        # Test to_dict method
        flashcard_dict = flashcard.to_dict()
        self.assertIsInstance(flashcard_dict, dict)
        self.assertEqual(flashcard_dict['id'], 1)
        self.assertEqual(flashcard_dict['topic_id'], 3)
        self.assertEqual(flashcard_dict['question'], "What is the derivative of x^2?")
        self.assertEqual(flashcard_dict['answer'], "2x")
        self.assertEqual(flashcard_dict['subject'], "math")
        self.assertEqual(flashcard_dict['difficulty'], 3)
        self.assertEqual(flashcard_dict['next_review'], datetime(2023, 10, 20))
        self.assertEqual(flashcard_dict['interval'], 5)
        self.assertEqual(flashcard_dict['ease'], 2.5)
        self.assertEqual(flashcard_dict['repetitions'], 2)
    
    def test_exam_record_model(self):
        """Test ExamRecord dataclass creation and to_dict method."""
        exam_date = datetime(2023, 12, 15)
        
        exam = ExamRecord(
            id=1,
            subject="chemistry",
            exam_date=exam_date,
            score=85.0,
            max_score=100.0,
            notes="Good performance overall"
        )
        
        self.assertEqual(exam.id, 1)
        self.assertEqual(exam.subject, "chemistry")
        self.assertEqual(exam.exam_date, exam_date)
        self.assertEqual(exam.score, 85.0)
        self.assertEqual(exam.max_score, 100.0)
        self.assertEqual(exam.notes, "Good performance overall")
        
        # Test to_dict method
        exam_dict = exam.to_dict()
        self.assertIsInstance(exam_dict, dict)
        self.assertEqual(exam_dict['id'], 1)
        self.assertEqual(exam_dict['subject'], "chemistry")
        self.assertEqual(exam_dict['exam_date'], exam_date)
        self.assertEqual(exam_dict['score'], 85.0)
        self.assertEqual(exam_dict['max_score'], 100.0)
        self.assertEqual(exam_dict['notes'], "Good performance overall")
    
    def test_exam_mistake_model(self):
        """Test ExamMistake dataclass creation and to_dict method."""
        mistake = ExamMistake(
            id=1,
            exam_id=5,
            topic_id=2,
            mistake_type="calcul",
            description="Incorrect calculation in integral",
            notes="Forgot to apply chain rule"
        )
        
        self.assertEqual(mistake.id, 1)
        self.assertEqual(mistake.exam_id, 5)
        self.assertEqual(mistake.topic_id, 2)
        self.assertEqual(mistake.mistake_type, "calcul")
        self.assertEqual(mistake.description, "Incorrect calculation in integral")
        self.assertEqual(mistake.notes, "Forgot to apply chain rule")
        
        # Test to_dict method
        mistake_dict = mistake.to_dict()
        self.assertIsInstance(mistake_dict, dict)
        self.assertEqual(mistake_dict['id'], 1)
        self.assertEqual(mistake_dict['exam_id'], 5)
        self.assertEqual(mistake_dict['topic_id'], 2)
        self.assertEqual(mistake_dict['mistake_type'], "calcul")
        self.assertEqual(mistake_dict['description'], "Incorrect calculation in integral")
        self.assertEqual(mistake_dict['notes'], "Forgot to apply chain rule")
    
    def test_to_dict_helper_function(self):
        """Test the generic to_dict helper function."""
        # Test with Topic
        topic = Topic(
            id=1,
            subject="math",
            title="Calculus",
            coefficient=3.0,
            weight=0.25,
            semester=1,
            estimated_hours=40
        )
        
        result = to_dict(topic)
        self.assertIsInstance(result, dict)
        self.assertEqual(result['id'], 1)
        self.assertEqual(result['subject'], "math")
        
        # Test with StudySession
        start_time = datetime(2023, 10, 15, 14, 30)
        end_time = datetime(2023, 10, 15, 16, 15)
        session = StudySession(
            id=1,
            topic_id=5,
            start_time=start_time,
            end_time=end_time,
            duration_minutes=90,
            subject="physics"
        )
        
        result = to_dict(session)
        self.assertIsInstance(result, dict)
        self.assertEqual(result['id'], 1)
        self.assertEqual(result['subject'], "physics")


if __name__ == '__main__':
    unittest.main()