"""Draw the README figures straight from the Python engine.

    python tools/make_figures.py          (needs Pillow:  pip install pillow)

Creates
    docs/img/astar-vs-bfs.png   one search, same start, same fire: what each algorithm explores and returns
    docs/img/evacuation.gif     the whole floor evacuating, A* and BFS side by side (top-down)
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from PIL import Image, ImageDraw, ImageFont  # noqa: E402

from safeexit_ai import config  # noqa: E402
from safeexit_ai import grid as G  # noqa: E402
from safeexit_ai.search import BinaryHeap, known_dist  # noqa: E402
from safeexit_ai.sim import Simulation  # noqa: E402

OUT = ROOT / "docs" / "img"

INK, PAPER = (24, 28, 36), (250, 248, 243)
WALL, FLOOR, FURN = (52, 58, 70), (244, 240, 231), (214, 206, 190)
EXITC, FIREC = (31, 157, 85), (232, 69, 44)
BFS_C, AST_C = (59, 110, 230), (22, 163, 74)


def font(size, bold=False):
    for name in (("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"),
                 "/usr/share/fonts/truetype/dejavu/" + ("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"),
                 "arialbd.ttf" if bold else "arial.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return ImageFont.load_default()


def blend(a, b, t):
    return tuple(int(a[i] * (1 - t) + b[i] * t) for i in range(3))


def draw_floor(d, ox, oy, s, fire=None, smoke=None, tint=None):
    for i in range(G.N):
        x, y = G.cx(i), G.cy(i)
        v = G.grid[i]
        col = WALL if v == G.WALL else EXITC if v == G.EXIT else FURN if v == G.FURN else FLOOR
        if v != G.WALL and tint and i in tint:
            col = blend(col, tint[i][0], tint[i][1])
        if smoke is not None and smoke[i] > 0.05 and v != G.WALL:
            col = blend(col, (90, 90, 96), min(0.6, smoke[i] * 0.7))
        if fire is not None and fire[i]:
            col = FIREC
        d.rectangle([ox + x * s, oy + y * s, ox + x * s + s - 1, oy + y * s + s - 1], fill=col)
    lab = font(max(9, s // 2 + 1), True)
    for r in G.ROOMS:
        d.text((ox + r["x0"] * s + 3, oy + r["y0"] * s + 2), r["id"], fill=(120, 112, 98), font=lab)
    for e in G.EXITS:
        x, y = e["cells"][0]
        d.text((ox + x * s + 2, oy + y * s + 1), e["id"], fill=(255, 255, 255), font=lab)


# ---------------------------------------------------------------- figure 1

def traced_bfs(start, kf):
    prev, seen, q, h = [-1] * G.N, bytearray(G.N), [start], 0
    seen[start] = 1
    while h < len(q):
        c = q[h]; h += 1
        if G.exit_of[c]:
            return _path(prev, start, c), q[:h]
        for j in G.NB[c]:
            if not seen[j] and G.walkable(j) and not kf[j]:
                seen[j] = 1; prev[j] = c; q.append(j)
    return None, q


def traced_astar(start, kf, kd, exit_):
    gxy = [(G.cx(g), G.cy(g)) for g in exit_["idx"]]
    h = lambda c: min(abs(G.cx(c) - a) + abs(G.cy(c) - b) for a, b in gxy)
    cost = lambda c: 1 + (config.DANGER_WEIGHT * (5 - kd[c]) ** 2 if kd[c] <= config.DANGER_RADIUS else 0)
    g, prev, closed, order = [1e9] * G.N, [-1] * G.N, bytearray(G.N), []
    Q = BinaryHeap(); g[start] = 0; Q.push(start, h(start))
    while Q.h:
        _, c = Q.pop()
        if closed[c]:
            continue
        closed[c] = 1; order.append(c)
        if G.exit_of[c] == exit_["id"]:
            return _path(prev, start, c), order, g[c]
        for j in G.NB[c]:
            if G.walkable(j) and not kf[j] and not closed[j] and g[c] + cost(j) < g[j]:
                g[j] = g[c] + cost(j); prev[j] = c; Q.push(j, g[j] + h(j))
    return None, order, 1e9


def _path(prev, start, c):
    p = [c]
    while c != start:
        c = prev[c]; p.append(c)
    return p[::-1]


def figure_search():
    sim = Simulation(); sim.alarm("lab"); sim.start("astar", keep_fire=False, watch=None)
    for _ in range(6):
        sim.step()
    fire = sim.fire.fire
    kf = bytearray(fire)
    kd = known_dist(kf, G.grid)
    start = G.idx(17, 20)                               # east side of E-510, by the teacher's desk

    bpath, border = traced_bfs(start, kf)
    best = None
    for e in G.EXITS:
        p, o, c = traced_astar(start, kf, kd, e)
        if p and (best is None or c < best[2]):
            best = (p, o, c)
    apath, aorder, _ = best

    s, pad, top = 22, 28, 96
    pw, ph = G.W * s, G.H * s
    img = Image.new("RGB", (pad * 3 + pw * 2, top + ph + 150), PAPER)
    d = ImageDraw.Draw(img)
    d.text((pad, 18), "Same student, same fire, two algorithms", fill=INK, font=font(26, True))
    d.text((pad, 54), "Start: the east side of E-510 (black dot). Fire (red) started in the Robotics Lab E-511 and has reached the corridor.",
           fill=(90, 96, 110), font=font(16))

    def near(path):
        return sum(1 for c in path if kd[c] <= 2)

    panels = [
        ("BFS: fewest steps", BFS_C, bpath, border, None,
         [f"{len(bpath) - 1} steps to Exit {G.exit_of[bpath[-1]]}",
          f"{near(bpath)} steps within 2 cells of the fire",
          f"{len(border)} cells explored (blue)",
          "Every step costs 1, so it cannot see danger."]),
        ("A*: f(n) = g(n) + h(n), danger-aware", AST_C, apath, aorder, kd,
         [f"{len(apath) - 1} steps to Exit {G.exit_of[apath[-1]]}",
          f"{near(apath)} steps within 2 cells of the fire",
          f"{len(aorder)} cells explored (green)",
          "Orange = danger zone. Step cost 1 + 2(5-d)², h = Manhattan."]),
    ]
    for k, (title, col, path, order, kdist, notes) in enumerate(panels):
        ox = pad + k * (pw + pad)
        tint = {c: (col, 0.28) for c in order}
        if kdist is not None:
            for i in range(G.N):
                if kdist[i] <= config.DANGER_RADIUS and i not in tint and not fire[i]:
                    tint[i] = ((255, 150, 60), 0.12 + 0.08 * (config.DANGER_RADIUS - kdist[i]))
        draw_floor(d, ox, top, s, fire=fire, tint=tint)
        pts = [(ox + G.cx(c) * s + s / 2, top + G.cy(c) * s + s / 2) for c in path]
        d.line(pts, fill=col, width=6, joint="curve")
        x0, y0 = pts[0]
        d.ellipse([x0 - 8, y0 - 8, x0 + 8, y0 + 8], fill=INK, outline=(255, 255, 255), width=2)
        d.text((ox, top + ph + 14), title, fill=col, font=font(20, True))
        for n, t in enumerate(notes):
            d.text((ox, top + ph + 46 + n * 24), "•  " + t, fill=INK, font=font(15))
    OUT.mkdir(parents=True, exist_ok=True)
    img.save(OUT / "astar-vs-bfs.png", optimize=True)
    return {"bfs": (len(bpath) - 1, near(bpath), len(border)), "astar": (len(apath) - 1, near(apath), len(aorder))}


# ---------------------------------------------------------------- figure 2

def record(algo):
    sim = Simulation(); sim.alarm("lab"); sim.start(algo, keep_fire=False, watch=None)
    frames = []
    while True:
        frames.append((bytes(sim.fire.fire), list(sim.fire.smoke),
                       [(p.cell, p.teacher, p.staff, p.near, p.state) for p in sim.people], sim.tick))
        if sim.done:
            return frames
        sim.step()


def figure_gif():
    runs = {"astar": record("astar"), "bfs": record("bfs")}
    n = max(len(v) for v in runs.values())
    s, pad, top = 12, 16, 46
    pw, ph = G.W * s, G.H * s
    frames = []
    for k in range(n + 12):
        img = Image.new("RGB", (pad * 3 + pw * 2, top + ph + 34), PAPER)
        d = ImageDraw.Draw(img)
        for j, (algo, name, col) in enumerate((("astar", "A*", AST_C), ("bfs", "BFS", BFS_C))):
            fr = runs[algo][min(k, len(runs[algo]) - 1)]
            fire, smoke, people, tick = fr
            ox = pad + j * (pw + pad)
            draw_floor(d, ox, top, s, fire=fire, smoke=smoke)
            out = near = 0
            for cell, teacher, staff, nr, state in people:
                near += nr
                if state == "out":
                    out += 1; continue
                x, y = ox + G.cx(cell) * s + s / 2, top + G.cy(cell) * s + s / 2
                c = (245, 166, 35) if teacher else (139, 92, 246) if staff else (37, 99, 235)
                d.ellipse([x - 4.5, y - 4.5, x + 4.5, y + 4.5], fill=c,
                          outline=(220, 38, 38) if nr else (255, 255, 255), width=2 if nr else 1)
            d.text((ox, 10), f"{name}", fill=col, font=font(20, True))
            d.text((ox + 60, 15), f"t = {tick * config.TICK_SECONDS:4.1f} s   out {out}/86   near fire {near}",
                   fill=INK, font=font(13))
        d.text((pad, top + ph + 10), "blue = student   amber = teacher   purple = staff marshal   red ring = came within 2 cells of the fire",
               fill=(90, 96, 110), font=font(12))
        frames.append(img.convert("P", palette=Image.ADAPTIVE, colors=64))
    frames[0].save(OUT / "evacuation.gif", save_all=True, append_images=frames[1:], duration=150, loop=0, optimize=True)
    return n


if __name__ == "__main__":
    print("search figure:", figure_search())
    print("gif frames:", figure_gif())
    print("saved to", OUT)
