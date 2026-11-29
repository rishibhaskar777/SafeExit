"""Search algorithms that run on a person's OWN knowledge of the building.

A* (informed search)
    f(n) = g(n) + h(n)
    g(n): cost so far. Each step costs 1, plus 2 * (5 - d)^2 if the cell is within
          4 steps of fire the person KNOWS about, plus 6 * smoke on cells they can
          SEE, plus 3 for a visible cell already occupied by someone else.
    h(n): Manhattan distance to the nearest cell of that exit. Every step costs
          at least 1, so h never overestimates: it is admissible, and A* returns
          the cheapest path.

BFS (uninformed search)
    Expands the grid level by level and returns the path with the FEWEST steps.
    It only avoids cells the person knows are burning; it is blind to danger.

The binary heap is a deliberate port of the browser version (same tie-breaking),
so Python reproduces the prototype's results exactly. heapq would break ties
differently.
"""
from array import array
from typing import Callable, Dict, List, Optional

from . import config
from .grid import N, NB, cx, cy, exit_of, walkable

INF = float("inf")


class BinaryHeap:
    """Min-heap of [priority, cell] pairs."""
    __slots__ = ("h",)

    def __init__(self):
        self.h = []

    def push(self, c: int, f: float) -> None:
        h = self.h
        h.append([f, c])
        i = len(h) - 1
        while i > 0:
            p = (i - 1) >> 1
            if h[p][0] <= h[i][0]:
                break
            h[p], h[i] = h[i], h[p]
            i = p

    def pop(self):
        h = self.h
        top = h[0]
        last = h.pop()
        if h:
            h[0] = last
            i = 0
            n = len(h)
            while True:
                l = 2 * i + 1; r = l + 1; m = i
                if l < n and h[l][0] < h[m][0]: m = l
                if r < n and h[r][0] < h[m][0]: m = r
                if m == i: break
                h[m], h[i] = h[i], h[m]
                i = m
        return top


def known_dist(kf: bytearray, grid) -> List[int]:
    """Distance (up to 5) from every cell to fire this person KNOWS about."""
    from .grid import WALL
    kd = [99] * N
    q = [i for i in range(N) if kf[i]]
    for i in q:
        kd[i] = 0
    h = 0
    while h < len(q):
        c = q[h]; h += 1
        if kd[c] >= 5:
            continue
        for j in NB[c]:
            if grid[j] != WALL and kd[j] > kd[c] + 1:
                kd[j] = kd[c] + 1; q.append(j)
    return kd


def astar_known(person, start: int, exit_: dict, kd: List[int], vis: Dict[int, int], smoke, occupied: dict) -> Optional[dict]:
    """A* from `start` to one exit, using only what `person` knows and sees."""
    goals = exit_["idx"]
    gxy = [(cx(g), cy(g)) for g in goals]
    eid = exit_["id"]
    kf = person.kf

    def h(c: int) -> int:
        x, y = cx(c), cy(c)
        m = 1e9
        for a, b in gxy:
            d = abs(x - a) + abs(y - b)
            if d < m: m = d
        return m

    def cost(c: int) -> float:
        k = kd[c]
        v = 1 + (config.DANGER_WEIGHT * (5 - k) * (5 - k) if k <= config.DANGER_RADIUS else 0)
        if c in vis:
            o = occupied.get(c)
            v += config.SMOKE_WEIGHT * smoke[c] + (config.CROWD_COST if (o is not None and o is not person) else 0)
        return v

    g = array("f", [INF]) * N           # float32 like the browser
    prev = [-1] * N
    closed = bytearray(N)
    Q = BinaryHeap()
    nodes = 0
    g[start] = 0
    Q.push(start, h(start))
    while Q.h:
        _, c = Q.pop()
        if closed[c]:
            continue
        closed[c] = 1
        nodes += 1
        if exit_of[c] == eid:
            path = []
            k = c
            while k != start:
                path.append(k); k = prev[k]
            path.reverse()
            return {"path": path, "cost": g[c], "nodes": nodes, "exit": eid}
        gc = g[c]
        for j in NB[c]:
            if not walkable(j) or kf[j] or closed[j]:
                continue
            ng = gc + cost(j)
            if ng < g[j]:
                g[j] = ng
                prev[j] = c
                Q.push(j, ng + h(j))
    return None


def bfs_known(person, start: int, goal: Callable[[int], bool]) -> Optional[dict]:
    """BFS: fewest steps to a goal cell; avoids only cells KNOWN to be burning."""
    kf = person.kf
    prev = [-1] * N
    seen = bytearray(N)
    q = [start]
    seen[start] = 1
    h = 0
    while h < len(q):
        c = q[h]; h += 1
        if goal(c):
            path = []
            k = c
            while k != start:
                path.append(k); k = prev[k]
            path.reverse()
            return {"path": path, "cost": len(path), "exit": exit_of[c], "nodes": h}
        for j in NB[c]:
            if not seen[j] and walkable(j) and not kf[j]:
                seen[j] = 1; prev[j] = c; q.append(j)
    return None


def bfs_generic(start: int, goal: Callable[[int], bool], passable: Callable[[int], bool]) -> Optional[dict]:
    """Plain BFS on the real world (used for short local moves, e.g. following someone)."""
    prev = [-1] * N
    seen = bytearray(N)
    q = [start]
    seen[start] = 1
    h = 0
    while h < len(q):
        c = q[h]; h += 1
        if goal(c):
            path = []
            k = c
            while k != start:
                path.append(k); k = prev[k]
            path.reverse()
            return {"path": path}
        for j in NB[c]:
            if not seen[j] and passable(j):
                seen[j] = 1; prev[j] = c; q.append(j)
    return None
