"""Run all 8 scenario x algorithm combinations headlessly and print the results."""
import sys, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from safeexit_ai.sim import Simulation

REFERENCE = {("lab", "astar"): (49, 4), ("lab", "bfs"): (51, 28), ("west", "astar"): (77, 0), ("west", "bfs"): (83, 11),
             ("class", "astar"): (51, 4), ("class", "bfs"): (63, 25), ("across", "astar"): (57, 6), ("across", "bfs"): (74, 21)}

def run(scn, algo):
    s = Simulation(); s.alarm(scn); s.start(algo, keep_fire=False, watch=None)
    t0 = time.perf_counter(); ticks = 0
    while not s.done:
        s.step(); ticks += 1
    return s.summary(), (time.perf_counter() - t0) / max(1, ticks)

if __name__ == "__main__":
    ok = True
    print(f"{'scenario':8} {'algo':6} {'ticks':>5} {'time':>6} {'out':>6} {'near':>5} {'inFire':>6} {'ref':>9} {'ms/tick':>8}")
    for scn in ("lab", "west", "class", "across"):
        for algo in ("astar", "bfs"):
            r, per = run(scn, algo)
            ref = REFERENCE[(scn, algo)]
            match = (r["tick"], r["near"]) == ref
            ok &= r["escaped"] == r["people"] and r["burnt"] == 0 and r["tick"] <= 260
            print(f"{scn:8} {algo:6} {r['tick']:5} {r['time']:6} {r['escaped']:3}/{r['people']} {r['near']:5} {r['burnt']:6} {str(ref):>9}{' ✓' if match else ' ✗'} {per*1000:8.1f}")
    print("ALL CHECKS PASSED" if ok else "SOME CHECKS FAILED")
