import json
import os
import urllib.error
import urllib.request
from dotenv import load_dotenv
from werkzeug.security import generate_password_hash

load_dotenv()

DB_NAME = os.environ.get("TURSO_DATABASE_URL", "hazards.db")


class DictRow:
    def __init__(self, columns, values):
        self._data = dict(zip(columns, values))

    def __getitem__(self, key):
        return self._data[key]

    def get(self, key, default=None):
        return self._data.get(key, default)

    def keys(self):
        return self._data.keys()


class QueryResult:
    def __init__(self, columns, rows):
        self._columns = columns
        self._rows = [DictRow(columns, r) for r in rows]

    def fetchone(self):
        return self._rows[0] if self._rows else None

    def fetchall(self):
        return self._rows


def _encode_arg(val):
    if val is None:
        return {"type": "null"}
    if isinstance(val, bool):
        return {"type": "integer", "value": str(int(val))}
    if isinstance(val, int):
        return {"type": "integer", "value": str(val)}
    if isinstance(val, float):
        return {"type": "float", "value": val}
    if isinstance(val, (bytes, bytearray)):
        import base64
        return {"type": "blob", "base64": base64.b64encode(val).decode("ascii")}
    return {"type": "text", "value": str(val)}


def _decode_val(cell):
    if not isinstance(cell, dict):
        return cell
    ctype = cell.get("type")
    if ctype == "null":
        return None
    if ctype == "integer":
        return int(cell["value"])
    if ctype == "float":
        return float(cell["value"])
    return cell.get("value")


class TursoHttpConnection:
    def __init__(self, url, token):
        base = url.strip()
        if base.startswith("libsql://"):
            base = "https://" + base[len("libsql://"):]
        elif base.startswith("wss://"):
            base = "https://" + base[len("wss://"):]
        elif base.startswith("ws://"):
            base = "http://" + base[len("ws://"):]
        self._endpoint = base.rstrip("/") + "/v2/pipeline"
        self._token = token.strip()

    def execute(self, sql, params=()):
        stmt = {"sql": sql}
        if params:
            stmt["args"] = [_encode_arg(p) for p in params]

        payload = json.dumps({
            "requests": [
                {"type": "execute", "stmt": stmt},
                {"type": "close"},
            ]
        }).encode("utf-8")

        req = urllib.request.Request(
            self._endpoint,
            data=payload,
            headers={
                "Authorization": f"Bearer {self._token}",
                "Content-Type": "application/json",
            },
            method="POST",
        )

        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                data = json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            body = exc.read().decode("utf-8", errors="replace")
            raise RuntimeError(f"Turso HTTP {exc.code}: {body}") from exc

        results = data.get("results", [])
        first = results[0] if results else {}
        if first.get("type") == "error":
            err_msg = first.get("error", {}).get("message", "Unknown Turso SQL error")
            raise RuntimeError(f"Turso SQL error: {err_msg}")

        exec_res = first.get("response", {}).get("result", {})
        cols = [c.get("name") for c in exec_res.get("cols", [])]
        raw_rows = exec_res.get("rows", [])
        decoded_rows = [[_decode_val(cell) for cell in row] for row in raw_rows]
        return QueryResult(cols, decoded_rows)

    def commit(self):
        pass

    def close(self):
        pass


def get_db_connection():
    """Establishes Turso HTTP connection returning dict-like row objects."""
    url = os.environ["TURSO_DATABASE_URL"]
    token = os.environ["TURSO_AUTH_TOKEN"]
    return TursoHttpConnection(url, token)


def init_db():
    """Creates tables, runs safe migrations, and seeds default user/admin accounts."""
    conn = get_db_connection()

    conn.execute('''
        CREATE TABLE IF NOT EXISTS reports (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            category TEXT NOT NULL,
            description TEXT,
            latitude REAL NOT NULL,
            longitude REAL NOT NULL,
            address TEXT,
            image_path TEXT NOT NULL,
            status TEXT DEFAULT 'Pending',
            upvotes INTEGER DEFAULT 1,
            reported_by TEXT DEFAULT 'anonymous',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    cols = [row['name'] for row in conn.execute('PRAGMA table_info(reports)').fetchall()]
    if 'reported_by' not in cols:
        conn.execute("ALTER TABLE reports ADD COLUMN reported_by TEXT DEFAULT 'anonymous'")

    conn.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            full_name TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL CHECK(role IN ('user', 'admin')) DEFAULT 'user',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    admin_exists = conn.execute(
        "SELECT id FROM users WHERE username = ?", ("admin",)
    ).fetchone()
    if not admin_exists:
        conn.execute(
            "INSERT INTO users (username, full_name, password_hash, role) VALUES (?, ?, ?, ?)",
            ("admin", "System Administrator", generate_password_hash("admin123"), "admin"),
        )

    user_exists = conn.execute(
        "SELECT id FROM users WHERE username = ?", ("user",)
    ).fetchone()
    if not user_exists:
        conn.execute(
            "INSERT INTO users (username, full_name, password_hash, role) VALUES (?, ?, ?, ?)",
            ("user", "Citizen Reporter", generate_password_hash("user123"), "user"),
        )

    conn.commit()
    conn.close()
    print("Database initialized on Turso successfully!")


if __name__ == "__main__":
    init_db()
