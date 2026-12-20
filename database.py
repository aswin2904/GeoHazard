import json
import os
import sqlite3
import urllib.error
import urllib.request
from dotenv import load_dotenv
from werkzeug.security import generate_password_hash

load_dotenv()

LOCAL_DB_PATH = os.environ.get("LOCAL_DB_PATH", "hazards.db")
DB_NAME = os.environ.get("TURSO_DATABASE_URL", LOCAL_DB_PATH)


def normalize_role(role):
    """Maps legacy role names ('user', 'admin') to the 3 canonical roles."""
    val = (role or "citizen").strip().lower()
    if val in ("user", "citizen"):
        return "citizen"
    if val in ("resolver", "field", "worker", "technician"):
        return "resolver"
    if val in ("admin", "official", "govt_official", "govt", "authority"):
        return "official"
    return "citizen"


def _use_local_sqlite():
    if os.environ.get("USE_LOCAL_SQLITE", "").lower() in ("1", "true", "yes"):
        return True
    return not (os.environ.get("TURSO_DATABASE_URL") and os.environ.get("TURSO_AUTH_TOKEN"))


class DictRow:
    def __init__(self, columns, values):
        self._columns = list(columns)
        self._data = dict(zip(self._columns, values))

    def __getitem__(self, key):
        if isinstance(key, int):
            return self._data[self._columns[key]]
        return self._data[key]

    def get(self, key, default=None):
        return self._data.get(key, default)

    def keys(self):
        return self._data.keys()

    def values(self):
        return self._data.values()

    def items(self):
        return self._data.items()

    def __iter__(self):
        return iter(self._columns)


class QueryResult:
    def __init__(self, columns, rows, rowcount=0, lastrowid=None):
        self._columns = columns
        self._rows = [DictRow(columns, r) for r in rows]
        self.description = [(c,) for c in columns] if columns else None
        self.rowcount = rowcount
        self.lastrowid = lastrowid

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
        affected = exec_res.get("affected_row_count", len(decoded_rows))
        last_id = exec_res.get("last_insert_rowid")
        return QueryResult(cols, decoded_rows, rowcount=affected, lastrowid=last_id)

    def commit(self):
        pass

    def close(self):
        pass


class LocalSQLiteConnection:
    def __init__(self, path):
        self._conn = sqlite3.connect(path)
        self._conn.row_factory = sqlite3.Row

    def execute(self, sql, params=()):
        cur = self._conn.execute(sql, params)
        if cur.description is not None:
            cols = [desc[0] for desc in cur.description]
            rows = [tuple(r) for r in cur.fetchall()]
            return QueryResult(cols, rows, rowcount=len(rows), lastrowid=cur.lastrowid)
        return QueryResult([], [], rowcount=cur.rowcount, lastrowid=cur.lastrowid)

    def commit(self):
        self._conn.commit()

    def close(self):
        self._conn.close()


def get_db_connection():
    """Establishes Turso HTTP connection (or local SQLite fallback) returning dict-like row objects."""
    if _use_local_sqlite():
        return LocalSQLiteConnection(LOCAL_DB_PATH)
    url = os.environ["TURSO_DATABASE_URL"]
    token = os.environ["TURSO_AUTH_TOKEN"]
    return TursoHttpConnection(url, token)


def _migrate_users_table_if_needed(conn):
    """Safely expands legacy ('user','admin') CHECK constraint to ('citizen','resolver','official')."""
    row = conn.execute(
        "SELECT sql FROM sqlite_master WHERE type='table' AND name='users'"
    ).fetchone()
    if not row or not row.get("sql"):
        return
    ddl = row["sql"]
    if "resolver" in ddl and "official" in ddl:
        return

    conn.execute('''
        CREATE TABLE IF NOT EXISTS users_v2 (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            full_name TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL CHECK(role IN ('citizen', 'resolver', 'official', 'user', 'admin')) DEFAULT 'citizen',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.execute('''
        INSERT OR IGNORE INTO users_v2 (id, username, full_name, password_hash, role, created_at)
        SELECT id, username, full_name, password_hash,
            CASE
                WHEN LOWER(role) = 'admin' THEN 'official'
                WHEN LOWER(role) = 'user' THEN 'citizen'
                ELSE LOWER(role)
            END,
            created_at
        FROM users
    ''')
    conn.execute("DROP TABLE users")
    conn.execute("ALTER TABLE users_v2 RENAME TO users")


def init_db():
    """Creates tables, runs safe migrations, and seeds default citizen/resolver/official accounts."""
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
            trust_score INTEGER DEFAULT 75,
            ai_verdict TEXT DEFAULT 'Pending Check',
            ai_flags TEXT DEFAULT '[]',
            ai_summary TEXT DEFAULT '',
            severity TEXT DEFAULT 'Medium',
            capture_source TEXT DEFAULT 'live_camera',
            gps_accuracy REAL,
            image_hash TEXT,
            assigned_to TEXT,
            resolution_note TEXT,
            updated_at TIMESTAMP,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    existing_cols = {row['name'] for row in conn.execute('PRAGMA table_info(reports)').fetchall()}
    report_migrations = [
        ("reported_by", "TEXT DEFAULT 'anonymous'"),
        ("trust_score", "INTEGER DEFAULT 75"),
        ("ai_verdict", "TEXT DEFAULT 'Pending Check'"),
        ("ai_flags", "TEXT DEFAULT '[]'"),
        ("ai_summary", "TEXT DEFAULT ''"),
        ("severity", "TEXT DEFAULT 'Medium'"),
        ("capture_source", "TEXT DEFAULT 'live_camera'"),
        ("gps_accuracy", "REAL"),
        ("image_hash", "TEXT"),
        ("assigned_to", "TEXT"),
        ("resolution_note", "TEXT"),
        ("updated_at", "TIMESTAMP"),
    ]
    for col_name, col_def in report_migrations:
        if col_name not in existing_cols:
            conn.execute(f"ALTER TABLE reports ADD COLUMN {col_name} {col_def}")

    conn.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            full_name TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL CHECK(role IN ('citizen', 'resolver', 'official', 'user', 'admin')) DEFAULT 'citizen',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    _migrate_users_table_if_needed(conn)

    # Seed the 3 default role accounts if absent
    default_accounts = [
        ("admin", "District Govt Official", "admin123", "official"),
        ("resolver", "Field Response Team", "resolver123", "resolver"),
        ("user", "Citizen Reporter", "user123", "citizen"),
    ]
    for username, full_name, password, role in default_accounts:
        exists = conn.execute("SELECT id FROM users WHERE username = ?", (username,)).fetchone()
        if not exists:
            conn.execute(
                "INSERT INTO users (username, full_name, password_hash, role) VALUES (?, ?, ?, ?)",
                (username, full_name, generate_password_hash(password), role),
            )

    conn.commit()
    conn.close()
    backend = "local SQLite" if _use_local_sqlite() else "Turso"
    print(f"Database initialized on {backend} successfully!")


if __name__ == "__main__":
    init_db()
