<div align="center">

# SafeExit

### A\* vs BFS fire evacuation, simulated with 86 autonomous agents

A fire breaks out during a lecture on the 5th floor of a college block. Teachers plan the escape route with a search algorithm, students act only on what they can see and hear, and a 3D view shows how the choice of algorithm decides who walks past the flames.

![Python 3.9+](https://img.shields.io/badge/python-3.9%2B-3776AB?logo=python&logoColor=white)
![AI engine](https://img.shields.io/badge/AI%20engine-pure%20Python-3776AB)
![Dependencies](https://img.shields.io/badge/dependencies-none-2EA44F)
![Offline](https://img.shields.io/badge/runs-offline-2EA44F)
![Tests](https://img.shields.io/badge/tests-10%20passing-2EA44F)
![Three.js](https://img.shields.io/badge/3D-Three.js%20r147-000000?logo=three.js)
![License](https://img.shields.io/badge/license-MIT-blue)

<sub><b>KIET Group of Institutions · CA205B AI and Its Applications · AI Exhibition 2026</b></sub>

<img src="docs/img/campus-hero.jpg" alt="SafeExit campus edition with AI Vision: the BFS search, the chosen route past the fire and the A* alternative" width="100%">

<sub><b>AI Vision</b> in the campus edition: the cells BFS explored, its route to Exit C past the fire (gold), the route A\* would take instead (dashed) and the reason, in plain words.</sub>

</div>

---

## Contents

1. [Quick start](#quick-start)
2. [At the exhibition: 3-minute demo](#at-the-exhibition-3-minute-demo)
3. [Campus edition (exhibition)](#campus-edition-exhibition)
4. [The problem as an AI problem](#the-problem-as-an-ai-problem)
5. [BFS vs A\*, explained](#bfs-vs-a-explained)
6. [The agents](#the-agents)
7. [The environment: building, fire and smoke](#the-environment-building-fire-and-smoke)
8. [Architecture](#architecture)
9. [Results](#results)
10. [Testing and reproducibility](#testing-and-reproducibility)
11. [Configuration](#configuration)
12. [Project structure](#project-structure)
13. [Assumptions and limitations](#assumptions-and-limitations)
14. [Team](#team)

---

## Quick start

Requirements: **Python 3.9 or newer**. No `pip install`, no internet. Everything, including Three.js and the font, ships in the repository.

```bash
git clone https://github.com/rishibhaskar777/SafeExit.git
cd SafeExit
python safeexit.py            # Windows: you can also double-click run_windows.bat
```

The local server starts and your browser opens the **campus edition** at **http://localhost:8765/campus.html** (the next free port is used if 8765 is busy). Chrome or Edge on a laptop or desktop gives the best result.

No Python on the machine? Double-click **`web/campus.html`**. It is one self-contained file and runs straight from the disk.

| Option | Effect |
|---|---|
| `--port 9000` | use a specific port |
| `--no-browser` | start the server without opening a browser |

---

## At the exhibition: 3-minute demo

Run `python safeexit.py` (or double-click `run_windows.bat`) and press **F11** for full screen.

| Step | What to do | What to say |
|---|---|---|
| 1 | Pick **The lab next door** and press **Enter the classroom**. | "A normal lecture in room E-510 of Block E. 86 people on the floor, each one is an independent agent." |
| 2 | Let the lecture run (or press **Skip to alarm**). | "Dr. Sharma is teaching exactly what we built: BFS explores level by level, A\* adds a heuristic, f(n) = g(n) + h(n)." |
| 3 | The alarm rings. | "Students panic: some freeze, some follow the crowd, some head for their usual stairs. Nobody gets magic arrows." |
| 4 | Choose **Lead with BFS**. | "In a real fire the teacher decides. Every teacher and marshal now plans with BFS: the fewest steps." |
| 5 | Press **AI Vision** (or **V**). | "This is the AI thinking: the cells it explored, the route it picked, and why. BFS walks the class past the fire." |
| 6 | When it finishes, press **Now try A\***. | "Same building, same fire, same people. A\* weighs danger, so the queue moves away from the flames." |
| 7 | Show the results table. | "Both clear the floor in about 15 seconds, but with BFS 28 people pass the fire, with A\* only 4." |

**Controls:** drag to rotate, scroll to zoom, tap a person to watch them, **1×/2×** for speed, **V** for AI Vision, **Evacuation plan** for the floor map, **Assumptions** for the model's limits.

**Key numbers (fire in the lab next door):**

| | A\* | BFS |
|---|---|---|
| Time to clear the floor | 15.3 s | 15.6 s |
| People who passed near the fire | **4** | **28** |
| Steps taken through smoke | 18 | 79 |

---

## Campus edition (exhibition)

A cozy 3D game version of the same evacuation, built for the exhibition. Chibi students attend a lecture in Block E, inside a walled KIET campus with other blocks, roads, parking, a football ground and a basketball court. Then the fire alarm goes off.

| | |
|---|---|
| ![The campus](docs/img/campus-1-campus.jpg) | **1. The campus.** Block E inside a tall boundary wall with the main gate, two more college blocks, parking and sports grounds. The clocks show the real time of day. |
| ![Lecture in E-510](docs/img/campus-2-class.jpg) | **2. Lecture in progress.** Dr. Sharma teaches search algorithms in E-510. Teachers in every classroom walk along the board, write on it and turn back to their class. |
| ![Panic](docs/img/campus-3-panic.jpg) | **3. The alarm.** Students jump up and shout: *"Fire!!", "Where is the exit?!", "My bag!"* Nobody knows which way is safe. |
| ![The teacher chooses](docs/img/campus-4-teacher.jpg) | **4. The teacher takes charge.** *"Don't panic! Students, follow me!"* You play the teacher and choose how the escape route is planned: **Lead with A\*** or **Lead with BFS**. Every teacher and marshal on the floor uses the same method. |
| ![The teacher leads](docs/img/campus-5-evacuation.jpg) | **5. The teacher leads.** The teacher runs to the door first and the class follows. Marshals point the way at the junctions, the live-decisions feed explains every choice. |
| ![AI Vision](docs/img/campus-7-aivision.jpg) | **6. AI Vision.** The camera flies overhead and the search replays live: cells light up in the order the planner explores them, the panel streams g, h and f for the cell being checked, the chosen route is drawn with g/h/f labels and the heuristic line, and a panel explains in plain words why this route was chosen. |
| ![Results](docs/img/campus-6-results.jpg) | **7. Results.** Time to clear the floor, steps through smoke and people who came near the fire, A\* and BFS side by side. Replay, switch algorithm or move the fire. |

The campus edition runs its own copy of the agent model and the A\* / BFS planners in the browser (JavaScript), so it works from a single file without a server, and it is light enough for an ordinary laptop.

---

## The problem as an AI problem

Each of the 86 people is a **goal-based agent** in a **partially observable, dynamic, multi-agent** environment.

| PEAS | |
|---|---|
| **Performance** | Leave the building quickly, never step on fire, and keep away from flames and smoke. |
| **Environment** | A 40 × 24 grid of floor 5 (about 0.9 m per cell) with 4 classrooms, 2 labs, a faculty room, corridors, 3 stairways, spreading fire and drifting smoke. |
| **Actuators** | Move one cell (left, right, up or down), wait, speak, or point the way. |
| **Sensors** | The evacuation plan on the wall, the PA announcement ("fire in E-511"), and anything within **6 walkable steps** of where they stand. |

| Property | Value | Why it matters |
|---|---|---|
| Observability | **Partial** | No one sees the whole fire. Plans are built from a private *belief map* and rebuilt when it changes. |
| Dynamics | **Dynamic** | Fire and smoke grow while people move, so a route that was safe can become unsafe. |
| Agents | **Multi-agent** | One person per cell causes queues at doors and makes crowding a planning cost. |
| Determinism | **Stochastic, seeded** | Fire spread is random, but seeded, so every run can be reproduced exactly. |

**State space:** each walkable cell is a node and each move to a neighbouring cell is an edge. That gives 593 walkable nodes. Searches re-run whenever an agent's beliefs change.

---

## BFS vs A\*, explained

Both algorithms search the same graph from the same start cell, using the same belief map. They differ only in **what counts as a good path**.

![A* vs BFS on the same start and fire](docs/img/astar-vs-bfs.png)

<sub>Generated by <code>tools/make_figures.py</code> from the real engine. The shaded cells are the cells each algorithm explored before it found its answer.</sub>

### BFS: breadth-first search (uninformed)

BFS expands the frontier one ring at a time, using a FIFO queue. The first time it reaches an exit, it has found the route with the **fewest steps**.

```text
BFS(start):
    queue ← [start];  seen ← {start}
    while queue not empty:
        c ← queue.pop_front()
        if c is an exit: return path to c
        for n in neighbours(c):                  # left, right, up, down
            if n walkable and n not known-burning and n not in seen:
                seen.add(n);  parent[n] ← c;  queue.push_back(n)
```

- **Complete:** yes. **Optimal:** in number of steps.
- **Time and memory:** O(V + E). Here it explores about 120 to 190 cells per search.
- **Blind spot:** every step costs 1. A cell right next to the flames looks exactly like a cell 20 m away. BFS only avoids cells it *knows are burning*, so it happily routes people along a burning wall.

### A\* search (informed)

A\* always expands the node with the smallest

> **f(n) = g(n) + h(n)**

where **g(n)** is the real cost from the start to *n*, and **h(n)** is an estimate of the cost from *n* to the exit.

**The step cost** (`safeexit_ai/search.py → astar_known`) is what makes A\* fire-aware. Entering cell *n* costs

```text
cost(n) = 1                                   one step
        + 2 · (5 − d)²     if d ≤ 4            d = distance to the nearest KNOWN fire
        + 6 · smoke(n)     if n is visible     smoke level 0..1
        + 3                if n is visible and someone else is standing on it
```

| Distance to fire *d* | 0 (burning) | 1 | 2 | 3 | 4 | ≥ 5 |
|---|---|---|---|---|---|---|
| Cost to enter the cell | blocked | 33 | 19 | 9 | 3 | **1** |

The penalty grows **quadratically** as you get closer. A\* will gladly take a few extra steps to avoid passing right beside the fire. If there is no other way, it still takes the risky route instead of giving up.

**The heuristic** is the Manhattan distance to the nearest cell of the target exit:

> h(n) = |x<sub>n</sub> − x<sub>exit</sub>| + |y<sub>n</sub> − y<sub>exit</sub>|

Every step costs **at least 1** and people move in 4 directions, so *h* never overestimates the true remaining cost. It is **admissible** (and consistent), so A\* returns the **cheapest** path under the cost above. The heuristic also points the search at the exit, so A\* explores fewer cells than BFS (about 40 to 110 per search, compared with 120 to 190 for BFS).

A leader runs A\* once for **each of the 3 exits** and takes the cheapest result. Because of that, A\* may pick a different staircase than BFS, as in the figure above: 25 steps to Exit A with no fire contact, against 22 steps to Exit C right past the lab.

**Implementation details:**

- The priority queue is a hand-written **binary heap**. A cell may be pushed more than once, and stale copies are skipped by a `closed` set (lazy deletion).
- `g` values are stored as float32 so the Python engine gives results identical to the original browser prototype (see [Testing](#testing-and-reproducibility)).
- Searches use the agent's **belief map** (`kf`): fire that person has seen or heard announced, not the true fire.

### Side by side

| | **BFS** | **A\*** |
|---|---|---|
| Type | uninformed | informed (heuristic) |
| Data structure | FIFO queue | min-priority queue (binary heap) |
| Optimises | number of steps | step count **plus** danger, smoke and crowding |
| Knows about danger | only cells known to be burning | a distance-based penalty field around known fire |
| Cells explored per search (this project) | about 120–190 | about 40–110 |
| Typical behaviour | shortest route, even past flames | slightly longer, much safer |

---

## The agents

Every 0.3 s each agent runs **Perceive → Update beliefs → Plan → Act**.

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontFamily':'Inter, Segoe UI, Arial, sans-serif','fontSize':'15px','primaryColor':'#fbeccd','primaryTextColor':'#4a2f1a','primaryBorderColor':'#8a5a34','lineColor':'#c0672a','tertiaryColor':'#fff7e6','edgeLabelBackground':'#fff7e6'}}}%%
flowchart LR
    P["👁️ <b>Perceive</b><br/>fire and smoke<br/>within 6 steps<br/>who is nearby"] --> B["🧠 <b>Update beliefs</b><br/>new fire?<br/>smoke on my route?"]
    B --> D{"Route<br/>still safe?"}
    D -->|yes| A["🚶 <b>Act</b><br/>take the next step<br/>or wait in the queue"]
    D -->|no| R["🔁 <b>Re-plan</b><br/>A* or BFS<br/>on the belief map"]
    R --> A
    A -.->|every 0.3 s| P
    classDef sense fill:#e9f9ee,stroke:#2fae5a,stroke-width:2px,color:#1d6b33
    classDef think fill:#fbeccd,stroke:#8a5a34,stroke-width:2px,color:#4a2f1a
    classDef ask fill:#fff1df,stroke:#f08c2a,stroke-width:2px,color:#9a4f10
    classDef plan fill:#fff4c9,stroke:#d9a91c,stroke-width:2px,color:#5a4300
    classDef act fill:#e8f0ff,stroke:#3b6fd1,stroke-width:2px,color:#1f3f7a
    class P sense
    class B think
    class D ask
    class R plan
    class A act
```

| Role | How it behaves |
|---|---|
| **Teacher** (4) | Plans the class route with the chosen algorithm, walks out first, then stands in the corridor pointing the way ("Don't panic, follow me to Exit A"). Goes back for students who froze and leaves last. |
| **Staff marshal** (4) | Stands at a corridor junction and redirects anyone passing, using the same algorithm. |
| **Planner** (about 62 %) | Uses the posted evacuation plan and the teacher's direction, and re-plans on seeing fire or smoke. |
| **Crowd-follower** (about 20 %) | Copies whoever is moving nearby until a teacher or marshal takes charge. |
| **Habit** (about 8 %) | Heads for "their usual stairs" until they can see that the route is unsafe. |
| **Freezer** (about 10 %) | Does not move for a few seconds, until a teacher reaches them or the fire comes close. |

**Movement rules:** one person per cell. Moves are resolved in 3 passes, with the person closest to their exit going first, so queues form naturally at doors. Two people facing each other can swap. Heavy smoke (above 0.55) halves walking speed. Nobody may step onto a burning cell. The engine enforces this, and the tests check it.

---

## The environment: building, fire and smoke

- **Grid:** 40 × 24 cells. Cell types are floor, wall, exit and furniture (desks, lab benches, cupboards). There are 3 exits: A (West stairs), B (East stairs) and C (North stairs).
- **Fire:** a cellular automaton. Each burning cell can ignite walkable neighbours with a scenario-specific probability each tick. While the fire is still inside its room it stays contained, and then it reaches the corridor. Furniture burns. Cells with people on them are never ignited.
- **Smoke:** a diffusion field. Every tick each cell moves towards the average of its neighbours, and burning cells act as sources. People see it and avoid it (A\* only), and it slows them down.
- **Distance to fire:** a BFS from all burning cells, recomputed every tick. It is used for the "near fire" statistic and the danger penalty.
- **Randomness:** a 32-bit *Mulberry32* generator with fixed seeds, so every run is reproducible.

![Floor-plan view: teachers and marshals directing people while the lab burns](docs/img/floorplan.png)

---

## Architecture

The campus edition is **one self-contained page**: the fire model, the 86 agents, both planners and the 3D view all run in the browser, so it works offline from a single file. `python safeexit.py` only serves the page locally and opens it. The Python package `safeexit_ai` is the reference engine with the same model, and the unit tests run against it.

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontFamily':'Inter, Segoe UI, Arial, sans-serif','fontSize':'15px','primaryColor':'#fbeccd','primaryTextColor':'#4a2f1a','primaryBorderColor':'#8a5a34','lineColor':'#c0672a','tertiaryColor':'#fff7e6','clusterBkg':'#fff7e6','clusterBorder':'#e0b77d','edgeLabelBackground':'#fff7e6'}}}%%
flowchart TB
    L["▶️ <b>python safeexit.py</b><br/>serves web/campus.html locally and opens the browser<br/>(or double-click the file: it runs offline)"]
    subgraph SIM["⚙️ Simulation loop in the page · every 0.3 s"]
        direction LR
        F["🔥 <b>Fire and smoke</b><br/>spread on the<br/>40 × 24 grid"] --> AG["👥 <b>86 agents</b><br/>perceive → believe<br/>→ plan → act"]
        AG --> TC{"🧑‍🏫 Teacher's<br/>choice"}
        TC -->|A*| AS["<b>A*</b><br/>f = g + h<br/>danger-aware"]
        TC -->|BFS| BF["<b>BFS</b><br/>fewest steps<br/>ring by ring"]
    end
    subgraph VIEW["🎮 What you see · Three.js"]
        direction LR
        R3["🏫 <b>3D campus</b><br/>classrooms, people,<br/>fire and smoke"]
        AV["👁️ <b>AI Vision</b><br/>search replay,<br/>g / h / f and why"]
        HUD["📊 <b>HUD and results</b><br/>live decisions, minimap,<br/>A* vs BFS table"]
        R3 ~~~ AV ~~~ HUD
    end
    PY["🐍 <b>safeexit_ai</b> (Python) · reference engine with the same model and the unit tests"]
    L --> SIM
    SIM --> VIEW
    PY -.->|same model, tested| SIM
    classDef run fill:#e9f9ee,stroke:#2fae5a,stroke-width:2px,color:#1d6b33
    classDef fire fill:#ffe3d3,stroke:#d0402a,stroke-width:2px,color:#7a1f10
    classDef core fill:#fbeccd,stroke:#8a5a34,stroke-width:2px,color:#4a2f1a
    classDef ask fill:#fff1df,stroke:#f08c2a,stroke-width:2px,color:#9a4f10
    classDef astar fill:#e9f9ee,stroke:#2fae5a,stroke-width:2.5px,color:#1d6b33
    classDef bfs fill:#fff1df,stroke:#f08c2a,stroke-width:2.5px,color:#9a4f10
    classDef view fill:#e8f0ff,stroke:#3b6fd1,stroke-width:2px,color:#1f3f7a
    classDef py fill:#f3ead9,stroke:#8a6a4a,stroke-width:1.5px,stroke-dasharray:5 4,color:#5a3d22
    class L run
    class F fire
    class AG core
    class TC ask
    class AS astar
    class BF bfs
    class R3,AV,HUD view
    class PY py
    style SIM fill:#fff7e6,stroke:#8a5a34,stroke-width:2px,color:#4a2f1a
    style VIEW fill:#f3f7ff,stroke:#3b6fd1,stroke-width:2px,color:#1f3f7a
```

- **Planners:** BFS uses a plain queue; A\* uses a binary heap with f = g + h, where g includes the fire, smoke and crowding costs and h is the Manhattan distance to the exit.
- **Renderer:** Three.js r147 with merged and instanced meshes, so it runs smoothly on an ordinary laptop. Textures are decoded in the shader, so they look the same on every GPU.
- **AI Vision:** replays the recorded search of the watched person on an overlay texture, with the live g / h / f readout and the A\* vs BFS comparison.

---

## Results

All four scenarios, all 86 people. Generated with `python tools/check_sim.py`.

| Scenario | Algorithm | Time to clear | Near fire | Steps through smoke | Re-plans | Cells explored per search |
|---|---|---|---|---|---|---|
| **Lab next door** (default) | **A\*** | 14.7 s | **4** | **18** | 0 | 83 |
| | BFS | 15.3 s | 28 | 77 | 0 | 141 |
| **By the West stairs** | **A\*** | 23.1 s | **0** | **0** | 6 | 112 |
| | BFS | 24.9 s | 11 | 39 | 2 | 187 |
| **Inside your classroom** | **A\*** | 15.3 s | **4** | **9** | 3 | 43 |
| | BFS | 18.9 s | 25 | 109 | 0 | 156 |
| **Lab across the corridor** | **A\*** | 17.1 s | **6** | **14** | 0 | 84 |
| | BFS | 22.2 s | 21 | 73 | 1 | 165 |

<sub>"Near fire" means people who came within 2 cells of a burning cell. Everyone escapes and nobody steps onto fire in all 8 runs.</sub>

**What the numbers say:**

- In **all four scenarios** the fire sits beside somebody's shortest way out, and A\* cuts the number of people near the fire by **71–100 %** and steps through smoke by **77–100 %**.
- A\* is never slower here: when the fire blocks the short way (your own classroom, the corridor outside E-503), the BFS crowd squeezes past the flames and through thick smoke, which slows everyone down.
- The people A\* still leads near the fire are mostly those seated right next to it when it starts; no route can avoid that.
- A\* explores **fewer cells per search** in every scenario, because of the heuristic.
- A\* is not "always better". It is better **when its cost function captures the real risk**: if the fire is far from every shortest route, both algorithms pick the same paths.

In the default scenario, **0 of 76** students following A\* leaders were led past the fire, compared with **23 of 76** under BFS.

---

## Testing and reproducibility

```bash
python -m unittest discover -s tests -v     # 10 tests
python tools/check_sim.py                   # all 8 scenario × algorithm runs and the results table
```

| Test | Checks |
|---|---|
| `TestRandom` | The Mulberry32 generator matches the reference sequence bit for bit. |
| `TestBuilding` | 3 exits, 86 people (78 students, 4 teachers, 4 marshals), and every seat can reach an exit. |
| `TestSearch` | The heap pops in priority order, and BFS returns the shortest path. |
| `TestCampusEdition` | `web/campus.html` is self-contained (no external scripts, styles or fonts) and contains both planners and the teacher's choice. |
| `TestSimulation` | Every scenario × algorithm: all 86 escape, **0 on fire**, no deadlock, results match the reference run, A\* has less fire exposure than BFS where it should, and runs are deterministic. |

The figures in this README are generated from the engine with `python tools/make_figures.py` (that script needs Pillow: `pip install pillow`).

---

## Configuration

Every number that shapes the experiment is in [`safeexit_ai/config.py`](safeexit_ai/config.py).

| Setting | Default | Meaning |
|---|---|---|
| `VISION` | 6 | how far (in walkable steps) a person can see fire and smoke |
| `DANGER_RADIUS` / `DANGER_WEIGHT` | 4 / 2 | A\* penalty `2·(5−d)²` within 4 cells of known fire |
| `SMOKE_WEIGHT` | 6 | A\* cost per unit of visible smoke |
| `CROWD_COST` | 3 | A\* cost of a visible occupied cell |
| `HEAVY_SMOKE` | 0.55 | above this smoke level, people walk at half speed |
| `NEAR_FIRE` | 2 | radius used for the "near fire" statistic |
| `FIRE_SEED`, `TYPE_SEED` | 7, 21 | random seeds for the fire and behaviour types |

If you change a weight, `check_sim.py` shows the effect immediately (the reference column will flag the change).

---

## Project structure

```text
SafeExit/
├── safeexit.py              launcher: starts the local server and opens the browser
├── run_windows.bat          double-click launcher for Windows
├── run_mac_linux.sh         launcher for macOS / Linux
│
├── safeexit_ai/             the AI engine (pure Python, standard library only)
│   ├── config.py            tunable numbers: vision, A* weights, seeds
│   ├── rng.py               Mulberry32 seeded random generator
│   ├── grid.py              building: walls, doors, rooms, exits, furniture, seats, posted routes
│   ├── fire.py              fire automaton, smoke diffusion, distance-to-fire field
│   ├── search.py            A* and BFS on partial knowledge, binary heap
│   ├── sim.py               agents, teachers, marshals, behaviour types, movement, statistics
│   └── server.py            JSON API + static file server
│
├── web/                     the browser side
│   ├── campus.html          campus edition: one self-contained file (3D campus, its own A*/BFS agents)
│   ├── js/app.js            Three.js scene, story mode, animation, UI
│   ├── css/style.css        styles
│   └── lib/                 Three.js r147, OrbitControls, Inter font (vendored for offline use)
│
├── tests/
│   ├── test_ai.py           unit and simulation tests
│   └── test_campus.py       checks for the campus edition
├── tools/
│   ├── check_sim.py         runs every scenario and prints the results table
│   └── make_figures.py      draws the README figures from the engine
└── docs/img/                screenshots and figures
```

---

## Assumptions and limitations

This is a **search-algorithm demonstration, not a certified fire-safety tool.**

- Space is a grid of cells about 0.9 m wide, people move in 4 directions, and one step is 0.3 s.
- Fire and smoke follow simple probabilistic and diffusion rules, not computational fluid dynamics. Heat, toxicity and visibility are reduced to one smoke value.
- There are no crowd-crush physics: one person fits in a cell, and priority goes to whoever is closest to their exit.
- The behaviour shares (crowd-following, habit, freezing) are illustrative, not measured.
- Between an A\* run and a BFS run, **only the planner changes**. The building, fire, people and seeds stay identical, so the comparison is fair.

**Possible extensions:** multi-floor buildings with stairwell congestion, D\* Lite for incremental re-planning, learned behaviour parameters from evacuation drill data, and exporting real floor plans into the grid.

---

## Team

Built for **CA205B – AI and Its Applications** (CA-2 Project Exhibition, 01 Dec 2026), **KIET Group of Institutions, Ghaziabad**.

| Name | Roll number | Programme |
|---|---|---|
| **Nitin Mittal** | 202501100200231 | B.Tech CSE, Section D |
| **Rishi Bhaskar** | 202501100200268 | B.Tech CSE, Section D |
| **Rishabh Singh** | 202501100200267 | B.Tech CSE |
| **Yash** | 2026D00211C01006 | B.Tech CSE |

## License

[MIT](LICENSE) © 2026 Nitin Mittal and Rishi Bhaskar
