#!/usr/bin/env python3
"""Beacon facility server (Python 3 standard library only)."""
import json
import os
import secrets
import sqlite3
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse, parse_qs, unquote

from engine import run_frames

ROOT = Path(__file__).resolve().parent
PUBLIC = (ROOT / "public").resolve()
DATA = ROOT / "data"
DB = DATA / "runs.sqlite3"
DB_LOCK = threading.Lock()


def init_db():
    DATA.mkdir(exist_ok=True)
    with DB_LOCK:
        with sqlite3.connect(DB) as conn:
            conn.execute("CREATE TABLE IF NOT EXISTS runs (id TEXT PRIMARY KEY, dirs TEXT NOT NULL)")


def load_terrain():
    with (ROOT / "private" / "facility.txt").open(encoding="utf-8") as f:
        rows = [line.rstrip("\r\n") for line in f]
    if not rows or not rows[0] or len({len(r) for r in rows}) != 1:
        raise ValueError("facility map must be nonempty and rectangular")
    return rows


TERRAIN = load_terrain()


def render(dirs):
    result = run_frames(TERRAIN, dirs)
    return result if isinstance(result, list) else list(result)


class Handler(BaseHTTPRequestHandler):
    server_version = "Beacon/1.0"

    def log_message(self, fmt, *args):
        pass

    def send_bytes(self, status, body, content_type):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    def send_json(self, status, obj):
        body = json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        self.send_bytes(status, body, "application/json; charset=utf-8")

    def error(self, status, message):
        self.send_json(status, {"error": message})

    def read_json(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            raise ValueError("invalid Content-Length")
        if length < 0 or length > 16384:
            raise ValueError("invalid request size")
        try:
            obj = json.loads(self.rfile.read(length).decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            raise ValueError("invalid JSON")
        if not isinstance(obj, dict):
            raise ValueError("JSON object required")
        return obj

    def do_POST(self):
        path = urlparse(self.path).path
        try:
            if path == "/api/beacon/create":
                obj = self.read_json()
                if obj:
                    raise ValueError("create takes an empty object")
                run_id = self.create_run()
                frame = render([])[0]
                self.send_json(200, {"id": run_id, "frame": frame})
            elif path == "/api/beacon/move":
                obj = self.read_json()
                self.move(obj.get("id"), obj.get("dir"))
            else:
                self.error(404, "not found")
        except ValueError as exc:
            self.error(400, str(exc))
        except Exception:
            self.error(500, "internal server error")

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/beacon/replay":
            run_id = parse_qs(parsed.query).get("id", [""])[0]
            if not run_id:
                self.error(400, "id required")
                return
            with DB_LOCK:
                with sqlite3.connect(DB) as conn:
                    row = conn.execute("SELECT dirs FROM runs WHERE id=?", (run_id,)).fetchone()
            if row is None:
                self.error(404, "unknown run")
                return
            self.send_json(200, {"id": run_id, "frames": render(json.loads(row[0]))})
            return
        if parsed.path.startswith("/api/"):
            self.error(404, "not found")
            return
        self.static(parsed.path)

    def static(self, request_path):
        rel = unquote(request_path).lstrip("/")
        if not rel:
            rel = "index.html"
        try:
            target = (PUBLIC / rel).resolve()
        except (OSError, ValueError):
            self.error(404, "not found")
            return
        if target != PUBLIC and PUBLIC not in target.parents:
            self.error(404, "not found")
            return
        if target.is_dir():
            target = target / "index.html"
        try:
            target.relative_to(PUBLIC)
            if not target.is_file():
                raise OSError()
            body = target.read_bytes()
        except (OSError, ValueError):
            self.error(404, "not found")
            return
        types = {".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
                 ".js": "application/javascript; charset=utf-8", ".json": "application/json; charset=utf-8",
                 ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon"}
        self.send_bytes(200, body, types.get(target.suffix.lower(), "application/octet-stream"))

    def create_run(self):
        while True:
            run_id = secrets.token_hex(3)
            try:
                with DB_LOCK:
                    with sqlite3.connect(DB) as conn:
                        conn.execute("INSERT INTO runs(id,dirs) VALUES(?, '[]')", (run_id,))
                return run_id
            except sqlite3.IntegrityError:
                continue

    def move(self, run_id, direction):
        if not isinstance(run_id, str) or not run_id or len(run_id) > 64:
            raise ValueError("invalid id")
        if direction not in ("U", "R", "D", "L"):
            raise ValueError("dir must be U, R, D, or L")
        with DB_LOCK:
            with sqlite3.connect(DB) as conn:
                conn.execute("BEGIN IMMEDIATE")
                row = conn.execute("SELECT dirs FROM runs WHERE id=?", (run_id,)).fetchone()
                if row is None:
                    self.error(404, "unknown run")
                    return
                dirs = json.loads(row[0])
                frames = render(dirs)
                if frames and frames[-1].get("phase") in ("won", "lost"):
                    self.error(409, "run has ended")
                    return
                dirs.append(direction)
                frames = render(dirs)
                conn.execute("UPDATE runs SET dirs=? WHERE id=?", (json.dumps(dirs), run_id))
        self.send_json(200, {"id": run_id, "frame": frames[-1]})


def main():
    init_db()
    server = ThreadingHTTPServer(("127.0.0.1", 8849), Handler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
