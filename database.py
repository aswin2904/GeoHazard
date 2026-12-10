import sqlite3

DB_NAME = "hazards.db"

def get_db_connection():
    """Establishes SQLite connection returning dict-like row objects."""
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    """Creates the reports table for incident telemetry and proof."""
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
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.commit()
    conn.close()
    print("✅ Database (hazards.db) initialized successfully!")

if __name__ == "__main__":
    init_db()
