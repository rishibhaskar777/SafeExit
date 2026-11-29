"""The building: floor 5 of Block E as a 40 x 24 grid (about 0.9 m per cell).

Cell types: FLOOR 0, WALL 1, EXIT 2 (stairways), FURN 3 (desks, benches,
cupboards). Everything here is static: it never changes during a run.
"""
from typing import Dict, List, Optional, Tuple

W, H = 40, 24
N = W * H
FLOOR, WALL, EXIT, FURN = 0, 1, 2, 3


def idx(x: int, y: int) -> int:
    return y * W + x


def cx(i: int) -> int:
    return i % W


def cy(i: int) -> int:
    return i // W


def gx(x: float) -> float:
    """Grid x to world x (the browser's 3D coordinates)."""
    return x - W / 2 + 0.5


def gz(y: float) -> float:
    return y - H / 2 + 0.5


grid = bytearray(N)


def _rect(x0: int, y0: int, x1: int, y1: int, v: int) -> None:
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            grid[idx(x, y)] = v


# outer walls and the two long corridor walls
_rect(0, 0, 39, 0, WALL); _rect(0, 23, 39, 23, WALL); _rect(0, 0, 0, 23, WALL); _rect(39, 0, 39, 23, WALL)
_rect(1, 10, 38, 10, WALL); _rect(1, 13, 38, 13, WALL)
for _x in (12, 16, 19, 30):
    _rect(_x, 1, _x, 9, WALL)
for _x in (18, 28):
    _rect(_x, 14, _x, 22, WALL)

DOORS_TOP = [(9, 10), (13, 14), (17, 18), (23, 24), (33, 34)]
DOORS_BOTTOM = [(2, 3), (15, 16), (19, 20), (32, 33)]
for _d in DOORS_TOP:
    for _x in _d:
        grid[idx(_x, 10)] = FLOOR
for _d in DOORS_BOTTOM:
    for _x in _d:
        grid[idx(_x, 13)] = FLOOR

EXITS: List[dict] = [
    {"id": "A", "name": "West stairs", "cells": [(0, 11), (0, 12)]},
    {"id": "B", "name": "East stairs", "cells": [(39, 11), (39, 12)]},
    {"id": "C", "name": "North stairs", "cells": [(17, 0), (18, 0)]},
]
exit_of: List[Optional[str]] = [None] * N
for _e in EXITS:
    _e["idx"] = [idx(x, y) for x, y in _e["cells"]]
    for _i in _e["idx"]:
        grid[_i] = EXIT
        exit_of[_i] = _e["id"]
EXIT_BY_ID = {e["id"]: e for e in EXITS}

# furniture, in the same order as the browser builds it (seat order depends on it)
furniture: List[dict] = []


def _furn(x0: int, y0: int, x1: int, y1: int, kind: str) -> None:
    furniture.append({"x0": x0, "y0": y0, "x1": x1, "y1": y1, "kind": kind})
    _rect(x0, y0, x1, y1, FURN)


for _dx in (4, 7, 10, 13):                      # E-510 desks
    for _a, _b in ((15, 16), (18, 19), (21, 22)):
        _furn(_dx, _a, _dx, _b, "cdesk")
_furn(16, 16, 16, 17, "tdesk")
for _x in (3, 6, 9):                            # E-501
    for _a, _b in ((2, 3), (5, 6), (8, 9)):
        _furn(_x, _a, _x, _b, "cdesk")
for _a, _b, _c, _d in ((13, 15, 3, 3), (13, 15, 6, 6)):   # E-502 benches
    _furn(_a, _c, _b, _d, "bench")
for _x in (22, 25, 28):                         # E-503
    for _a, _b in ((2, 3), (5, 6), (8, 9)):
        _furn(_x, _a, _x, _b, "cdesk")
for _x in (33, 36):                             # E-504 faculty
    _furn(_x, 4, _x, 5, "cdesk")
for _a, _b, _c, _d in ((21, 22, 16, 17), (25, 26, 16, 17), (21, 22, 20, 21), (25, 26, 20, 21)):  # E-511 lab tables
    _furn(_a, _c, _b, _d, "rtable")
for _x in (31, 34, 37):                         # E-512
    for _a, _b in ((15, 16), (18, 19), (21, 22)):
        _furn(_x, _a, _x, _b, "cdesk")

ROOMS: List[dict] = [
    {"id": "E-501", "x0": 1, "x1": 11, "y0": 1, "y1": 9, "door": [(9, 10), (10, 10)], "teacher": (11, 5, "Prof. Verma", 1)},
    {"id": "E-502", "x0": 13, "x1": 15, "y0": 1, "y1": 9, "door": [(13, 10), (14, 10)], "teacher": None},
    {"id": "E-503", "x0": 20, "x1": 29, "y0": 1, "y1": 9, "door": [(23, 10), (24, 10)], "teacher": (29, 4, "Dr. Iyer", 0)},
    {"id": "E-504", "x0": 31, "x1": 38, "y0": 1, "y1": 9, "door": [(33, 10), (34, 10)], "teacher": None},
    {"id": "E-510", "x0": 1, "x1": 17, "y0": 14, "y1": 22, "door": [(15, 13), (16, 13), (2, 13), (3, 13)], "teacher": (17, 19, "Dr. Sharma", 0)},
    {"id": "E-511", "x0": 19, "x1": 27, "y0": 14, "y1": 22, "door": [(19, 13), (20, 13)], "teacher": None},
    {"id": "E-512", "x0": 29, "x1": 38, "y0": 14, "y1": 22, "door": [(32, 13), (33, 13)], "teacher": (38, 17, "Ms. Kapoor", 1)},
]
ROOM_BY_ID = {r["id"]: r for r in ROOMS}
room_at: List[Optional[str]] = [None] * N
for _r in ROOMS:
    for _y in range(_r["y0"], _r["y1"] + 1):
        for _x in range(_r["x0"], _r["x1"] + 1):
            room_at[idx(_x, _y)] = _r["id"]

# Neighbours in a FIXED order (left, right, up, down). Search results depend on it.
NB: List[List[int]] = []
for _i in range(N):
    _x, _y = cx(_i), cy(_i)
    _n = []
    if _x > 0: _n.append(_i - 1)
    if _x < W - 1: _n.append(_i + 1)
    if _y > 0: _n.append(_i - W)
    if _y < H - 1: _n.append(_i + W)
    NB.append(_n)

# seats: one chair to the west of every two-seat classroom desk
SEATS: List[dict] = []
for _f in furniture:
    if _f["kind"] != "cdesk":
        continue
    for _yy in (_f["y0"], _f["y1"]):
        _c = idx(_f["x0"] - 1, _yy)
        SEATS.append({"cell": _c, "room": room_at[_c], "laptop": (_f["x0"] + _yy) % 3 != 0})

# Cupboards, shelves, a plant and a water cooler added for realism; they block their cells.
for _x, _y in ((1, 1), (1, 9), (20, 1), (20, 9), (29, 14), (29, 22), (17, 22)):
    grid[idx(_x, _y)] = FURN
for _x in range(21, 28):
    grid[idx(_x, 22)] = FURN
for _y in range(15, 22):
    grid[idx(27, _y)] = FURN
for _x in range(31, 39):
    grid[idx(_x, 1)] = FURN
grid[idx(38, 9)] = FURN
grid[idx(31, 9)] = FURN

POSTS = [(12, 12), (20, 12), (27, 11), (35, 12)]   # where staff marshals stand


def walkable(i: int) -> bool:
    return grid[i] != WALL and grid[i] != FURN


def static_routes(room_id: str) -> List[dict]:
    """Posted evacuation routes (no fire) from a room's doors to every exit, shortest first.

    Used for the 'Evacuation plan' poster in each classroom.
    """
    starts = [idx(x, y) for x, y in ROOM_BY_ID[room_id]["door"]]
    out = []
    for e in EXITS:
        prev = [-1] * N
        seen = bytearray(N)
        q = list(starts)
        for s in starts:
            seen[s] = 1
        hit = -1
        h = 0
        while h < len(q):
            c = q[h]; h += 1
            if exit_of[c] == e["id"]:
                hit = c
                break
            for j in NB[c]:
                if not seen[j] and walkable(j):
                    seen[j] = 1; prev[j] = c; q.append(j)
        if hit < 0:
            continue
        path = []
        k = hit
        while k >= 0:
            path.append(k); k = prev[k]
        path.reverse()
        out.append({"exit": e["id"], "path": path})
    out.sort(key=lambda r: len(r["path"]))
    return out


def static_meta() -> dict:
    """Everything static the browser needs to draw (and cross-check) the building."""
    return {
        "W": W, "H": H, "grid": list(grid),
        "exits": [{"id": e["id"], "name": e["name"], "cells": e["cells"]} for e in EXITS],
        "rooms": [{k: v for k, v in r.items()} for r in ROOMS],
        "seats": SEATS,
        "routes": {r["id"]: static_routes(r["id"]) for r in ROOMS if r["teacher"] or r["id"] == "E-504"},
    }
