"""
Configuration module for bacforge.

Defines default paths and Moroccan 2BAC PC official subject coefficients.
"""

import os
from pathlib import Path

# Default database path
DEFAULT_DB_PATH = Path.home() / ".bacforge" / "bacforge.db"

# Repository data directory
REPO_DATA_DIR = Path(__file__).parent.parent / "data"

# Environment variable for custom database path
BACFORGE_DB_ENV_VAR = "BACFORGE_DB"

# Moroccan 2BAC PC official subject coefficients
SUBJECT_COEFFICIENTS = {
    "math": 4,
    "physics": 3,
    "chemistry": 2,
    "svt": 2,
    "philosophy": 1,
    "english": 1,
    "french": 1
}