"""Unit tests for the app module."""

import unittest

from app import add, is_even, reverse_string


class TestApp(unittest.TestCase):
    """Test cases for utility functions in app.py."""

    def test_add(self) -> None:
        self.assertEqual(add(2, 3), 5)
        self.assertEqual(add(-1, 1), 0)
        self.assertAlmostEqual(add(1.5, 2.25), 3.75)

    def test_is_even(self) -> None:
        self.assertTrue(is_even(0))
        self.assertTrue(is_even(4))
        self.assertTrue(is_even(-2))
        self.assertFalse(is_even(3))
        self.assertFalse(is_even(-5))

    def test_reverse_string(self) -> None:
        self.assertEqual(reverse_string("hello"), "olleh")
        self.assertEqual(reverse_string(""), "")
        self.assertEqual(reverse_string("Python 3"), "3 nohtyP")


if __name__ == "__main__":
    unittest.main()
