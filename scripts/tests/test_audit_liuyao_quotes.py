import importlib.util
from pathlib import Path
import unittest

script = Path(__file__).resolve().parents[1] / 'audit-liuyao-quotes.py'
spec = importlib.util.spec_from_file_location('quote_screen', script)
screen = importlib.util.module_from_spec(spec)
spec.loader.exec_module(screen)


class QuoteScreenTest(unittest.TestCase):
    books = {'book.md': ['日月相合', '休囚有氣', '卦之動靜', '用神為主']}

    def test_limits_screen_to_cited_lines_and_requires_an_anchor(self):
        self.assertFalse(screen.quote_located('書 (book.md:1)', '用神為主', self.books))
        self.assertFalse(screen.quote_located('書 (book.md)', '用神為主', self.books))
        self.assertFalse(screen.quote_located('書 (book.md:5)', '用神為主', self.books))

    def test_respects_ellipsis_order_and_disjoint_ranges(self):
        source = '書 (book.md:1,4)'
        self.assertTrue(screen.quote_located(source, '日月相合…用神為主', self.books))
        self.assertFalse(screen.quote_located(source, '用神為主…日月相合', self.books))
        self.assertFalse(screen.quote_located(source, '合用神', self.books))
        self.assertTrue(screen.quote_located('書 (book.md:1–2)', '相合，休囚', self.books))
