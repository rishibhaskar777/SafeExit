"""Fire spread and smoke diffusion: a simple cellular automaton.

Fire: each step, every burning cell may ignite each neighbour with a small
probability (higher inside the room that is on fire, higher on furniture, very
low in bare corridors). Smoke: every open cell moves 30 % of the way towards the
average of its neighbours, burning cells produce full smoke, exits vent it.
This is a teaching model, not real fire physics.
"""
from array import array
from typing import Callable, Dict, List, Optional

from . import config
from .grid import N, NB, WALL, EXIT, FURN, grid, room_at, cx, cy, idx
from .rng import mulberry32

SCENARIOS: Dict[str, dict] = {
    "west": {"room": "West corridor", "name": "West corridor · by the West stairs", "short": "in the west corridor, near the West stairs",
             "zone": lambda j: cy(j) == 11 and 3 <= cx(j) <= 7, "start": [(4, 11), (5, 11)], "grow": 2, "extra": [], "rate": 0.05},
    "lab": {"room": "E-511", "name": "E-511 · Robotics Lab", "short": "in the lab next door",
            "start": [(24, 18), (24, 17), (23, 18)], "grow": 7,
            "extra": [(20, 15), (20, 14), (19, 14), (19, 13), (20, 13), (19, 12), (18, 12)], "rate": 0.06},
    "class": {"room": "E-510", "name": "E-510 · this classroom", "short": "in this classroom",
              "start": [(13, 15), (14, 15), (13, 16)], "grow": 1, "extra": [], "rate": 0.045},
    "across": {"room": "E-503", "name": "E-503 · Lab across the corridor", "short": "in the lab across the corridor and the corridor outside it",
               "start": [(29, 2), (29, 3), (28, 1)], "grow": 3, "extra": [(26, 11), (27, 11)], "annx": True, "rate": 0.035},
}


class FireField:
    """Holds the burning cells, the smoke field and the distance-to-fire field."""

    def __init__(self, scenario: str):
        self.sc = SCENARIOS[scenario]
        self.fire = bytearray(N)
        self.smoke = array("f", [0.0]) * N          # float32, exactly like the browser version
        self.dist = [99] * N
        self.rand = mulberry32(config.FIRE_SEED)
        self.announced: List[int] = []

    # ---- helpers
    def in_zone(self, j: int) -> bool:
        z = self.sc.get("zone")
        return z(j) if z else room_at[j] == self.sc["room"]

    def ignite(self, i: int) -> None:
        if self.fire[i] or grid[i] == WALL or grid[i] == EXIT:
            return
        self.fire[i] = 1

    # ---- one step of fire growth
    def spread(self, room_only: bool, occupied=None) -> None:
        fire, sc, rand = self.fire, self.sc, self.rand
        cnt = sum(fire)
        add = []
        for i in range(N):
            if not fire[i]:
                continue
            for j in NB[i]:
                if fire[j] or grid[j] == WALL or grid[j] == EXIT:
                    continue
                in_r = self.in_zone(j)
                if room_only and not in_r:
                    continue
                if room_only:
                    p = 0.22 if grid[j] == FURN else 0.13
                elif in_r:
                    p = sc["rate"] * 1.7 if grid[j] == FURN else sc["rate"]
                else:
                    p = 0.03 if room_at[j] else 0.008
                if rand() < p:
                    add.append(j)
        for j in add:
            if occupied is not None and j in occupied:      # fire never appears under a person
                continue
            ok = cnt < 150
            cnt += 1
            if ok:
                self.ignite(j)

    # ---- one step of smoke diffusion
    def spread_smoke(self) -> None:
        old, fire = self.smoke, self.fire
        new = array("f", [0.0]) * N
        for i in range(N):
            if grid[i] == WALL:
                continue
            if fire[i]:
                new[i] = 1.0
                continue
            t = 0.0; k = 0
            for j in NB[i]:
                if grid[j] != WALL:
                    t += old[j]; k += 1
            v = old[i] + 0.3 * ((t / k if k else 0.0) - old[i])
            if grid[i] == EXIT:
                v *= 0.6
            new[i] = min(1.0, v * 0.992)
        self.smoke = new

    # ---- distance (in steps) from every cell to the nearest fire, capped at 8
    def compute_dist(self) -> None:
        dist = [99] * N
        q = []
        for i in range(N):
            if self.fire[i]:
                dist[i] = 0; q.append(i)
        h = 0
        while h < len(q):
            c = q[h]; h += 1
            if dist[c] >= 8:
                continue
            for j in NB[c]:
                if grid[j] != WALL and dist[j] > dist[c] + 1:
                    dist[j] = dist[c] + 1; q.append(j)
        self.dist = dist

    # ---- the situation when the alarm rings
    def setup(self) -> None:
        sc = self.sc
        self.fire = bytearray(N)
        self.smoke = array("f", [0.0]) * N
        self.rand = mulberry32(config.FIRE_SEED)
        for x, y in sc["start"]:
            self.ignite(idx(x, y))
        for _ in range(sc["grow"]):
            self.spread(True)
        for x, y in sc["extra"]:
            self.ignite(idx(x, y))
        for _ in range(8 if sc["room"] == "E-510" else 26):
            self.spread_smoke()
        self.compute_dist()
        self.announced = [i for i in range(N) if self.fire[i] and (self.in_zone(i) or cy(i) == 13 or cy(i) == 10
                                                                     or (self.sc.get("annx") and not room_at[i]))]
