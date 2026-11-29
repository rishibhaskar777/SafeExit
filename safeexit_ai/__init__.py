"""SafeExit AI: the fire-evacuation simulation, written in Python.

The browser only draws. Everything that "thinks" lives here:

* ``grid``    - the building floor (walls, doors, exits, furniture, rooms, seats)
* ``fire``    - fire spread and smoke diffusion (seeded, reproducible)
* ``search``  - A* and BFS on a person's *own* partial knowledge
* ``agents``  - perception and the decision rule of every person
* ``guides``  - teachers and staff marshals who plan and point the way
* ``sim``     - the tick loop: decisions, one-person-per-cell movement, queues, stats
"""
__version__ = "1.0.0"
