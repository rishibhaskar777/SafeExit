"""The evacuation simulation: every person is a goal-based agent.

Each tick (0.3 s) every person runs:  PERCEIVE -> (re)PLAN -> ACT
  * Perceive : look within 6 steps and remember any fire they see.
  * Plan     : A* or BFS on what they KNOW (the posted evacuation map, the PA
               announcement and what they have seen); teachers plan for the class.
  * Act      : step one cell, or wait. Only one person fits in a cell, so
               doors and corridors form queues (the person nearest their exit
               moves first; two people facing each other may swap).

Port of the browser prototype; behaviour, numbers and iteration order are kept
identical so results are reproducible and match the original.
"""
import math
from typing import Dict, List, Optional

from . import config
from .fire import FireField, SCENARIOS
from .grid import (N, NB, W, WALL, EXIT, EXITS, EXIT_BY_ID, ROOMS, ROOM_BY_ID, SEATS, POSTS,
                   grid, room_at, exit_of, idx, cx, cy, gx, gz, walkable)
from .search import astar_known, bfs_known, bfs_generic, known_dist

VIS = config.VISION


class Person:
    """One agent. Fields mirror what the browser shows."""

    def __init__(self, n: int, name: str, female: int, room: str, home: int, teacher=False, staff=False):
        self.n, self.name, self.fem, self.room, self.home = n, name, female, room, home
        self.teacher, self.staff = teacher, staff
        self.type = "plan"
        self.cell = self.prev = home
        self.state = "in"
        self.exit: Optional[str] = None
        self.path: List[int] = []
        self.kf = bytearray(N)          # fire cells this person KNOWS about
        self.vis: Optional[Dict[int, int]] = None
        self.reset_mind(0)
        self.guiding = 0; self.say = ""; self.guided = 0; self.m_exit = None; self.heard = None
        self.point_yaw = 0.0; self.post = -1; self.saidOut = 0

    def reset_mind(self, k: int) -> None:
        self.frozen = 8 + (k * 5) % 10 if self.type == "freeze" else 0
        self.gave_up = 0; self.leader = None; self.why = ""; self.path = []; self.exit = None
        self.near = 0; self.rer = 0; self.helped = 0; self.self_until = 0; self.wait = 0
        self.holding = 0; self.crossing = 0; self.burnt = 0; self.said_cross = 0
        self.last_plan = -9; self.moved = 0; self.want = -1; self.blocked_pass = -1


def _pr(p: Person) -> str:
    return "she" if p.fem else "he"


class Simulation:
    def __init__(self, roster: Optional[List[dict]] = None):
        self.people: List[Person] = []
        self._build_people(roster)
        self._assign_types()
        self.scenario = "lab"
        self.fire = FireField(self.scenario)
        self.algo = "astar"
        self.tick = 0
        self.st: dict = {}
        self.occ: Dict[int, Person] = {}
        self.guide: Dict[str, dict] = {}
        self.events: List[list] = []
        self.warned = set()
        self.watch: Optional[int] = None
        self.done = False

    # ------------------------------------------------------------------ setup
    def _build_people(self, roster) -> None:
        """Same order as the browser: E-510 students first, other rooms, then teachers."""
        order = sorted(SEATS, key=lambda s: 0 if s["room"] == "E-510" else 1)   # stable sort
        teachers = [r for r in ROOMS if r["teacher"]]
        k = 0
        for s in order:
            k += 1
            meta = roster[k - 1] if roster else {"name": f"Student {k}", "fem": k % 2}
            self.people.append(Person(k, meta["name"], meta["fem"], s["room"], s["cell"], staff=s["room"] == "E-504"))
        for r in teachers:
            k += 1
            x, y, name, fem = r["teacher"]
            meta = roster[k - 1] if roster else {"name": name, "fem": fem}
            self.people.append(Person(k, meta["name"], meta["fem"], r["id"], idx(x, y), teacher=True))
        if roster:
            for p, m in zip(self.people, roster):
                if m.get("home") is not None and m["home"] != p.home:
                    raise ValueError(f"Roster mismatch for person {p.n}: browser home {m['home']} != python {p.home}")

    def _assign_types(self) -> None:
        """Behaviour types: ~10 % freeze, 20 % follow the crowd, 8 % usual stairs, rest plan."""
        from .rng import mulberry32
        r = mulberry32(config.TYPE_SEED)
        for p in self.people:
            if p.teacher:
                p.type = "teacher"; continue
            v = r()
            p.type = "plan" if p.staff else "freeze" if v < .1 else "herd" if v < .3 else "habit" if v < .38 else "plan"
        me = [p for p in self.people if p.room == "E-510" and not p.teacher]
        for i in range(len(me) - 1, 0, -1):
            j = int(r() * (i + 1))
            me[i], me[j] = me[j], me[i]
        for i, p in enumerate(me):
            p.type = "freeze" if i < 2 else "herd" if i < 6 else "habit" if i < 8 else "plan"

    def alarm(self, scenario: str) -> None:
        """The alarm rings: the fire is already burning and smoke is spreading."""
        self.scenario = scenario if scenario in SCENARIOS else "lab"
        self.fire = FireField(self.scenario)
        self.occ = {}
        self.fire.setup()

    def start(self, algo: str, keep_fire: bool, watch: Optional[int]) -> None:
        """Reset everyone and let teachers/marshals plan (mirrors the browser's startRun)."""
        self.algo = "bfs" if algo == "bfs" else "astar"
        self.watch = watch
        self.tick = 0
        self.st = {"smoke": 0, "close": 0, "rer": 0, "nodes": 0, "srch": 0, "tLeft": 0, "queue": 0, "q510": 0, "burnt": 0}
        self.warned = set()
        self.events = []
        self.done = False
        if not keep_fire:
            self.occ = {}
            self.fire.setup()
        for p in self.people:
            p.state = "in"; p.cell = p.prev = p.home
        for k, p in enumerate(self.people):
            p.reset_mind(k)
            p.kf = bytearray(N)
            for i in self.fire.announced:
                p.kf[i] = 1
            p.vis = None
        self._setup_guides()

    # ------------------------------------------------------------------ small helpers
    def ev(self, kind: str, html: str) -> None:
        self.events.append([kind, html])

    def passable(self, i: int) -> bool:
        return walkable(i) and not self.fire.fire[i]

    def _see_around(self, c: int) -> Dict[int, int]:
        """Perception: every cell within VIS steps (walls block sight; fire blocks seeing past it)."""
        fire = self.fire.fire
        seen = {c: 0}
        q = [c]
        h = 0
        while h < len(q):
            u = q[h]; h += 1
            d = seen[u]
            if d >= VIS:
                continue
            if grid[u] != WALL and (u == c or not fire[u]):
                for j in NB[u]:
                    if j not in seen and grid[j] != WALL:
                        seen[j] = d + 1; q.append(j)
        return seen

    def _look(self, p: Person) -> int:
        vis = self._see_around(p.cell)
        p.vis = vis
        nf = 0
        fire = self.fire.fire
        for c in vis:
            if fire[c] and not p.kf[c]:
                p.kf[c] = 1; nf += 1
        return nf

    def _bfs_local(self, s: int, goal) -> Optional[dict]:
        return bfs_generic(s, goal, self.passable)

    # ------------------------------------------------------------------ planning
    def plan(self, p: Person, reason: Optional[str] = None) -> None:
        """Pick the best exit and route with the chosen algorithm, on the person's own knowledge."""
        vis = p.vis if p.vis is not None else self._see_around(p.cell)
        st = self.st
        best = None
        if self.algo == "astar":
            kd = known_dist(p.kf, grid)
            for e in EXITS:
                r = astar_known(p, p.cell, e, kd, vis, self.fire.smoke, self.occ)
                st["srch"] += 1
                if r:
                    st["nodes"] += r["nodes"]
                    if best is None or r["cost"] < best["cost"]:
                        best = r
        else:
            r = bfs_known(p, p.cell, lambda c: exit_of[c] is not None)
            st["srch"] += 1
            if r:
                st["nodes"] += r["nodes"]; best = r
        p.last_plan = self.tick
        p.crossing = 0
        if best is None:
            p.path = []
            p.why = "Cut off by the fire. Staying back from the flames and waiting for help."
            return
        old = p.exit
        p.path = best["path"]; p.exit = best["exit"]
        en = EXIT_BY_ID[best["exit"]]["name"]
        nm = "A*" if self.algo == "astar" else "BFS"
        if old and old != best["exit"]:
            st["rer"] += 1; p.rer += 1
            if p.room == "E-510" or p.n == self.watch:
                self.ev("r", f"<b>{p.name}</b> {reason or 're-planned'}: now heading to Exit {best['exit']}.")
        sc = self.fire.sc
        if reason:
            p.why = f"{reason[0].upper() + reason[1:]}. Re-planned with {nm}: Exit {best['exit']} ({en}), {len(best['path'])} steps."
        elif self.algo == "astar":
            where = "west corridor" if sc.get("zone") else sc["room"]
            p.why = f"Read the evacuation map. A* picked Exit {best['exit']} ({en}): {len(best['path'])} steps, staying away from the {where} where the fire was announced."
        else:
            p.why = f"Read the evacuation map. BFS picked the fewest steps: Exit {best['exit']} ({en}), {len(best['path'])} steps."

    def plan_to(self, p: Person, ex: str) -> bool:
        """Plan a route to one given exit (the one a teacher or marshal pointed to)."""
        e = EXIT_BY_ID[ex]
        if self.algo == "astar":
            vis = p.vis if p.vis is not None else self._see_around(p.cell)
            r = astar_known(p, p.cell, e, known_dist(p.kf, grid), vis, self.fire.smoke, self.occ)
        else:
            r = bfs_known(p, p.cell, lambda c: exit_of[c] == ex)
        self.st["srch"] += 1
        p.last_plan = self.tick
        if not r:
            return False
        if r.get("nodes"):
            self.st["nodes"] += r["nodes"]
        p.path = r["path"]; p.exit = ex
        return True

    # ------------------------------------------------------------------ teachers & marshals
    def _pick_spot(self, room: str, path: List[int]) -> dict:
        """Where a teacher stands to point the class along the route."""
        dist = self.fire.dist
        s0, k0 = -1, -1
        for k, c in enumerate(path):
            if room_at[c] != room and not exit_of[c] and 11 <= cy(c) <= 12:
                s0, k0 = c, k; break
        if s0 >= 0 and dist[s0] <= 3:
            kin = -1
            for k, c in enumerate(path):
                if room_at[c] == room: kin = k
            if kin >= 0:
                c = path[kin]; best = c
                for j in NB[c]:
                    if walkable(j) and room_at[j] == room and j not in path and dist[j] > 2:
                        best = j
                return {"spot": best, "k": kin}
        if s0 < 0:
            return {"spot": path[min(2, len(path) - 1)] if path else -1, "k": 0}
        on = set(path); best = s0
        for j in NB[s0]:
            if walkable(j) and j not in on and not room_at[j] and not exit_of[j] and 11 <= cy(j) <= 12:
                best = j
        return {"spot": best, "k": k0}

    @staticmethod
    def _point_from(c: int, path: List[int], k: int) -> float:
        if not path:
            return 0.0
        t = path[min(len(path) - 1, k + 3)]
        return math.atan2(gx(cx(t)) - gx(cx(c)), gz(cy(t)) - gz(cy(c)))

    def _setup_guides(self) -> None:
        self.guide = {}
        for p in self.people:
            p.guiding = 0; p.say = ""; p.guided = 0; p.m_exit = None; p.heard = None; p.saidOut = 0
        for t in [p for p in self.people if p.teacher]:
            self.plan(t)
            sp = self._pick_spot(t.room, t.path)
            self.guide[t.room] = {"t": t, "exit": t.exit, "route": list(t.path), "spot": sp["spot"], "k": sp["k"]}
            t.say = f"Don't panic! Follow me, Exit {t.exit}!"
        for i, p in enumerate([q for q in self.people if q.staff]):
            p.type = "marshal"
            x, y = POSTS[i % len(POSTS)]
            p.post = idx(x, y)
            p.say = "Stay calm, keep moving!"

    def _guide_decide(self, p: Person):
        c = p.cell; dist = self.fire.dist; tick = self.tick; nm = "A*" if self.algo == "astar" else "BFS"
        if p.type == "marshal":
            busy = any(q.state == "in" and not q.teacher and not q.staff and
                       (room_at[q.cell] or abs(cx(q.cell) - cx(c)) + abs(cy(q.cell) - cy(c)) <= 6) for q in self.people)
            if busy and dist[c] > 2 and tick < 75:
                if c != p.post:
                    r = self._bfs_local(c, lambda x: x == p.post)
                    p.guiding = 0; p.say = "Coming to help!"; p.why = "Staff member heading to a corridor junction to direct people."
                    return r["path"][0] if r and r["path"] else -1
                if tick - p.last_plan >= 3 or not p.path or any(self.fire.fire[x] for x in p.path):
                    self.plan(p)
                p.guiding = 1; p.point_yaw = self._point_from(c, p.path, 0); p.say = f"This way! Exit {p.exit} →"
                p.why = f"Marshal at the junction. Runs {nm} from here and points everyone to Exit {p.exit}."
                for q in self.people:
                    if (q.state == "in" and not q.teacher and not q.staff and not room_at[q.cell] and
                            abs(cx(q.cell) - cx(c)) + abs(cy(q.cell) - cy(c)) <= 2 and q.m_exit != p.exit):
                        q.m_exit = p.exit; q.heard = p.name; q.path = []
                return -1
            p.guiding = 0; p.say = ""
            return None
        if p.teacher:
            G = self.guide.get(p.room)
            if not G:
                return None
            if any(p.kf[x] for x in G["route"]):
                self.plan(p, "saw fire on the class route")
                G["exit"] = p.exit; G["route"] = list(p.path)
                sp = self._pick_spot(p.room, G["route"]); G["spot"] = sp["spot"]; G["k"] = sp["k"]
                p.say = f"Not that way! Exit {G['exit']}, follow me!"
                self.ev("r", f"{p.name} saw fire on the route and switched the class to <b>Exit {G['exit']}</b>.")
            fz = [q for q in self.people if q.state == "in" and q.frozen > 0 and q.room == p.room]
            if fz and room_at[c] == p.room:
                q = fz[0]
                if math.hypot(cx(q.cell) - cx(c), cy(q.cell) - cy(c)) <= 1.5:
                    q.frozen = 0; q.helped = 1
                    if p.room == "E-510" or q.n == self.watch:
                        self.ev("g", f"{p.name}: “{q.name}, stay calm. Come with me!”")
                r = self._bfs_local(c, lambda x: x == q.cell)
                p.guiding = 0; p.say = f"{q.name}, stay calm! Come with me."; p.why = f"Helping {q.name}, who froze."
                return r["path"][0] if r and len(r["path"]) > 1 else -1
            spot = G["spot"]
            left = sum(1 for q in self.people if not q.teacher and not q.staff and q.state == "in" and q.room == p.room and
                       (room_at[q.cell] == p.room or abs(cx(q.cell) - cx(spot)) + abs(cy(q.cell) - cy(spot)) <= 1))
            if left and dist[c] > 1 and tick < 70 and spot >= 0:
                if c != spot:
                    r = self._bfs_local(c, lambda x: x == spot)
                    p.guiding = 0; p.say = f"Stay calm! Follow me to Exit {G['exit']}."
                    p.why = f"Going out first to guide the class from the corridor ({nm} route to Exit {G['exit']})."
                    return r["path"][0] if r and r["path"] else -1
                p.guiding = 1; p.point_yaw = self._point_from(c, G["route"], G["k"])
                p.say = f"This way! Exit {G['exit']}. Don't run!"
                p.why = f"Standing in the corridor, pointing the class along the {nm} route to Exit {G['exit']}. Waiting for all {left} students."
                return -1
            if not left and not p.saidOut and p.room == "E-510":
                p.saidOut = 1
                self.ev("g", f"{p.name} checked that everyone is out of E-510 and leaves last.")
            p.guiding = 0; p.say = ""
            return None
        return None

    def _student_guide(self, p: Person):
        if p.teacher or p.staff:
            return None
        G = self.guide.get(p.room)
        ex = p.m_exit or (G["exit"] if G else None)
        if not ex:
            return None
        if p.type == "habit" and p.n % 2 and not p.m_exit:
            return None
        if p.frozen > 0 and G and self.tick >= 2 and p.frozen > 3:
            p.frozen = 3
        if p.frozen > 0:
            return None
        p.guided = 1
        who = p.heard if p.m_exit else G["t"].name
        bad = (not p.path) or p.exit != ex or any(p.kf[x] for x in p.path) or p.last_plan < 0
        if bad and not self.plan_to(p, ex):
            p.guided = 0
            return None
        if self.algo == "astar" and p.wait >= 3 and self.tick - p.last_plan >= 3:
            p.wait = 0; self.plan_to(p, ex)
        p.why = f"Following {who}'s directions: “Exit {ex}, this way.”" + (f" {len(p.path)} steps to go." if p.path else "")
        return p.path[0] if p.path and self.passable(p.path[0]) else -1

    # ------------------------------------------------------------------ one person's decision
    def _leader_for(self, p: Person) -> Optional[Person]:
        best, bd = None, 5.5
        for q in self.people:
            if q is p or q.state != "in" or q.frozen > 0 or q.type == "herd" or q.holding:
                continue
            d = math.hypot(cx(q.cell) - cx(p.cell), cy(q.cell) - cy(p.cell))
            if d < bd:
                bd, best = d, q
        return best

    def decide(self, p: Person) -> int:
        """Return the cell this person wants to step into, or -1 to wait."""
        c = p.cell; dist = self.fire.dist; tick = self.tick
        p.leader = None
        nf = self._look(p)
        gd = self._guide_decide(p)
        if gd is not None:
            return gd
        sg = self._student_guide(p)
        if sg is not None:
            return sg
        if p.frozen > 0 and dist[c] <= 3:
            p.frozen = 0
            if p.room == "E-510" or p.n == self.watch:
                self.ev("w", f"<b>{p.name}</b> saw the flames and snapped out of the panic.")
        if p.frozen > 0:
            p.frozen -= 1
            p.why = f"Frozen in panic. Not moving for {p.frozen * 0.3:.1f} s unless someone helps."
            p.path = []
            return -1
        if p.teacher:
            fz = [q for q in self.people if q.state == "in" and q.frozen > 0 and q.room == p.room]
            if fz and room_at[c] == p.room:
                fz.sort(key=lambda a: math.hypot(cx(a.cell) - cx(c), cy(a.cell) - cy(c)))
                q = fz[0]
                if math.hypot(cx(q.cell) - cx(c), cy(q.cell) - cy(c)) <= 1.5:
                    q.frozen = 0; q.helped = 1
                    if p.room == "E-510" or q.n == self.watch:
                        self.ev("g", f"{p.name} got <b>{q.name}</b> moving again.")
                r = self._bfs_local(c, lambda x: x == q.cell)
                p.why = f"Checking the room. Going to help {q.name}, who froze."
                p.path = r["path"] if r else []
                return r["path"][0] if r and len(r["path"]) > 1 else -1
            left = sum(1 for q in self.people if not q.teacher and q.state == "in" and q.room == p.room and room_at[q.cell] == p.room)
            p.holding = 0
            if left and room_at[c] == p.room and dist[c] > 2 and tick < 40:
                p.holding = 1
                d0x, d0y = ROOM_BY_ID[p.room]["door"][0]
                r = self._bfs_local(c, lambda x: abs(cx(x) - d0x) + abs(cy(x) - d0y) <= 2 and room_at[x] == p.room)
                p.why = f"Waiting by the door until all {left} students are out. Teachers leave last."
                if r and r["path"]:
                    p.path = r["path"]; return r["path"][0]
                p.path = []
                return -1
        if p.type == "habit" and not p.gave_up:
            r = bfs_known(p, c, lambda x: exit_of[x] == "C")
            if r and r["path"]:
                p.why = f"Ignoring the evacuation map. Going to the North stairs {_pr(p)} uses every day."
                p.path = r["path"]; p.exit = "C"
                return r["path"][0]
            p.gave_up = 1
            if p.room == "E-510" or p.n == self.watch:
                self.ev("w", f"<b>{p.name}</b> saw the North stairs were cut off and finally looks at the plan.")
            p.path = []
        if p.type == "herd" and p.wait >= 4 and not p.self_until:
            p.self_until = tick + 12; p.path = []
            if p.room == "E-510" or p.n == self.watch:
                self.ev("w", f"<b>{p.name}</b> got stuck in the crowd and finally looks at the evacuation map.")
        if p.type == "herd" and not (p.self_until > tick):
            L = self._leader_for(p)
            if L:
                r = self._bfs_local(c, lambda x: x == L.cell)
                if r and r["path"]:
                    p.leader = L.n
                    p.why = f"Too panicked to think. Just following {L.name}."
                    p.path = r["path"][:5]
                    return r["path"][0]
        # planners (and anyone falling back to planning)
        blocked = bool(p.path) and any(p.kf[x] for x in p.path)
        if not p.path or p.last_plan < 0:
            self.plan(p, None if p.last_plan < 0 else "lost the way")
        elif blocked:
            self.plan(p, "saw fire blocking the way")
        elif self.algo == "astar" and nf:
            self.plan(p, "saw fire nearby")
        elif self.algo == "astar" and p.wait >= 3 and tick - p.last_plan >= 3:
            p.wait = 0; self.plan(p, "got stuck in the crowd")
        elif self.algo == "astar" and tick - p.last_plan >= 3 and any(self.fire.smoke[x] > .35 and x in p.vis for x in p.path[:5]):
            self.plan(p, "saw thick smoke ahead")
        if p.path and (self.passable(p.path[0]) or (p.crossing and walkable(p.path[0]))):
            return p.path[0]
        if dist[c] <= 1:
            bj, bd = -1, -1
            for j in NB[c]:
                if self.passable(j) and dist[j] > bd:
                    bd, bj = dist[j], j
            if bj >= 0:
                p.why = "The fire is right here! Stepping away from the flames."
                p.path = []
                return bj
        return -1

    # ------------------------------------------------------------------ the tick
    def step(self) -> None:
        """Advance the world by one tick (0.3 s)."""
        if self.done:
            return
        self.tick += 1
        tick, st, F = self.tick, self.st, self.fire
        F.spread(False, self.occ)
        F.spread_smoke()
        F.compute_dist()
        smoke, dist, fire = F.smoke, F.dist, F.fire
        occ = self.occ = {}
        for p in self.people:
            if p.state == "in" and not p.teacher and not p.staff:
                occ[p.cell] = p
        movers: List[Person] = []
        for p in self.people:
            p.prev = p.cell; p.moved = 0; p.want = -1
            if p.state != "in":
                continue
            nx = self.decide(p)
            if nx < 0:
                continue
            if smoke[p.cell] > config.HEAVY_SMOKE and (tick + p.n) % 2 == 0:
                continue                                   # heavy smoke: half speed
            p.want = nx
            movers.append(p)
        movers.sort(key=lambda a: len(a.path) or 99)       # nearest to their exit moves first
        for pas in range(3):
            for p in movers:
                if p.moved or p.blocked_pass == tick * 4 + pas:
                    continue
                t = p.want
                q = occ.get(t)
                if q is not None and not exit_of[t] and not (p.teacher or p.staff):
                    if q.want == p.cell and not q.moved:       # face to face: swap
                        occ[p.cell] = q; occ[t] = p
                        q.prev = q.cell; q.cell = p.cell; q.moved = 1
                        if q.path and q.path[0] == q.cell:
                            q.path.pop(0)
                    else:
                        p.blocked_pass = tick * 4 + pas
                        continue
                elif not (p.teacher or p.staff):
                    occ.pop(p.cell, None)
                    if not exit_of[t]:
                        occ[t] = p
                p.cell = t; p.moved = 1; p.wait = 0
                if p.path and p.path[0] == t:
                    p.path.pop(0)
                if smoke[p.cell] > config.SMOKE_STEP:
                    st["smoke"] += 1
                if fire[p.cell] and not p.burnt:
                    p.burnt = 1; st["burnt"] += 1
                if dist[p.cell] <= config.NEAR_FIRE:
                    st["close"] += 1; p.near += 1
                    if p.n not in self.warned:
                        self.warned.add(p.n)
                        if p.room == "E-510" or p.n == self.watch:
                            if p.type == "habit" and not p.gave_up:
                                msg = f"<b>{p.name}</b> took {'her' if p.fem else 'his'} usual stairs and walked right next to the fire."
                            elif p.type == "herd":
                                msg = f"<b>{p.name}</b> followed the crowd right past the fire."
                            elif self.algo == "bfs":
                                msg = f"<b>{p.name}</b>'s BFS route was the fewest steps, and it ran right past the fire."
                            else:
                                msg = f"<b>{p.name}</b> walked right next to the fire."
                            self.ev("d", msg)
                if grid[p.cell] == EXIT:
                    p.state = "out"; p.exit = exit_of[p.cell]
                    if p.room == "E-510" or p.n == self.watch:
                        self.ev("g", f"<b>{p.name}</b> is out through Exit {p.exit}.")
        waiting = 0
        for p in movers:
            if not p.moved:
                p.wait = max(0, p.wait) + 1; waiting += 1
        st["queue"] = waiting
        q510 = sum(1 for p in movers if not p.moved and p.room == "E-510" and room_at[p.cell] == "E-510")
        if q510 >= 5 and not st["q510"]:
            st["q510"] = 1
            self.ev("w", f"Crowd at the E-510 door: {q510} people queueing to get out.")
        if tick == 1:
            f = [p for p in self.people if p.type == "freeze" and p.room == "E-510"]
            if f:
                self.ev("w", "In E-510, " + ", ".join(f"<b>{p.name}</b>" for p in f) + " froze in panic.")
        t510 = next((p for p in self.people if p.teacher and p.room == "E-510"), None)
        if t510 and t510.state == "in" and room_at[t510.cell] != "E-510" and not st["tLeft"]:
            st["tLeft"] = 1
            self.ev("g", f"{t510.name} checked E-510 was empty and left last.")
        if all(p.state != "in" for p in self.people) or tick > config.MAX_TICKS:
            self.done = True

    # ------------------------------------------------------------------ reporting
    def summary(self) -> dict:
        return {"tick": self.tick, "time": round(self.tick * config.TICK_SECONDS, 1),
                "escaped": sum(p.state == "out" for p in self.people), "people": len(self.people),
                "near": sum(1 for p in self.people if p.near), "burnt": sum(1 for p in self.people if p.burnt),
                "smoke_steps": self.st.get("smoke", 0), "replans": self.st.get("rer", 0),
                "nodes_per_search": round(self.st["nodes"] / self.st["srch"]) if self.st.get("srch") else 0}
