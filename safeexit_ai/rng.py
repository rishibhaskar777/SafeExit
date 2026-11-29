"""Mulberry32: a tiny, fast pseudo-random generator.

Ported bit-for-bit from JavaScript so that Python and the original browser
prototype produce exactly the same fire. JavaScript's ``Math.imul`` (32-bit
multiplication) and ``>>>`` (unsigned shift) are emulated with 32-bit masks.
"""

_MASK = 0xFFFFFFFF


def _imul(a: int, b: int) -> int:
    """32-bit integer multiply, like JavaScript's Math.imul (result as uint32)."""
    return (a * b) & _MASK


def mulberry32(seed: int):
    """Return a function that yields floats in [0, 1), identical to the JS version."""
    state = seed & _MASK

    def rand() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & _MASK
        a = state
        t = _imul(a ^ (a >> 15), 1 | a)
        t = ((t + _imul(t ^ (t >> 7), 61 | t)) & _MASK) ^ t
        return ((t ^ (t >> 14)) & _MASK) / 4294967296

    return rand
