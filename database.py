import os
import sqlite3
from werkzeug.security import generate_password_hash

DB_NAME = os.environ.get("DB_NAME", "hazards.db")


def get_db_connection():
    """Establishes SQLite connection returning dict-like row objects."""
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    return conn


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

    # Safe migration for existing databases missing reported_by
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

    # Seed default admin and citizen user if missing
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
    print("✅ Database (hazards.db) initialized successfully!")


if __name__ == "__main__":
    init_db()
