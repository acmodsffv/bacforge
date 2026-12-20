"""
Data models for bacforge application.
This module defines the core data structures using Python dataclasses.
"""

from dataclasses import dataclass, asdict
from typing import Optional, List
from datetime import datetime


@dataclass
class Topic:
    """A topic within a subject."""
    id: int
    subject: str
    title: str
    coefficient: float
    weight: float
    semester: int
    estimated_hours: int
    mastery: Optional[int] = None
    
    def to_dict(self) -> dict:
        """Convert Topic instance to dictionary."""
        return asdict(self)


@dataclass
class StudySession:
    """A study session log entry."""
    id: int
    topic_id: int
    start_time: datetime
    end_time: datetime
    duration_minutes: int
    subject: str
    notes: Optional[str] = None
    
    def to_dict(self) -> dict:
        """Convert StudySession instance to dictionary."""
        return asdict(self)


@dataclass
class Flashcard:
    """A flashcard for spaced repetition."""
    id: int
    topic_id: int
    question: str
    answer: str
    subject: str
    difficulty: Optional[int] = None  # 1-5 scale
    next_review: Optional[datetime] = None
    interval: Optional[int] = None  # days until next review
    ease: Optional[float] = None  # ease factor
    repetitions: Optional[int] = None  # number of reviews
    
    def to_dict(self) -> dict:
        """Convert Flashcard instance to dictionary."""
        return asdict(self)


@dataclass
class ExamRecord:
    """A record of an exam taken."""
    id: int
    subject: str
    exam_date: datetime
    score: float
    max_score: float
    notes: Optional[str] = None
    
    def to_dict(self) -> dict:
        """Convert ExamRecord instance to dictionary."""
        return asdict(self)


@dataclass
class ExamMistake:
    """A mistake made during an exam."""
    id: int
    exam_id: int
    topic_id: int
    mistake_type: str  # e.g., 'calcul', 'justification', 'units', 'sign', 'method', 'time'
    description: Optional[str] = None
    notes: Optional[str] = None
    
    def to_dict(self) -> dict:
        """Convert ExamMistake instance to dictionary."""
        return asdict(self)


def to_dict(obj) -> dict:
    """
    Generic helper function to convert any model instance to dictionary.
    
    Args:
        obj: An instance of one of the dataclass models
        
    Returns:
        Dictionary representation of the object
    """
    if hasattr(obj, 'to_dict'):
        return obj.to_dict()
    else:
        return asdict(obj)