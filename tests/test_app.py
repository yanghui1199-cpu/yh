"""Unit tests for the app module."""

import unittest

from app import add, is_even, reverse_string


class TestApp(unittest.TestCase):
    """Test cases for utility functions in app.py."""

    def test_add_integers_and_zero(self) -> None:
        """Test add with positive, negative, zero, and large integers."""
        self.assertEqual(add(2, 3), 5)
        self.assertEqual(add(-1, 1), 0)
        self.assertEqual(add(-5, -7), -12)
        self.assertEqual(add(0, 0), 0)
        self.assertEqual(add(0, 42), 42)
        self.assertEqual(add(-7, 0), -7)

        large = 10**30
        self.assertEqual(add(large, 2 * large), 3 * large)
        self.assertEqual(add(-large, large), 0)

    def test_add_floats_and_mixed_numbers(self) -> None:
        """Test add with floating-point and mixed int/float inputs."""
        self.assertAlmostEqual(add(1.5, 2.25), 3.75)
        self.assertAlmostEqual(add(0.1, 0.2), 0.3)
        self.assertAlmostEqual(add(-2.5, -1.5), -4.0)
        self.assertAlmostEqual(add(0.0, 3.5), 3.5)
        self.assertAlmostEqual(add(2, 3.5), 5.5)
        self.assertAlmostEqual(add(3.5, 2), 5.5)

    def test_add_invalid_types_raise_type_error(self) -> None:
        """Test add rejects bool and non-numeric types with TypeError."""
        invalid_pairs = [
            (True, 1),
            (1, False),
            (True, False),
            (False, 0.0),
            ("1", 2),
            (1, "2"),
            ("a", "b"),
            (None, 1),
            (1, None),
            (None, None),
            ([1], [2]),
            ([1], 2),
            (2, [1]),
            ({"a": 1}, 2),
        ]
        for a, b in invalid_pairs:
            with self.subTest(a=a, b=b):
                with self.assertRaises(TypeError):
                    add(a, b)  # type: ignore[arg-type]

    def test_add_non_finite_floats_raise_value_error(self) -> None:
        """Test add rejects NaN and positive/negative infinity."""
        non_finite_pairs = [
            (float("nan"), 1),
            (1, float("nan")),
            (float("nan"), float("nan")),
            (float("inf"), 1),
            (1, float("inf")),
            (float("-inf"), 1),
            (1, float("-inf")),
            (float("inf"), float("-inf")),
        ]
        for a, b in non_finite_pairs:
            with self.subTest(a=a, b=b):
                with self.assertRaises(ValueError):
                    add(a, b)

    def test_is_even_normal_and_boundary(self) -> None:
        """Test is_even with zero, positive, negative, and large ints."""
        even_cases = [0, 2, 4, 100, -2, -4, -100, 10**30, -(10**30)]
        for value in even_cases:
            with self.subTest(value=value):
                self.assertTrue(is_even(value))

        odd_cases = [1, 3, 99, -1, -5, -99, 10**30 + 1, -(10**30) - 1]
        for value in odd_cases:
            with self.subTest(value=value):
                self.assertFalse(is_even(value))

    def test_is_even_invalid_types_raise_type_error(self) -> None:
        """Test is_even rejects bool, float, str, None, and containers."""
        invalid_values = [
            True,
            False,
            0.0,
            2.0,
            2.5,
            -4.0,
            float("inf"),
            float("nan"),
            "2",
            "",
            None,
            [2],
        ]
        for value in invalid_values:
            with self.subTest(value=value):
                with self.assertRaises(TypeError):
                    is_even(value)  # type: ignore[arg-type]

    def test_reverse_string_normal_and_boundary(self) -> None:
        """Test reverse_string with empty, single, punctuated, and Unicode."""
        cases = [
            ("", ""),
            ("a", "a"),
            ("中", "中"),
            ("hello", "olleh"),
            ("Python 3", "3 nohtyP"),
            ("Hello, World!", "!dlroW ,olleH"),
            ("  ab c  ", "  c ba  "),
            ("madam", "madam"),
            ("racecar", "racecar"),
            ("上海自来水来自海上", "上海自来水来自海上"),
            ("你好世界", "界世好你"),
            ("Py世界!", "!界世yP"),
            ("café", "éfac"),
            ("🚀🔥🎉", "🎉🔥🚀"),
        ]
        for text, expected in cases:
            with self.subTest(text=text):
                self.assertEqual(reverse_string(text), expected)

    def test_reverse_string_invalid_types_raise_type_error(self) -> None:
        """Test reverse_string rejects non-str inputs with TypeError."""
        invalid_values = [
            None,
            0,
            123,
            3.14,
            True,
            ["a", "b"],
            [],
            b"hello",
            b"",
        ]
        for value in invalid_values:
            with self.subTest(value=value):
                with self.assertRaises(TypeError):
                    reverse_string(value)  # type: ignore[arg-type]


if __name__ == "__main__":
    unittest.main()
