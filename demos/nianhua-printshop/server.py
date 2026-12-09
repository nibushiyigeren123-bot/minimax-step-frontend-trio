#!/usr/bin/env python3
"""M4 印样服务：仅 Python 标准库，默认端口 8847。"""
import argparse
import json
import mimetypes
import re
import sqlite3
import threading
import uuid
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent
PUBLIC = ROOT / "public"
DATA = ROOT / "data"
DB_PATH = DATA / "prints.sqlite3"
DEFAULT_ARTWORK_VERSION = "m4-v1"
PLATE_IDS = {"墨线", "朱红", "槐黄"}
CORNERS = {"top_left", "top_right", "bottom_left", "bottom_right"}
PAPER_WIDTH_MM = 300
PAPER_HEIGHT_MM = 400
GRID_MM = 10
MAX_BODY = 1024 * 1024
WRITE_LOCK = threading.Lock()


def utc_now():
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


class ApiError(Exception):
    def __init__(self, status, code, message):
        super().__init__(message)
        self.status = status
        self.code = code
        self.message = message


def bad(message):
    raise ApiError(400, "BAD_REQUEST", message)


def connect():
    conn = sqlite3.connect(DB_PATH, timeout=30)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db():
    DATA.mkdir(parents=True, exist_ok=True)
    with connect() as conn:
        conn.executescript("""
        CREATE TABLE IF NOT EXISTS prints (
            id TEXT PRIMARY KEY,
            revision INTEGER NOT NULL,
            artwork_version TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS versions (
            print_id TEXT NOT NULL REFERENCES prints(id) ON DELETE CASCADE,
            version INTEGER NOT NULL,
            revision INTEGER NOT NULL,
            plates_json TEXT NOT NULL,
            PRIMARY KEY (print_id, version),
            UNIQUE (print_id, revision)
        );
        CREATE TABLE IF NOT EXISTS events (
            print_id TEXT NOT NULL REFERENCES prints(id) ON DELETE CASCADE,
            version INTEGER NOT NULL,
            revision INTEGER NOT NULL,
            type TEXT NOT NULL,
            undo_version INTEGER NOT NULL,
            PRIMARY KEY (print_id, revision)
        );
        """)

    # 公共只读比对件；重复启动不重置用户对演示件的查询状态。
    with connect() as conn:
        if conn.execute("SELECT 1 FROM prints WHERE id='HN-DEMO-01'").fetchone():
            return
        now = utc_now()
        conn.execute(
            "INSERT INTO prints(id,revision,artwork_version,created_at) VALUES(?,?,?,?)",
            ("HN-DEMO-01", 2, DEFAULT_ARTWORK_VERSION, now),
        )
        for version in (1, 2):
            if version == 1:
                plates = [make_plate("墨线", 0)]
            else:
                plates = [make_plate("朱红", 10)]
            conn.execute(
                "INSERT INTO versions(print_id,version,revision,plates_json) VALUES(?,?,?,?)",
                ("HN-DEMO-01", version, version,
                 json.dumps(plates, ensure_ascii=False, separators=(",", ":"))),
            )


def make_plate(plate_id, dx_mm):
    return {
        "plate_id": plate_id,
        "dx_mm": dx_mm,
        "dy_mm": 0,
        "rotation_deg": 0,
        "force": 0.8,
        "passes": 1,
        "texture_seed": 42,
        "peel": {"corner": "top_left", "angle_deg": 35},
    }


def require_object(value, name):
    if not isinstance(value, dict):
        bad(f"{name} 必须是 JSON 对象")
    return value


def number(value, name, minimum=None, maximum=None, integer=False):
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        bad(f"{name} 必须是数字")
    if integer and not isinstance(value, int):
        bad(f"{name} 必须是整数")
    result = float(value)
    if not (-float("inf") < result < float("inf")):
        bad(f"{name} 必须是有限数字")
    if minimum is not None and result < minimum:
        bad(f"{name} 不得小于 {minimum}")
    if maximum is not None and result > maximum:
        bad(f"{name} 不得大于 {maximum}")
    return int(result) if integer else result


def parse_artwork_version(body):
    value = body.get("artwork_version", DEFAULT_ARTWORK_VERSION)
    if not isinstance(value, str) or not value.strip() or len(value) > 128:
        bad("artwork_version 必须是非空字符串，长度不超过 128")
    return value


def parse_plates(body):
    if "plates" not in body:
        bad("缺少 plates")
    plates = body["plates"]
    if not isinstance(plates, list) or not plates:
        bad("plates 必须是非空数组")
    if len(plates) > 3:
        bad("plates 最多包含三块色版")
    result = []
    seen = set()
    for index, raw in enumerate(plates):
        p = require_object(raw, f"plates[{index}]")
        required = (
            "plate_id", "dx_mm", "dy_mm", "rotation_deg", "force",
            "passes", "texture_seed", "peel",
        )
        missing = [key for key in required if key not in p]
        if missing:
            bad("色版缺少字段：" + ", ".join(missing))
        plate_id = p["plate_id"]
        if plate_id not in PLATE_IDS:
            bad("plate_id 必须是墨线、朱红或槐黄")
        if plate_id in seen:
            bad("同一版中 plate_id 不可重复")
        seen.add(plate_id)
        peel = require_object(p["peel"], "peel")
        if "corner" not in peel or "angle_deg" not in peel:
            bad("peel 必须包含 corner 和 angle_deg")
        if peel["corner"] not in CORNERS:
            bad("peel.corner 取值不合法")
        result.append({
            "plate_id": plate_id,
            # 允许在纸面范围内偏移；坐标原点左上，x 向右、y 向下。
            "dx_mm": number(p["dx_mm"], "dx_mm", -PAPER_WIDTH_MM, PAPER_WIDTH_MM),
            "dy_mm": number(p["dy_mm"], "dy_mm", -PAPER_HEIGHT_MM, PAPER_HEIGHT_MM),
            "rotation_deg": number(p["rotation_deg"], "rotation_deg", -360, 360),
            "force": number(p["force"], "force", 0, 1),
            "passes": number(p["passes"], "passes", 1, 20, integer=True),
            "texture_seed": number(
                p["texture_seed"], "texture_seed", 0, 2**31 - 1, integer=True
            ),
            "peel": {
                "corner": peel["corner"],
                "angle_deg": number(peel["angle_deg"], "peel.angle_deg", 0, 180),
            },
        })
    # 相同语义的对象键顺序不影响幂等比较。
    return sorted(result, key=lambda item: item["plate_id"])


def canonical(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def get_print(conn, print_id):
    row = conn.execute("SELECT * FROM prints WHERE id=?", (print_id,)).fetchone()
    if row is None:
        raise ApiError(404, "NOT_FOUND", "印样不存在")
    return row


def public_print(conn, row):
    versions = []
    for item in conn.execute(
        "SELECT version,revision,plates_json FROM versions "
        "WHERE print_id=? ORDER BY version", (row["id"],)
    ):
        versions.append({
            "version": item["version"],
            "revision": item["revision"],
            "plates": json.loads(item["plates_json"]),
        })
    events = []
    for item in conn.execute(
        "SELECT version,revision,type,undo_version FROM events "
        "WHERE print_id=? ORDER BY revision", (row["id"],)
    ):
        events.append({
            "version": item["version"],
            "type": item["type"],
            "undo_version": item["undo_version"],
            "revision": item["revision"],
        })
    return {
        "id": row["id"],
        "revision": row["revision"],
        "artwork_version": row["artwork_version"],
        "created_at": row["created_at"],
        "versions": versions,
        "events": events,
    }


def next_print_id(conn):
    row = conn.execute(
        "SELECT COALESCE(MAX(CAST(substr(id, 4) AS INTEGER)), 0) AS n "
        "FROM prints WHERE id GLOB 'HN-[0-9]*'"
    ).fetchone()
    return f"HN-{row['n'] + 1:06d}"


def api_create(conn, body):
    artwork_version = parse_artwork_version(body)
    # 新建只接受印样元数据；色版操作必须走落版接口。
    allowed = {"artwork_version"}
    unknown = set(body) - allowed
    if unknown:
        bad("新建请求包含不支持的字段：" + ", ".join(sorted(unknown)))
    print_id = next_print_id(conn)
    created_at = utc_now()
    conn.execute(
        "INSERT INTO prints(id,revision,artwork_version,created_at) VALUES(?,?,?,?)",
        (print_id, 0, artwork_version, created_at),
    )
    return {"ok": True, "print": {
        "id": print_id,
        "revision": 0,
        "artwork_version": artwork_version,
        "created_at": created_at,
        "versions": [],
        "events": [],
    }}


def api_add_version(conn, print_id, body):
    row = get_print(conn, print_id)
    if "version" not in body:
        bad("缺少 version")
    version = number(body["version"], "version", 1, integer=True)
    plates = parse_plates(body)
    encoded = canonical(plates)

    existing = conn.execute(
        "SELECT revision,plates_json FROM versions WHERE print_id=? AND version=?",
        (print_id, version),
    ).fetchone()
    if existing is not None:
        if existing["plates_json"] != encoded:
            raise ApiError(409, "VERSION_CONFLICT",
                           "version 已存在且内容不同")
        return {"ok": True, "print": {
            "id": print_id,
            "revision": row["revision"],
            "artwork_version": row["artwork_version"],
            "version": version,
            "replayed": True,
        }}

    max_row = conn.execute(
        "SELECT COALESCE(MAX(version),0) AS n FROM versions WHERE print_id=?",
        (print_id,),
    ).fetchone()
    # 撤销事件里的 version 是“下一版号”，不是实印，不参与最大值。
    expected_version = max_row["n"] + 1
    if version != expected_version:
        raise ApiError(409, "VERSION_CONFLICT",
                       f"version 必须为 {expected_version}")

    new_revision = row["revision"] + 1
    conn.execute(
        "INSERT INTO versions(print_id,version,revision,plates_json) VALUES(?,?,?,?)",
        (print_id, version, new_revision, encoded),
    )
    conn.execute("UPDATE prints SET revision=? WHERE id=?", (new_revision, print_id))
    return {"ok": True, "print": {
        "id": print_id,
        "revision": new_revision,
        "artwork_version": row["artwork_version"],
        "version": version,
        "replayed": False,
    }}


def api_undo(conn, print_id, body):
    row = get_print(conn, print_id)
    if "expected_revision" not in body:
        bad("缺少 expected_revision")
    expected = number(body["expected_revision"], "expected_revision", 0, integer=True)
    if expected != row["revision"]:
        raise ApiError(409, "REVISION_CONFLICT",
                       "expected_revision 与当前修订号不符")

    visible_row = conn.execute(
        "SELECT v.version FROM versions v "
        "WHERE v.print_id=? AND NOT EXISTS ("
        " SELECT 1 FROM events e WHERE e.print_id=v.print_id "
        " AND e.undo_version=v.version) "
        "ORDER BY v.version DESC LIMIT 1",
        (print_id,),
    ).fetchone()
    if visible_row is None:
        raise ApiError(409, "NOTHING_TO_UNDO", "没有仍生效的实印版本可撤销")

    undo_version = visible_row["version"]
    max_row = conn.execute(
        "SELECT COALESCE(MAX(version),0) AS n FROM versions WHERE print_id=?",
        (print_id,),
    ).fetchone()
    new_revision = row["revision"] + 1
    next_version = max_row["n"] + 1
    conn.execute(
        "INSERT INTO events(print_id,version,revision,type,undo_version) "
        "VALUES(?,?,?,?,?)",
        (print_id, next_version, new_revision, "undo", undo_version),
    )
    conn.execute("UPDATE prints SET revision=? WHERE id=?", (new_revision, print_id))
    return {"ok": True, "print": {
        "id": print_id,
        "revision": new_revision,
        "artwork_version": row["artwork_version"],
        "undo": {
            "version": next_version,
            "undo_version": undo_version,
        },
    }}


class Handler(BaseHTTPRequestHandler):
    server_version = "M4PrintServer/1.0"
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):
        # 保持标准输出简洁；主持人可按需移除此覆盖。
        return

    def send_json(self, status, payload):
        data = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def send_error_json(self, status, code, message):
        self.send_json(status, {"ok": False, "error": {"code": code, "message": message}})

    def read_json(self):
        if self.headers.get("Transfer-Encoding"):
            bad("不支持 Transfer-Encoding")
        raw_length = self.headers.get("Content-Length")
        if raw_length is None:
            bad("缺少 Content-Length")
        try:
            length = int(raw_length)
        except ValueError:
            bad("Content-Length 不合法")
        if length < 0 or length > MAX_BODY:
            bad("请求体大小不合法")
        raw = self.rfile.read(length)
        if len(raw) != length:
            bad("请求体不完整")
        try:
            value = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            bad("请求体必须是合法 JSON")
        return require_object(value, "请求体")

    def do_GET(self):
        path = unquote(urlsplit(self.path).path)
        if path.startswith("/api/"):
            match = re.fullmatch(r"/api/prints/([A-Za-z0-9_-]+)", path)
            if not match:
                self.send_error_json(404, "NOT_FOUND", "接口不存在")
                return
            try:
                with WRITE_LOCK, connect() as conn:
                    row = get_print(conn, match.group(1))
                    payload = public_print(conn, row)
                self.send_json(200, {"ok": True, "print": payload})
            except ApiError as exc:
                self.send_error_json(exc.status, exc.code, exc.message)
            except Exception:
                self.send_error_json(500, "INTERNAL_ERROR", "服务内部错误")
            return
        self.serve_static(path)

    def do_POST(self):
        path = unquote(urlsplit(self.path).path)
        try:
            body = self.read_json()
            with WRITE_LOCK, connect() as conn:
                if path == "/api/prints":
                    payload = api_create(conn, body)
                else:
                    match = re.fullmatch(
                        r"/api/prints/([A-Za-z0-9_-]+)/(versions|undo)", path
                    )
                    if not match:
                        raise ApiError(404, "NOT_FOUND", "接口不存在")
                    print_id, action = match.groups()
                    if print_id == "HN-DEMO-01":
                        raise ApiError(403, "FORBIDDEN", "HN-DEMO-01 为只读示例，禁止写入")
                    if action == "versions":
                        payload = api_add_version(conn, print_id, body)
                    else:
                        payload = api_undo(conn, print_id, body)
            self.send_json(200, payload)
        except ApiError as exc:
            self.send_error_json(exc.status, exc.code, exc.message)
        except Exception:
            self.send_error_json(500, "INTERNAL_ERROR", "服务内部错误")

    def do_PUT(self):
        self.send_error_json(405, "METHOD_NOT_ALLOWED", "仅支持 GET 和 POST")

    do_DELETE = do_PUT
    do_PATCH = do_PUT

    def serve_static(self, path):
        if path == "/":
            relative = "index.html"
        else:
            relative = path.lstrip("/")
        try:
            target = (PUBLIC / relative).resolve()
            target.relative_to(PUBLIC.resolve())
        except (ValueError, OSError):
            self.send_error_json(403, "FORBIDDEN", "禁止访问该路径")
            return
        if not target.is_file():
            self.send_error_json(404, "NOT_FOUND", "文件不存在")
            return
        try:
            data = target.read_bytes()
        except OSError:
            self.send_error_json(500, "INTERNAL_ERROR", "文件读取失败")
            return
        content_type = mimetypes.guess_type(str(target))[0] or "application/octet-stream"
        if content_type.startswith("text/") or content_type in (
            "application/javascript", "application/json"
        ):
            content_type += "; charset=utf-8"
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(data)


def main():
    parser = argparse.ArgumentParser(description="M4 印样服务")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8847)
    args = parser.parse_args()
    init_db()
    server = ThreadingHTTPServer((args.host, args.port), Handler)
    print(f"M4 server: http://{args.host}:{args.port}/ (public={PUBLIC}, db={DB_PATH})")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
