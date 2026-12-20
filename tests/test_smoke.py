import sys
from pathlib import Path
import unittest

SRC = Path(__file__).resolve().parents[1] / "src"
if str(SRC) not in sys.path:
    sys.path.insert(0, str(SRC))

import bacforge


class TestSmoke(unittest.TestCase):
    def test_version(self) -> None:
        self.assertTrue(isinstance(bacforge.__version__, str) and len(bacforge.__version__) > 0)


if __name__ == "__main__":
    unittest.main()
