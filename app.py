"""Lightweight core module with basic utility functions."""


def add(a: float, b: float) -> float:
    """Return the sum of two numbers."""
    return a + b


def is_even(n: int) -> bool:
    """Return True if the integer is even, otherwise False."""
    return n % 2 == 0


def reverse_string(text: str) -> str:
    """Return the reversed version of the input string."""
    return text[::-1]
