"""Tests for the SafeExit AI. Run with:  python -m unittest discover -s tests -v"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from safeexit_ai.rng import mulberry32
from safeexit_ai import grid as G
from safeexit_ai.search import BinaryHeap, bfs_generic
from safeexit_ai.sim import Simulation


class TestRandom(unittest.TestCase):
    def test_matches_javascript_bit_for_bit(self):
        r = mulberry32(7)
        self.assertEqual([r() for _ in range(5)],
                         [0.011704753153026104, 0.06195825757458806, 0.97690763277933, 0.6990287057124078, 0.5214452685322613])
        q = mulberry32(21)
        self.assertEqual([q() for _ in range(3)], [0.4322912215720862, 0.4470290595199913, 0.2832840313203633])


class TestBuilding(unittest.TestCase):
    def test_three_exits_and_86_people(self):
        self.assertEqual(len(G.EXITS), 3)
        sim = Simulation()
        self.assertEqual(len(sim.people), 86)
        self.assertEqual(sum(p.teacher for p in sim.people), 4)
        self.assertEqual(sum(p.staff for p in sim.people), 4)

    def test_every_seat_can_reach_an_exit(self):
        for s in G.SEATS:
            r = bfs_generic(s["cell"], lambda c: G.exit_of[c] is not None, G.walkable)
            self.assertIsNotNone(r, f"seat {s} is boxed in")


class TestSearch(unittest.TestCase):
    def test_heap_pops_in_priority_order(self):
        h = BinaryHeap()
        for c, f in [(1, 5.0), (2, 1.0), (3, 3.0), (4, 1.0), (5, 9.0)]:
            h.push(c, f)
        out = [h.pop()[0] for _ in range(5)]
        self.assertEqual(out, sorted(out))

    def test_bfs_finds_fewest_steps(self):
        start = G.idx(2, 12)                       # corridor, two steps from Exit A
        r = bfs_generic(start, lambda c: G.exit_of[c] == "A", G.walkable)
        self.assertEqual(len(r["path"]), 2)


class TestSimulation(unittest.TestCase):
    """The whole evacuation: every scenario with both algorithms."""

    REFERENCE = {("lab", "astar"): (49, 4), ("lab", "bfs"): (51, 28), ("west", "astar"): (77, 0), ("west", "bfs"): (83, 11),
                 ("class", "astar"): (51, 4), ("class", "bfs"): (63, 25), ("across", "astar"): (57, 6), ("across", "bfs"): (74, 21)}

    @staticmethod
    def run_once(scn, algo):
        s = Simulation(); s.alarm(scn); s.start(algo, keep_fire=False, watch=None)
        while not s.done:
            s.step()
        return s.summary()

    def test_all_scenarios(self):
        for (scn, algo), (ticks, near) in self.REFERENCE.items():
            with self.subTest(scenario=scn, algorithm=algo):
                r = self.run_once(scn, algo)
                self.assertEqual(r["escaped"], 86, "everyone must get out")
                self.assertEqual(r["burnt"], 0, "nobody may step onto a burning cell")
                self.assertLessEqual(r["tick"], 260, "no deadlock")
                self.assertEqual((r["tick"], r["near"]), (ticks, near), "matches the reference run")

    def test_astar_keeps_people_away_from_fire(self):
        for scn in ("lab", "west"):
            a, b = self.run_once(scn, "astar"), self.run_once(scn, "bfs")
            self.assertLess(a["near"], b["near"])

    def test_deterministic(self):
        self.assertEqual(self.run_once("lab", "bfs"), self.run_once("lab", "bfs"))


if __name__ == "__main__":
    unittest.main()
