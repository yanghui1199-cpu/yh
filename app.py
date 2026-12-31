"""Lightweight core module with basic utility functions."""

import math
from typing import TypeAlias

Number: TypeAlias = int | float


def _validate_number(value: object, name: str) -> None:
    """Validate that a value is a finite int or float (excluding bool)."""
    # Note: bool is a subclass of int in Python, so reject it explicitly.
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise TypeError(
            f"Parameter '{name}' must be an int or float (excluding bool), "
            f"got {type(value).__name__}."
        )
    # Check float before math.isnan/math.isinf to avoid OverflowError on
    # arbitrarily large integers.
    if isinstance(value, float) and (math.isnan(value) or math.isinf(value)):
        raise ValueError(
            f"Parameter '{name}' must be a finite number, got {value!r}."
        )


def add(a: Number, b: Number) -> Number:
    """Return the sum of two finite numbers.

    Args:
        a: First addend (int or float, excluding bool, NaN, and infinity).
        b: Second addend (int or float, excluding bool, NaN, and infinity).

    Returns:
        The arithmetic sum of ``a`` and ``b``.

    Raises:
        TypeError: If ``a`` or ``b`` is a ``bool`` or not an ``int``/``float``.
        ValueError: If ``a`` or ``b`` is ``NaN``, ``+inf``, or ``-inf``.
    """
    _validate_number(a, "a")
    _validate_number(b, "b")
    return a + b


def is_even(n: int) -> bool:
    """Return True if the given integer is even, otherwise False.

    Args:
        n: Integer to check (excluding bool).

    Returns:
        True if ``n`` is divisible by 2, False otherwise.

    Raises:
        TypeError: If ``n`` is a ``bool`` or not an ``int``.
    """
    # Note: bool is a subclass of int in Python, so reject it explicitly.
    if isinstance(n, bool) or not isinstance(n, int):
        raise TypeError(
            f"Parameter 'n' must be an int (excluding bool), "
            f"got {type(n).__name__}."
        )
    return n % 2 == 0


def reverse_string(text: str) -> str:
    """Return the reversed version of the input string.

    Args:
        text: String to reverse.

    Returns:
        A new string with the characters of ``text`` in reverse order.

    Raises:
        TypeError: If ``text`` is not a ``str``.
    """
    if not isinstance(text, str):
        raise TypeError(
            f"Parameter 'text' must be a str, got {type(text).__name__}."
        )
    return text[::-1]
