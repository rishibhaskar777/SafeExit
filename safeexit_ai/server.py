"""Local web server: serves the 3D page and a small JSON API backed by the Python AI.

Every browser tab gets its own Simulation (keyed by a random session id).
Standard library only, so it runs anywhere Python 3.9+ is installed.
"""
import base64
import http.server
import json
import threading
from pathlib import Path
from typing import Dict

from .grid import static_meta, N
from .sim import Simulation

WEB_DIR = Path(__file__).resolve().parent.parent / "web"
_sessions: Dict[str, Simulation] = {}
_lock = threading.Lock()


def _b64(values) -> str:
    return base64.b64encode(bytes(values)).decode("ascii")


def _fire_state(sim: Simulation) -> dict:
    F = sim.fire
    return {"fire": [i for i in range(N) if F.fire[i]],
            "smoke": _b64(min(255, int(v * 255 + 0.5)) for v in F.smoke),
            "dist": _b64(min(255, d) for d in F.dist)}


def _state(sim: Simulation) -> dict:
    out = _fire_state(sim)
    out.update({
        "tick": sim.tick, "done": sim.done,
        "st": {k: sim.st.get(k, 0) for k in ("smoke", "rer", "queue", "close", "srch", "nodes")},
        "events": sim.events,
        "people": [[p.cell, p.prev, 1 if p.state == "out" else 0, p.exit, p.frozen, p.guided, p.guiding,
                    round(p.point_yaw, 3), p.say, p.why, p.type, p.near, p.leader] for p in sim.people],
        "path": next((p.path[:90] for p in sim.people if p.n == sim.watch), []),
    })
    sim.events = []
    return out


def handle(path: str, body: dict) -> dict:
    sid = str(body.get("sid", "default"))[:64]
    with _lock:
        if path == "init":
            sim = Simulation(body.get("roster"))
            _sessions[sid] = sim
            meta = static_meta()
            return {"types": [p.type for p in sim.people], "routes": meta["routes"]}
        sim = _sessions.get(sid)
        if sim is None:
            sim = _sessions[sid] = Simulation()
        if path == "alarm":
            sim.alarm(body.get("scenario", "lab"))
            return _fire_state(sim)
        if path == "start":
            if body.get("scenario") and not body.get("keepFire"):
                sim.alarm(body["scenario"])
            sim.start(body.get("algo", "astar"), bool(body.get("keepFire")), body.get("watch"))
            return _state(sim)
        if path == "tick":
            sim.watch = body.get("watch")
            sim.step()
            return _state(sim)
        if path == "meta":
            return static_meta()
    raise KeyError(path)


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".js": "application/javascript", ".woff2": "font/woff2", ".html": "text/html; charset=utf-8"}

    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(WEB_DIR), **k)

    def log_message(self, fmt, *args):
        pass

    def do_POST(self):
        if not self.path.startswith("/api/"):
            self.send_error(404); return
        try:
            n = int(self.headers.get("Content-Length") or 0)
            body = json.loads(self.rfile.read(n) or b"{}")
            data = json.dumps(handle(self.path[5:].split("?")[0], body), separators=(",", ":")).encode()
            self.send_response(200)
        except KeyError:
            self.send_error(404); return
        except Exception as e:  # report errors to the browser instead of crashing
            data = json.dumps({"error": str(e)}).encode()
            self.send_response(500)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)
