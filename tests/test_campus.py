"""Checks for the campus edition (web/campus.html), a single self-contained page."""
import re
import unittest
from pathlib import Path

PAGE = Path(__file__).resolve().parent.parent / "web" / "campus.html"


class TestCampusEdition(unittest.TestCase):
    def setUp(self):
        self.assertTrue(PAGE.exists(), "web/campus.html is missing")
        self.html = PAGE.read_text(encoding="utf-8")

    def test_runs_offline(self):
        # no external scripts, stylesheets or fonts: the page must open with a double-click
        self.assertIsNone(re.search(r'<script[^>]+src=["\']https?:', self.html))
        self.assertIsNone(re.search(r'<link[^>]+href=["\']https?:', self.html))
        self.assertNotIn("fonts.googleapis.com", self.html)

    def test_contains_both_planners_and_the_teacher_choice(self):
        for needle in ("function astarK", "function bfsK", 'data-alg="astar"', 'data-alg="bfs"', "Lead with A*", "Lead with BFS"):
            self.assertIn(needle, self.html, needle)


if __name__ == "__main__":
    unittest.main()
