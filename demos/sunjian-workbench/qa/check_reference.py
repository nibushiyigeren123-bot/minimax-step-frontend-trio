"""Independent voxel calculation for the reference puzzle, without product code."""

import json
from pathlib import Path


REFERENCE = Path(__file__).resolve().parents[1] / "reference" / "01.json"
SOURCE = json.loads(REFERENCE.read_text(encoding="utf-8"))
ORDER = tuple(piece["id"] for piece in SOURCE["pieces"])
VOXELS = {piece["id"]: tuple(map(tuple, piece["voxels"])) for piece in SOURCE["pieces"]}
START = tuple(tuple(piece["position"]) for piece in SOURCE["pieces"])
ROUTE = (
    ("move", "C", "-X"), ("move", "A", "-Y"), ("move", "C", "-X"),
    ("move", "C", "+Z"), ("remove", "A", "+X"), ("remove", "C", "-X"),
    ("move", "B", "-Z"), ("remove", "B", "-X"), ("remove", "D", "+X"),
)


def occupied(piece, position):
    return {tuple(a + b for a, b in zip(voxel, position)) for voxel in VOXELS[piece]}


def obstacles(state, skip):
    return {
        cell: piece
        for index, (piece, position) in enumerate(zip(ORDER, state))
        if index != skip and position is not None
        for cell in occupied(piece, position)
    }


def shifted(position, axis, delta):
    return tuple(value + (delta if i == axis else 0) for i, value in enumerate(position))


def blocking(state, index, axis, delta):
    other = obstacles(state, index)
    target = occupied(ORDER[index], shifted(state[index], axis, delta))
    return [(cell, other[cell]) for cell in sorted(target & other.keys())]


def escape(state, index, axis, sign):
    other = obstacles(state, index)
    # Once the moving piece's trailing face passes all other cubes in this
    # direction, no future step along the ray can collide.
    tail = min(sign * cell[axis] for cell in occupied(ORDER[index], state[index]))
    if not other:
        return 1
    travel = max(1, 1 + max(sign * cell[axis] for cell in other) - tail)
    for step in range(1, travel + 1):
        cells = occupied(ORDER[index], shifted(state[index], axis, step * sign))
        if cells & other.keys():
            return None
    return travel


def replace(state, index, position):
    return state[:index] + (position,) + state[index + 1:]


def validate_route(start):
    state = start
    route = []
    for action, piece, direction in ROUTE:
        index = ORDER.index(piece)
        axis = "XYZ".index(direction[1])
        sign = 1 if direction[0] == "+" else -1
        assert state[index] is not None, (action, piece, direction, "已取出")
        if action == "move":
            assert not blocking(state, index, axis, sign), (piece, direction)
            end = shifted(state[index], axis, sign)
            record = {"position": end}
        else:
            travel = escape(state, index, axis, sign)
            assert travel is not None, (piece, direction)
            end = None
            record = {"position": state[index], "clear_after_steps": travel}
        state = replace(state, index, end)
        route.append(dict(piece=piece, direction=direction, action=action, **record))
    assert all(position is None for position in state)
    return state, route


if __name__ == "__main__":
    assembled_occupancy = sum(len(occupied(piece, pos)) for piece, pos in zip(ORDER, START))
    assert len(obstacles(START, -1)) == assembled_occupancy
    initial = ORDER.index("A")
    first = shifted(START[initial], 0, 1)
    after = replace(START, initial, first)
    assert not blocking(START, initial, 0, 1)
    assert not blocking(after, initial, 0, -1)
    restored = replace(after, initial, shifted(first, 0, -1))
    assert restored == START
    state, route = validate_route(restored)
    print(json.dumps({
        "piece_voxels": {piece: len(VOXELS[piece]) for piece in ORDER},
        "A_plus_x_1": first,
        "A_plus_x_2_blocked": blocking(after, initial, 0, 1),
        "route_after_undo": route,
        "final": state,
    }, ensure_ascii=False, indent=2))
