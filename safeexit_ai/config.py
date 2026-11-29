"""All tunable numbers in one place. Changing these changes the experiment."""

TICK_SECONDS = 0.3          # one simulation step = 0.3 s shown to the user
VISION = 6                  # a person sees fire/smoke within 6 walkable steps
MAX_TICKS = 260             # safety cap: a run ends after this many ticks

# A* step-cost weights (see search.astar_known)
DANGER_RADIUS = 4           # cells closer than this to KNOWN fire cost extra ...
DANGER_WEIGHT = 2           # ... 2 * (5 - d)^2
SMOKE_WEIGHT = 6            # visible smoke costs 6 * smoke level (0..1)
CROWD_COST = 3              # a visible cell already occupied by someone else

HEAVY_SMOKE = 0.55          # above this, people move every other tick
SMOKE_STEP = 0.30           # a step counts as "through smoke" above this level
NEAR_FIRE = 2               # within 2 cells (about 2 m) counts as "near the fire"

# random seeds (fixed, so every run is reproducible)
FIRE_SEED = 7
TYPE_SEED = 21
