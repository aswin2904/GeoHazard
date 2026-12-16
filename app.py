from functools import wraps
import base64
import os
import re
import time

from flask import (
    Flask,
    jsonify,
    redirect,
    render_template,
    request,
    send_file,
    send_from_directory,
    session,
    url_for,
)
from flask_cors import CORS
from werkzeug.security import check_password_hash, generate_password_hash

from database import DB_NAME, get_db_connection, init_db

app = Flask(__name__)
# Set SECRET_KEY in the deployment environment.  The fallback keeps local
# development convenient, but must never be used by a public instance.
app.secret_key = os.environ.get("SECRET_KEY", "geohazard_local_development_only")
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024 * 1024
CORS(app)

UPLOAD_FOLDER = os.environ.get("UPLOAD_FOLDER", os.path.join('static', 'uploads'))
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

init_db()


# --- AUTH DECORATORS ---
def login_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if not session.get('user_id'):
            if request.path.startswith('/api/'):
                return jsonify({"success": False, "error": "Authentication required"}), 401
            return redirect(url_for('user_login'))
        return f(*args, **kwargs)
    return decorated


def admin_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if not session.get('user_id') or session.get('role') != 'admin' or not session.get('admin_verified'):
            if request.path.startswith('/api/'):
                return jsonify({"success": False, "error": "Administrator access required"}), 403
            return redirect(url_for('admin_login'))
        return f(*args, **kwargs)
    return decorated


def _get_valid_table_names(conn):
    rows = conn.execute(
        "SELECT name FROM sqlite_master WHERE type IN ('table', 'view') AND name NOT LIKE 'sqlite_%' ORDER BY name"
    ).fetchall()
    return [r['name'] for r in rows]


# --- WEB PAGE ROUTES ---
@app.route('/')
@login_required
def index():
    return render_template(
        'index.html',
        username=session.get('username'),
        full_name=session.get('full_name'),
        role=session.get('role'),
    )


@app.route('/login')
def login_redirect():
    return redirect(url_for('user_login'))


@app.route('/user/login', methods=['GET', 'POST'])
def user_login():
    if session.get('user_id') and session.get('role') in ('user', 'admin'):
        return redirect(url_for('index'))

    error = None
    success = request.args.get('registered')
    if request.method == 'POST':
        username = (request.form.get('username') or '').strip()
        password = request.form.get('password') or ''

        conn = get_db_connection()
        user = conn.execute(
            "SELECT * FROM users WHERE username = ?", (username,)
        ).fetchone()
        conn.close()

        if user and check_password_hash(user['password_hash'], password):
            session['user_id'] = user['id']
            session['username'] = user['username']
            session['full_name'] = user['full_name']
            session['role'] = user['role']
            session['is_admin'] = (user['role'] == 'admin')
            session['admin_verified'] = False
            return redirect(url_for('index'))
        else:
            error = "Invalid citizen username or password."

    return render_template('user_login.html', error=error, success=success)


@app.route('/user/register', methods=['POST'])
def user_register():
    username = (request.form.get('username') or '').strip()
    full_name = (request.form.get('full_name') or '').strip() or username
    password = request.form.get('password') or ''

    if not re.match(r'^[A-Za-z0-9_.-]{3,32}$', username):
        return render_template(
            'user_login.html',
            error="Username must be 3-32 characters (letters, numbers, _, ., -).",
            show_register=True,
        )
    if len(password) < 4:
        return render_template(
            'user_login.html',
            error="Password must be at least 4 characters.",
            show_register=True,
        )

    conn = get_db_connection()
    existing = conn.execute("SELECT id FROM users WHERE username = ?", (username,)).fetchone()
    if existing:
        conn.close()
        return render_template(
            'user_login.html',
            error="Username is already taken.",
            show_register=True,
        )

    conn.execute(
        "INSERT INTO users (username, full_name, password_hash, role) VALUES (?, ?, ?, 'user')",
        (username, full_name, generate_password_hash(password)),
    )
    conn.commit()
    conn.close()
    return redirect(url_for('user_login', registered='1'))


@app.route('/admin/login', methods=['GET', 'POST'])
def admin_login():
    if request.args.get('switch') == '1':
        session.pop('admin_verified', None)

    if session.get('user_id') and session.get('role') == 'admin' and session.get('admin_verified'):
        return redirect(url_for('admin'))

    error = None
    if request.method == 'POST':
        username = (request.form.get('username') or '').strip()
        password = request.form.get('password') or ''

        conn = get_db_connection()
        user = conn.execute(
            "SELECT * FROM users WHERE username = ? AND role = 'admin'", (username,)
        ).fetchone()
        conn.close()

        if user and check_password_hash(user['password_hash'], password):
            session['user_id'] = user['id']
            session['username'] = user['username']
            session['full_name'] = user['full_name']
            session['role'] = 'admin'
            session['is_admin'] = True
            session['admin_verified'] = True
            return redirect(url_for('admin'))
        else:
            error = "Invalid administrator credentials or insufficient privileges."

    return render_template('admin_login.html', error=error)


@app.route('/logout')
@app.route('/user/logout')
def logout():
    was_admin = session.get('role') == 'admin'
    session.clear()
    if request.path == '/user/logout' or not was_admin:
        return redirect(url_for('user_login'))
    return redirect(url_for('admin_login'))


@app.route('/admin/logout')
def admin_logout():
    session.clear()
    return redirect(url_for('admin_login'))


@app.route('/admin')
@admin_required
def admin():
    return render_template(
        'admin.html',
        username=session.get('username'),
        full_name=session.get('full_name'),
    )


# --- REST APIS (REPORTS) ---
@app.route('/uploads/<path:filename>')
def uploaded_file(filename):
    return send_from_directory(UPLOAD_FOLDER, filename)


@app.route('/api/reports', methods=['GET'])
@login_required
def get_reports():
    conn = get_db_connection()
    rows = conn.execute('''
        SELECT r.*, u.full_name AS reporter_full_name
        FROM reports r
        LEFT JOIN users u ON r.reported_by = u.username
        ORDER BY r.created_at DESC
    ''').fetchall()
    conn.close()
    return jsonify([dict(row) for row in rows])


@app.route('/api/reports', methods=['POST'])
@login_required
def create_report():
    data = request.get_json()
    try:
        image_data = data['image_base64'].split(',')[1]
        filename = f"hazard_{int(time.time())}.jpg"
        filepath = os.path.join(UPLOAD_FOLDER, filename)

        with open(filepath, "wb") as fh:
            fh.write(base64.b64decode(image_data))

        db_image_path = f"/uploads/{filename}"
        reported_by = session.get('username', 'anonymous')

        conn = get_db_connection()
        conn.execute('''
            INSERT INTO reports (category, description, latitude, longitude, address, image_path, reported_by)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', (
            data.get('category', 'General Hazard'),
            data.get('description', ''),
            data['latitude'],
            data['longitude'],
            data.get('address', 'Unknown location'),
            db_image_path,
            reported_by,
        ))
        conn.commit()
        conn.close()

        return jsonify({"success": True, "message": "Hazard report filed!"}), 201
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 400


@app.route('/api/reports/<int:report_id>/status', methods=['PATCH'])
@admin_required
def update_status(report_id):
    data = request.get_json()
    new_status = data.get('status', 'Pending')
    conn = get_db_connection()
    conn.execute('UPDATE reports SET status = ? WHERE id = ?', (new_status, report_id))
    conn.commit()
    conn.close()
    return jsonify({"success": True, "message": "Status updated!"})


# --- ADMIN USER MANAGEMENT APIS ---
@app.route('/api/admin/users', methods=['GET'])
@admin_required
def list_users():
    conn = get_db_connection()
    rows = conn.execute(
        "SELECT id, username, full_name, role, created_at FROM users ORDER BY id ASC"
    ).fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])


@app.route('/api/admin/users', methods=['POST'])
@admin_required
def create_user():
    data = request.get_json() or {}
    username = (data.get('username') or '').strip()
    full_name = (data.get('full_name') or '').strip() or username
    password = data.get('password') or ''
    role = data.get('role', 'user')

    if role not in ('user', 'admin'):
        return jsonify({"success": False, "error": "Invalid role"}), 400
    if not username or len(password) < 4:
        return jsonify({"success": False, "error": "Username and password (min 4 chars) required"}), 400

    conn = get_db_connection()
    try:
        conn.execute(
            "INSERT INTO users (username, full_name, password_hash, role) VALUES (?, ?, ?, ?)",
            (username, full_name, generate_password_hash(password), role),
        )
        conn.commit()
    except Exception as e:
        conn.close()
        return jsonify({"success": False, "error": str(e)}), 400
    conn.close()
    return jsonify({"success": True, "message": f"Account '{username}' created"}), 201


@app.route('/api/admin/users/<int:user_id>/role', methods=['PATCH'])
@admin_required
def update_user_role(user_id):
    data = request.get_json() or {}
    role = data.get('role')
    if role not in ('user', 'admin'):
        return jsonify({"success": False, "error": "Invalid role"}), 400
    if user_id == session.get('user_id') and role != 'admin':
        return jsonify({"success": False, "error": "Cannot demote your own active admin session"}), 400

    conn = get_db_connection()
    conn.execute("UPDATE users SET role = ? WHERE id = ?", (role, user_id))
    conn.commit()
    conn.close()
    return jsonify({"success": True})


@app.route('/api/admin/users/<int:user_id>', methods=['DELETE'])
@admin_required
def delete_user(user_id):
    if user_id == session.get('user_id'):
        return jsonify({"success": False, "error": "Cannot delete your own active session"}), 400
    conn = get_db_connection()
    conn.execute("DELETE FROM users WHERE id = ?", (user_id,))
    conn.commit()
    conn.close()
    return jsonify({"success": True})


# --- ADMIN DATABASE ACCESS APIS ---
@app.route('/api/admin/db/tables', methods=['GET'])
@admin_required
def db_list_tables():
    conn = get_db_connection()
    tables = _get_valid_table_names(conn)
    result = []
    for name in tables:
        count = conn.execute(f'SELECT COUNT(*) AS c FROM "{name}"').fetchone()['c']
        schema = [dict(col) for col in conn.execute(f'PRAGMA table_info("{name}")').fetchall()]
        result.append({"name": name, "row_count": count, "columns": schema})
    conn.close()
    return jsonify({"success": True, "database": DB_NAME, "tables": result})


@app.route('/api/admin/db/table/<table_name>', methods=['GET'])
@admin_required
def db_get_table_rows(table_name):
    conn = get_db_connection()
    valid_tables = _get_valid_table_names(conn)
    if table_name not in valid_tables:
        conn.close()
        return jsonify({"success": False, "error": "Table not found"}), 404

    limit = min(int(request.args.get('limit', 100)), 500)
    offset = max(int(request.args.get('offset', 0)), 0)
    schema = [dict(col) for col in conn.execute(f'PRAGMA table_info("{table_name}")').fetchall()]
    rows = conn.execute(f'SELECT * FROM "{table_name}" LIMIT ? OFFSET ?', (limit, offset)).fetchall()
    conn.close()
    return jsonify({
        "success": True,
        "table": table_name,
        "columns": [c['name'] for c in schema],
        "schema": schema,
        "rows": [dict(r) for r in rows],
    })


@app.route('/api/admin/db/table/<table_name>/<int:row_id>', methods=['DELETE'])
@admin_required
def db_delete_row(table_name, row_id):
    conn = get_db_connection()
    valid_tables = _get_valid_table_names(conn)
    if table_name not in valid_tables:
        conn.close()
        return jsonify({"success": False, "error": "Table not found"}), 404
    if table_name == 'users' and row_id == session.get('user_id'):
        conn.close()
        return jsonify({"success": False, "error": "Cannot delete active admin user"}), 400

    cur = conn.execute(f'DELETE FROM "{table_name}" WHERE id = ?', (row_id,))
    conn.commit()
    conn.close()
    return jsonify({"success": True, "deleted": cur.rowcount})


@app.route('/api/admin/db/query', methods=['POST'])
@admin_required
def db_execute_query():
    data = request.get_json() or {}
    sql = (data.get('sql') or '').strip()
    if not sql:
        return jsonify({"success": False, "error": "SQL query cannot be empty"}), 400

    start = time.perf_counter()
    conn = get_db_connection()
    try:
        cur = conn.execute(sql)
        is_select = cur.description is not None
        if is_select:
            columns = [desc[0] for desc in cur.description]
            rows = [dict(zip(columns, row)) for row in cur.fetchall()]
            elapsed_ms = round((time.perf_counter() - start) * 1000, 2)
            conn.close()
            return jsonify({
                "success": True,
                "type": "resultset",
                "columns": columns,
                "rows": rows,
                "row_count": len(rows),
                "elapsed_ms": elapsed_ms,
            })
        else:
            conn.commit()
            elapsed_ms = round((time.perf_counter() - start) * 1000, 2)
            affected = cur.rowcount
            last_id = cur.lastrowid
            conn.close()
            return jsonify({
                "success": True,
                "type": "mutation",
                "affected_rows": affected,
                "last_row_id": last_id,
                "elapsed_ms": elapsed_ms,
            })
    except Exception as e:
        conn.close()
        return jsonify({"success": False, "error": str(e)}), 400


@app.route('/api/admin/db/export', methods=['GET'])
@admin_required
def db_export_file():
    return send_file(DB_NAME, as_attachment=True, download_name="hazards_backup.db")


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
