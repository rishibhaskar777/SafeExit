# SafeExit 🔥🚪 — AI Fire-Evacuation Simulator

**A\* vs BFS in a real-looking college building.** A fire breaks out during a lecture. Teachers plan the escape route with an AI search algorithm, students act on what they can actually see, and you watch, in 3D, how the choice of algorithm decides who walks past the flames.

![Python 3.9+](https://img.shields.io/badge/python-3.9%2B-3776AB) ![No installs](https://img.shields.io/badge/dependencies-none-2EE071) ![Runs offline](https://img.shields.io/badge/runs-offline-2EE071) ![License: MIT](https://img.shields.io/badge/license-MIT-blue)

![Floor-plan view during an evacuation](docs/img/floorplan.png)

> Project for **CA205B – AI and Its Applications** (CA-2 Project Exhibition, 01 Dec 2026) · **KIET Group of Institutions**
> **Nitin Mittal** (202501100200231) · **Rishi Bhaskar** (202501100200268) · B.Tech CSE, Section D

---

## Quick start

You only need **Python 3.9 or newer**. Nothing to install, no internet needed.

| Windows | macOS / Linux |
|---|---|
| Double-click **`run_windows.bat`** | `python3 safeexit.py` |
| or `python safeexit.py` | or `./run_mac_linux.sh` |

The simulator opens at **http://localhost:8765** (the next free port if 8765 is busy). Use Chrome or Edge on a laptop for the best experience.

```
python safeexit.py --port 9000      # choose a port
python safeexit.py --no-browser     # don't open the browser automatically
```

## The story (60-second demo)

1. **Pick where the fire starts:** the lab next door (default), by the West stairs, inside your classroom, or across the corridor.
2. **10:42 AM, Room E-510.** A lecture on search algorithms is in progress: students on laptops, the teacher at the board.
3. **The alarm rings.** The screen shows which room is on fire, and the teacher says *"Stay calm! Don't panic. I will lead you out."*
4. **Pick a student, then choose how the teachers plan the route:** **A\*** or **BFS**. Hover a card to see how it decides.
5. **Floor-plan view.** Teachers walk out first and point the way from the corridor, and staff marshals direct people at junctions. Students follow, queue at doors and sometimes panic.
6. **Results.** Press *Now try BFS* (or A\*) and compare the two runs side by side.

![Inside classroom E-510](docs/img/classroom.png)

## Where is the AI?

Every person is a **goal-based agent** that runs a **Perceive → Plan → Act → Re-plan** loop every 0.3 s.

| | |
|---|---|
| **Performance** | get out quickly, never step on fire, stay away from flames and smoke |
| **Environment** | 40 × 24 grid of a building floor (≈0.9 m per cell), 4 classrooms, 1 faculty room, 3 stairways, spreading fire and smoke |
| **Actuators** | move one cell (up, down, left, right) or wait |
| **Sensors** | the evacuation map on the classroom wall, the PA announcement ("Fire in E-511"), and anything within **6 steps** of where they stand (partial observability) |

**Teachers** plan their class's route with the chosen algorithm, go out first, and stand in the corridor pointing the way. They also help students who froze, and leave last. **Staff marshals** do the same at corridor junctions. Anyone who sees new fire or thick smoke on their route **re-plans**.

### A\* search: the safest route

`f(n) = g(n) + h(n)`

- **g(n)**, the cost so far: every step costs 1, plus **2 · (5 − d)²** when the step is within 4 cells of fire someone knows about, plus **6 × smoke** on cells they can see, plus **3** for a cell they can see is occupied.
- **h(n)**, the Manhattan distance to the exit. It never overestimates the real cost, so it is **admissible** and A\* returns the cheapest path.

### BFS: the shortest route

BFS explores level by level and returns the route with the **fewest steps**. Every step counts the same, so it avoids a cell only if it is burning. It happily walks people right next to the flames.

### Human behaviour

Not everyone listens. About 20 % follow the crowd, 8 % head for "their usual stairs", and 10 % freeze until a teacher reaches them or the flames get close. Only one person fits in a cell, so **queues form at doors**.

## Results (default scenario: fire in the lab next door, 86 people)

| | **A\*** | **BFS** |
|---|---|---|
| Everyone out | ✅ 86 / 86 | ✅ 86 / 86 |
| Students led past the fire | **0** of 76 | **23** of 76 |
| People within 2 m of the fire | **4** | **28** |
| Steps taken through smoke | **18** | **77** |

Both algorithms get everyone out. **A\*** takes a slightly longer path but keeps people away from danger, while **BFS** takes the shortest path straight past the fire. Every run is deterministic: the same scenario and algorithm always give the same result.

![Results comparison](docs/img/results.png)

## Features

- 4 fire scenarios, including a fire inside your own classroom.
- 86 people, each with a unique look. Boys and girls are distinct, and every class has a different teacher.
- Teachers' speech bubbles, staff marshals, roll call at the assembly points.
- Static green **EXIT** signs in the corridors, and an **evacuation plan** (with "You are here") in every classroom and in a full-screen panel.
- A live decisions feed, plus a *Watching* card that explains what the selected person knows and why they chose their move.
- An in-app **Assumptions** panel that states every simplification honestly.
- Smoke that slows people down, queues at doors, and spreading fire.

![Evacuation plan panel](docs/img/evacuation-plan.png)

## Assumptions and limitations

This is a **search-algorithm demonstration, not a certified safety tool**.

- The floor is a grid of ≈0.9 m cells, and one step takes 0.3 s.
- Fire spreads with a simple probability model, and smoke diffuses between neighbouring cells. Neither is real fire physics.
- There is no crowd-crush physics: only one person fits in a cell, and the person closest to their exit moves first.
- The behaviour percentages (panic, crowd-following, freezing) are illustrative, not measured.
- Only the planner changes between runs. The building, fire, people and random seed stay identical.

## Viva questions

<details><summary><b>Is A* always better than BFS?</b></summary>
No. A* spends more computation per search, and its route is sometimes longer. It is safer here because danger is part of its cost function. In an empty, fire-free building, A* and BFS give the same path length.
</details>
<details><summary><b>Why not Dijkstra?</b></summary>
Dijkstra would find the same cheapest path, because it is A* with h = 0. The Manhattan heuristic lets A* expand far fewer cells, which matters when 86 agents re-plan every few ticks.
</details>
<details><summary><b>How do people know the way out?</b></summary>
From the evacuation map posted in every classroom, the PA announcement, and what they can see within 6 steps. They don't know the whole fire. They discover it, and re-plan when they do.
</details>
<details><summary><b>How is crowding handled?</b></summary>
Only one person fits in a cell, so doors become queues. A* planners who are stuck re-plan around the crowd they can see. BFS planners just wait.
</details>
<details><summary><b>What would you add next?</b></summary>
Multiple floors and staircases, door-capacity models calibrated with real drill data, and live sensor input from smoke detectors.
</details>

## Project structure

```
SafeExit/
├── safeexit.py          launcher: local web server (standard library only) + opens the browser
├── run_windows.bat      double-click to run on Windows
├── run_mac_linux.sh     run on macOS / Linux
├── web/
│   ├── index.html       the simulator: building, agents, A* / BFS, fire and smoke model, 3D story mode
│   └── lib/             Three.js r147 + OrbitControls, Inter font (bundled for offline use)
└── docs/img/            screenshots used in this README
```

## Team

| Name | Roll number | Branch |
|---|---|---|
| Nitin Mittal | 202501100200231 | B.Tech CSE, Section D |
| Rishi Bhaskar | 202501100200268 | B.Tech CSE, Section D |

KIET Group of Institutions · CA205B – AI and Its Applications · CA-2 Project Exhibition, 01 Dec 2026

## License

[MIT](LICENSE) © 2026 Nitin Mittal and Rishi Bhaskar
