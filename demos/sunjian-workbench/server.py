#!/usr/bin/env python3
import copy
import json
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent
PUBLIC = (ROOT / "public").resolve()
DIRECTIONS = {(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)}


def add(a, b):
    return [a[i] + b[i] for i in range(3)]


def cells(piece, voxels):
    return {tuple(add(piece["position"], v)) for v in voxels}


class Store:
    def __init__(self):
        with (ROOT / "reference" / "01.json").open(encoding="utf-8") as f:
            self.puzzle = json.load(f)
        self.voxels = {p["id"]: tuple(tuple(v) for v in p["voxels"]) for p in self.puzzle["pieces"]}
        self.games = {}
        self.lock = threading.RLock()
        self.counter = 0

    def snapshot(self, game):
        return {
            "puzzle_id": self.puzzle["id"],
            "status": game["status"],
            "move_count": game["move_count"],
            "pieces": copy.deepcopy(game["pieces"]),
            "last_event": game["last_event"],
        }

    def find(self, pieces, piece_id):
        return next((p for p in pieces if p["id"] == piece_id), None)

    def push_hit(self, pieces, piece_id, direction):
        moving = self.find(pieces, piece_id)
        proposed = {tuple(add(cell, direction)) for cell in cells(moving, self.voxels[piece_id])}
        hits = []
        for p in pieces:
            if p["id"] == piece_id or p["status"] != "locked":
                continue
            for c in proposed & cells(p, self.voxels[p["id"]]):
                distance = sum((c[i] - moving["position"][i]) * direction[i] for i in range(3))
                hits.append((distance, p["id"], c))
        if not hits:
            return None
        _, blocker_id, contact = min(hits)
        return {
            "blocker_id": blocker_id,
            "contact_world": list(contact),
            "contact_normal": list(direction),
            "contact_point_world": [contact[i] + 0.5 - 0.5 * direction[i] for i in range(3)],
            "available_steps": 0,
            "reason": "collision",
        }

    def take_hit(self, pieces, piece_id, direction):
        moving = self.find(pieces, piece_id)
        own_voxels = self.voxels[piece_id]
        own = cells(moving, own_voxels)
        obstacles = {}
        for p in pieces:
            if p["id"] != piece_id and p["status"] == "locked":
                for c in cells(p, self.voxels[p["id"]]):
                    obstacles.setdefault(c, p["id"])
        axis = next(i for i in range(3) if direction[i])
        sign = direction[axis]
        max_range = (max(1, max(sign * cell[axis] for cell in obstacles)
                         - min(sign * cell[axis] for cell in own) + 1) if obstacles else 1)
        for distance in range(1, max_range + 1):
            hits = set()
            for v in own_voxels:
                c = tuple(add(add(moving["position"], v), [distance * x for x in direction]))
                if c not in own and c in obstacles:
                    hits.add(c)
            if hits:
                contact = min(hits)
                return {
                    "blocker_id": obstacles[contact],
                    "contact_world": list(contact),
                    "contact_normal": list(direction),
                    "contact_point_world": [contact[i] + 0.5 - 0.5 * direction[i] for i in range(3)],
                    "available_steps": distance - 1,
                    "reason": "collision",
                }
        return None

    def validate(self, pieces, data):
        if not isinstance(data, dict):
            return None, None
        pid, d = data.get("piece_id"), data.get("dir")
        if self.find(pieces, pid) is None or not isinstance(d, list) or len(d) != 3:
            return None, None
        if not all(type(x) is int for x in d) or tuple(d) not in DIRECTIONS:
            return None, None
        return pid, tuple(d)


STORE = Store()


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send_json(self, code, value):
        raw = json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def body(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length > 1024 * 1024:
                raise ValueError()
            data = json.loads(self.rfile.read(length) or b"{}")
            return data if isinstance(data, dict) else None
        except (ValueError, UnicodeDecodeError):
            return None

    def do_GET(self):
        path = unquote(urlsplit(self.path).path)
        if path == "/api/puzzles/01":
            return self.send_json(200, copy.deepcopy(STORE.puzzle))
        if path.startswith("/api/games/"):
            gid = path[len("/api/games/"):]
            with STORE.lock:
                game = STORE.games.get(gid)
                if game is None:
                    return self.send_json(404, {"error": "game_not_found"})
                return self.send_json(200, {"state": STORE.snapshot(game)})
        return self.static(path)

    def static(self, path):
        if path == "/":
            path = "/index.html"
        try:
            target = (PUBLIC / path.lstrip("/")).resolve()
            target.relative_to(PUBLIC)
        except (ValueError, OSError):
            return self.send_json(404, {"error": "not_found"})
        if not target.is_file():
            return self.send_json(404, {"error": "not_found"})
        types = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml"}
        raw = target.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", types.get(target.suffix.lower(), "application/octet-stream"))
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_POST(self):
        path = urlsplit(self.path).path
        data = self.body()
        if data is None:
            return self.send_json(400, {"error": "bad_request"})
        with STORE.lock:
            if path == "/api/games":
                STORE.counter += 1
                gid = str(STORE.counter)
                pieces = [{"id": p["id"], "position": copy.deepcopy(p["position"]), "status": "locked"} for p in STORE.puzzle["pieces"]]
                game = {"pieces": pieces, "status": "playing", "move_count": 0, "last_event": None, "history": []}
                STORE.games[gid] = game
                return self.send_json(201, {"game_id": gid, "state": STORE.snapshot(game)})
            prefix = "/api/games/"
            if not path.startswith(prefix):
                return self.send_json(404, {"error": "not_found"})
            parts = path[len(prefix):].split("/")
            if len(parts) not in (1, 2):
                return self.send_json(404, {"error": "not_found"})
            game = STORE.games.get(parts[0])
            if game is None:
                return self.send_json(404, {"error": "game_not_found"})
            action = parts[1] if len(parts) == 2 else None
            if action == "undo":
                if not game["history"]:
                    return self.send_json(409, {"error": "nothing_to_undo"})
                old = game["history"].pop()
                game.update(copy.deepcopy(old))
                return self.send_json(200, {"ok": True, "move_count": game["move_count"], "state": STORE.snapshot(game)})
            if action not in ("preview", "push", "take"):
                return self.send_json(404, {"error": "not_found"})
            pid, direction = STORE.validate(game["pieces"], data)
            if pid is None:
                return self.send_json(400, {"error": "bad_request"})
            piece = STORE.find(game["pieces"], pid)
            if piece["status"] == "taken":
                return self.send_json(409, {"error": "piece_taken"})
            hit = STORE.push_hit(game["pieces"], pid, direction) if action != "take" else STORE.take_hit(game["pieces"], pid, direction)
            if hit:
                result = {"ok": False, "blocked": hit, "position": copy.deepcopy(piece["position"]), "step_count": game["move_count"]}
                if action == "preview":
                    return self.send_json(200, result)
                result["move_count"] = game["move_count"]
                result["state"] = STORE.snapshot(game)
                return self.send_json(409, result)
            if action == "preview":
                return self.send_json(200, {"ok": True, "proposed_position": add(piece["position"], direction)})
            game["history"].append({k: copy.deepcopy(v) for k, v in game.items() if k != "history"})
            if action == "push":
                piece["position"] = add(piece["position"], direction)
                game["last_event"] = "pushed"
            else:
                piece["status"] = "taken"
                game["last_event"] = "taken"
                if all(p["status"] == "taken" for p in game["pieces"]):
                    game["status"] = "complete"
                    game["last_event"] = "complete"
            game["move_count"] += 1
            result = {"ok": True, "piece_id": pid, "move_count": game["move_count"], "state": STORE.snapshot(game)}
            if action == "push":
                result["position"] = copy.deepcopy(piece["position"])
            else:
                result["status"] = game["status"]
            return self.send_json(200, result)


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 8848), Handler).serve_forever()
