from functools import wraps
import base64
import json
import os
import re
import time
import uuid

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

from ai_verifier import analyze_report
from database import DB_NAME, LOCAL_DB_PATH, get_db_connection, init_db, normalize_role

app = Flask(__name__)
# Set SECRET_KEY in the deployment environment. The fallback keeps local
# development convenient, but must never be used by a public instance.
app.secret_key = os.environ.get("SECRET_KEY", "geohazard_local_development_only")
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024 * 1024
CORS(app)

UPLOAD_FOLDER = os.environ.get("UPLOAD_FOLDER", os.path.join("static", "uploads"))
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

ALLOWED_ROLES = ("citizen", "resolver", "official")
ALLOWED_STATUSES = ("Pending", "Verified", "In Progress", "Resolved", "Rejected")

init_db()


# --- AUTH HELPERS & DECORATORS ---
def _current_role():
    if not session.get("user_id"):
        return None
    return normalize_role(session.get("role"))


def _set_session_user(user):
    canonical_role = normalize_role(user["role"])
    session["user_id"] = user["id"]
    session["username"] = user["username"]
    session["full_name"] = user["full_name"]
    session["role"] = canonical_role
    session["is_admin"] = canonical_role == "official"
    session["admin_verified"] = canonical_role == "official"


def _dashboard_for_role(role):
    canonical = normalize_role(role)
    if canonical == "official":
        return url_for("official_dashboard")
    if canonical == "resolver":
        return url_for("resolver_dashboard")
    return url_for("index")


def login_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if not session.get("user_id"):
            if request.path.startswith("/api/"):
                return jsonify({"success": False, "error": "Authentication required"}), 401
            return redirect(url_for("login_hub"))
        return f(*args, **kwargs)
    return decorated


def roles_required(*allowed):
    def decorator(f):
        @wraps(f)
        def decorated(*args, **kwargs):
            role = _current_role()
            if not session.get("user_id") or role not in allowed:
                if request.path.startswith("/api/"):
                    return jsonify({"success": False, "error": "Insufficient privileges"}), 403
                return redirect(url_for("login_hub"))
            return f(*args, **kwargs)
        return decorated
    return decorator


def official_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if not session.get("user_id") or _current_role() != "official":
            if request.path.startswith("/api/"):
                return jsonify({"success": False, "error": "Government Official access required"}), 403
            return redirect(url_for("official_login"))
        return f(*args, **kwargs)
    return decorated


def resolver_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if not session.get("user_id") or _current_role() not in ("resolver", "official"):
            if request.path.startswith("/api/"):
                return jsonify({"success": False, "error": "Field Resolver access required"}), 403
            return redirect(url_for("resolver_login"))
        return f(*args, **kwargs)
    return decorated


def _get_valid_table_names(conn):
    rows = conn.execute(
        "SELECT name FROM sqlite_master WHERE type IN ('table', 'view') AND name NOT LIKE 'sqlite_%' ORDER BY name"
    ).fetchall()
    return [r["name"] for r in rows]


def _parse_image_data_url(data_url):
    """Parses a base64 image data URL into (mime_type, raw_base64_str, bytes)."""
    if not data_url or not isinstance(data_url, str):
        raise ValueError("Missing captured image data")
    if "," in data_url:
        header, b64_part = data_url.split(",", 1)
        m = re.match(r"data:(image/[a-zA-Z0-9.+-]+);base64", header)
        mime_type = m.group(1) if m else "image/jpeg"
    else:
        mime_type = "image/jpeg"
        b64_part = data_url
    try:
        raw_bytes = base64.b64decode(b64_part, validate=False)
    except Exception as exc:
        raise ValueError("Invalid base64 image payload") from exc
    if not raw_bytes:
        raise ValueError("Empty image payload")
    return mime_type, b64_part, raw_bytes


def _serialize_report(row):
    d = dict(row)
    raw_flags = d.get("ai_flags")
    if isinstance(raw_flags, str):
        try:
            d["ai_flags"] = json.loads(raw_flags)
        except Exception:
            d["ai_flags"] = []
    elif raw_flags is None:
        d["ai_flags"] = []
    if d.get("trust_score") is None:
        d["trust_score"] = 75
    if not d.get("ai_verdict"):
        d["ai_verdict"] = "Pending Check"
    if not d.get("severity"):
        d["severity"] = "Medium"
    return d


# --- PAGE ROUTES: LOGIN HUB & 3 ROLE LOGINS ---
@app.route("/login")
def login_hub():
    if session.get("user_id") and request.args.get("switch") != "1":
        return redirect(_dashboard_for_role(session.get("role")))
    return render_template(
        "login_hub.html",
        gemini_enabled=bool((os.environ.get("GEMINI_API_KEY") or "").strip()),
    )


@app.route("/user/login", methods=["GET", "POST"])
@app.route("/citizen/login", methods=["GET", "POST"])
def user_login():
    if request.args.get("switch") != "1" and session.get("user_id") and _current_role() == "citizen":
        return redirect(url_for("index"))

    error = None
    success = request.args.get("registered")
    if request.method == "POST":
        username = (request.form.get("username") or "").strip()
        password = request.form.get("password") or ""

        conn = get_db_connection()
        user = conn.execute(
            "SELECT * FROM users WHERE username = ?", (username,)
        ).fetchone()
        conn.close()

        if user and check_password_hash(user["password_hash"], password):
            _set_session_user(user)
            return redirect(_dashboard_for_role(user["role"]))
        error = "Invalid citizen username or password."

    return render_template("user_login.html", error=error, success=success)


@app.route("/user/register", methods=["POST"])
@app.route("/citizen/register", methods=["POST"])
def user_register():
    username = (request.form.get("username") or "").strip()
    full_name = (request.form.get("full_name") or "").strip() or username
    password = request.form.get("password") or ""

    if not re.match(r"^[A-Za-z0-9_.-]{3,32}$", username):
        return render_template(
            "user_login.html",
            error="Username must be 3-32 characters (letters, numbers, _, ., -).",
            show_register=True,
        )
    if len(password) < 4:
        return render_template(
            "user_login.html",
            error="Password must be at least 4 characters.",
            show_register=True,
        )

    conn = get_db_connection()
    existing = conn.execute("SELECT id FROM users WHERE username = ?", (username,)).fetchone()
    if existing:
        conn.close()
        return render_template(
            "user_login.html",
            error="Username is already taken.",
            show_register=True,
        )

    conn.execute(
        "INSERT INTO users (username, full_name, password_hash, role) VALUES (?, ?, ?, 'citizen')",
        (username, full_name, generate_password_hash(password)),
    )
    conn.commit()
    conn.close()
    return redirect(url_for("user_login", registered="1"))


@app.route("/resolver/login", methods=["GET", "POST"])
def resolver_login():
    if request.args.get("switch") != "1" and session.get("user_id") and _current_role() == "resolver":
        return redirect(url_for("resolver_dashboard"))

    error = None
    if request.method == "POST":
        username = (request.form.get("username") or "").strip()
        password = request.form.get("password") or ""

        conn = get_db_connection()
        user = conn.execute(
            "SELECT * FROM users WHERE username = ?", (username,)
        ).fetchone()
        conn.close()

        if user and check_password_hash(user["password_hash"], password):
            role = normalize_role(user["role"])
            if role in ("resolver", "official"):
                _set_session_user(user)
                return redirect(url_for("resolver_dashboard"))
            error = "This account does not have Field Resolver privileges."
        else:
            error = "Invalid Field Resolver credentials."

    return render_template("resolver_login.html", error=error)


@app.route("/official/login", methods=["GET", "POST"])
@app.route("/admin/login", methods=["GET", "POST"])
def official_login():
    if request.args.get("switch") != "1" and session.get("user_id") and _current_role() == "official":
        return redirect(url_for("official_dashboard"))

    error = None
    if request.method == "POST":
        username = (request.form.get("username") or "").strip()
        password = request.form.get("password") or ""

        conn = get_db_connection()
        user = conn.execute(
            "SELECT * FROM users WHERE username = ?", (username,)
        ).fetchone()
        conn.close()

        if user and check_password_hash(user["password_hash"], password):
            if normalize_role(user["role"]) == "official":
                _set_session_user(user)
                return redirect(url_for("official_dashboard"))
            error = "This account does not have Government Official privileges."
        else:
            error = "Invalid Government Official credentials."

    return render_template("admin_login.html", error=error)


# Keep endpoint alias 'admin_login' for any old url_for references
app.add_url_rule("/admin/login", endpoint="admin_login", view_func=official_login, methods=["GET", "POST"])


@app.route("/logout")
@app.route("/user/logout")
@app.route("/resolver/logout")
@app.route("/official/logout")
@app.route("/admin/logout")
def logout():
    session.clear()
    return redirect(url_for("login_hub"))


# --- DASHBOARD ROUTES ---
@app.route("/")
@login_required
def index():
    return render_template(
        "index.html",
        username=session.get("username"),
        full_name=session.get("full_name"),
        role=_current_role(),
        gemini_enabled=bool((os.environ.get("GEMINI_API_KEY") or "").strip()),
    )


@app.route("/resolver")
@resolver_required
def resolver_dashboard():
    return render_template(
        "resolver.html",
        username=session.get("username"),
        full_name=session.get("full_name"),
        role=_current_role(),
    )


@app.route("/official")
@app.route("/admin")
@official_required
def official_dashboard():
    return render_template(
        "admin.html",
        username=session.get("username"),
        full_name=session.get("full_name"),
        role=_current_role(),
        gemini_enabled=bool((os.environ.get("GEMINI_API_KEY") or "").strip()),
    )


# --- UPLOADS & REST APIS (REPORTS) ---
@app.route("/uploads/<path:filename>")
def uploaded_file(filename):
    return send_from_directory(UPLOAD_FOLDER, filename)


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "gemini_enabled": bool((os.environ.get("GEMINI_API_KEY") or "").strip()),
        "roles": list(ALLOWED_ROLES),
    })


@app.route("/api/reports", methods=["GET"])
@login_required
def get_reports():
    mine = request.args.get("mine") == "1"
    conn = get_db_connection()
    if mine:
        rows = conn.execute(
            """
            SELECT r.*, u.full_name AS reporter_full_name
            FROM reports r
            LEFT JOIN users u ON r.reported_by = u.username
            WHERE r.reported_by = ?
            ORDER BY r.created_at DESC, r.id DESC
            """,
            (session.get("username"),),
        ).fetchall()
    else:
        rows = conn.execute(
            """
            SELECT r.*, u.full_name AS reporter_full_name
            FROM reports r
            LEFT JOIN users u ON r.reported_by = u.username
            ORDER BY r.created_at DESC, r.id DESC
            """
        ).fetchall()
    conn.close()
    return jsonify([_serialize_report(row) for row in rows])


@app.route("/api/reports", methods=["POST"])
@login_required
def create_report():
    data = request.get_json() or {}
    try:
        capture_source = (data.get("capture_source") or "").strip()
        if capture_source != "live_camera":
            return jsonify({
                "success": False,
                "error": "Live camera capture is required. File uploads are disabled to prevent fake reports.",
            }), 400

        lat = float(data["latitude"])
        lon = float(data["longitude"])
        if not (-90 <= lat <= 90) or not (-180 <= lon <= 180):
            return jsonify({"success": False, "error": "Invalid GPS coordinates."}), 400

        gps_accuracy = data.get("gps_accuracy")
        mime_type, b64_raw, img_bytes = _parse_image_data_url(data.get("image_base64"))

        category = (data.get("category") or "General Hazard").strip()[:120]
        description = (data.get("description") or "").strip()[:1000]
        address = (data.get("address") or f"{lat:.5f}, {lon:.5f}").strip()[:400]

        conn = get_db_connection()
        recent_rows = conn.execute(
            "SELECT id, category, latitude, longitude, image_hash, reported_by, created_at FROM reports ORDER BY id DESC LIMIT 100"
        ).fetchall()
        existing_reports = [dict(r) for r in recent_rows]

        ai_result = analyze_report(
            image_bytes=img_bytes,
            image_b64_raw=b64_raw,
            mime_type=mime_type,
            category=category,
            description=description,
            latitude=lat,
            longitude=lon,
            gps_accuracy=gps_accuracy,
            capture_source=capture_source,
            existing_reports=existing_reports,
        )

        ext = ".png" if mime_type == "image/png" else ".jpg"
        filename = f"hazard_{int(time.time() * 1000)}_{uuid.uuid4().hex[:6]}{ext}"
        filepath = os.path.join(UPLOAD_FOLDER, filename)
        with open(filepath, "wb") as fh:
            fh.write(img_bytes)

        db_image_path = f"/uploads/{filename}"
        reported_by = session.get("username", "anonymous")

        initial_status = "Pending"

        cur = conn.execute(
            """
            INSERT INTO reports (
                category, description, latitude, longitude, address, image_path,
                status, reported_by, trust_score, ai_verdict, ai_flags, ai_summary,
                severity, capture_source, gps_accuracy, image_hash
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                category,
                description,
                lat,
                lon,
                address,
                db_image_path,
                initial_status,
                reported_by,
                ai_result["trust_score"],
                ai_result["ai_verdict"],
                json.dumps(ai_result["ai_flags"]),
                ai_result["ai_summary"],
                ai_result["severity"],
                capture_source,
                float(gps_accuracy) if gps_accuracy is not None else None,
                ai_result["image_hash"],
            ),
        )
        conn.commit()
        report_id = cur.lastrowid
        conn.close()

        return jsonify({
            "success": True,
            "message": "Hazard report filed!",
            "report_id": report_id,
            "ai_verification": ai_result,
        }), 201
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 400


@app.route("/api/reports/<int:report_id>/status", methods=["PATCH"])
@resolver_required
def update_status(report_id):
    data = request.get_json() or {}
    new_status = (data.get("status") or "Pending").strip()
    role = _current_role()

    if new_status not in ALLOWED_STATUSES:
        return jsonify({"success": False, "error": "Invalid status"}), 400

    # Resolvers can progress & resolve tickets; only Officials can Verify or Reject as Fake
    if role == "resolver" and new_status in ("Verified", "Rejected"):
        return jsonify({
            "success": False,
            "error": "Only Government Officials can Verify or Reject reports.",
        }), 403

    resolution_note = data.get("resolution_note")
    assigned_to = data.get("assigned_to")

    conn = get_db_connection()
    if role == "official" and assigned_to is not None:
        conn.execute(
            "UPDATE reports SET status = ?, assigned_to = ?, resolution_note = COALESCE(?, resolution_note), updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            (new_status, assigned_to or None, resolution_note, report_id),
        )
    elif resolution_note is not None:
        conn.execute(
            "UPDATE reports SET status = ?, resolution_note = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            (new_status, resolution_note, report_id),
        )
    else:
        conn.execute(
            "UPDATE reports SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            (new_status, report_id),
        )
    conn.commit()
    conn.close()
    return jsonify({"success": True, "message": f"Status updated to {new_status}!"})


@app.route("/api/reports/<int:report_id>/assign", methods=["PATCH"])
@official_required
def assign_report(report_id):
    data = request.get_json() or {}
    assigned_to = (data.get("assigned_to") or "").strip() or None
    conn = get_db_connection()
    conn.execute(
        "UPDATE reports SET assigned_to = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        (assigned_to, report_id),
    )
    conn.commit()
    conn.close()
    return jsonify({"success": True, "message": f"Assigned to {assigned_to or 'Unassigned'}"})


@app.route("/api/resolvers", methods=["GET"])
@official_required
def list_resolvers():
    conn = get_db_connection()
    rows = conn.execute(
        "SELECT id, username, full_name FROM users WHERE LOWER(role) = 'resolver' ORDER BY full_name ASC"
    ).fetchall()
    conn.close()
    return jsonify([dict(r) for r in rows])


# --- GOVT OFFICIAL USER MANAGEMENT APIS ---
@app.route("/api/admin/users", methods=["GET"])
@official_required
def list_users():
    conn = get_db_connection()
    rows = conn.execute(
        "SELECT id, username, full_name, role, created_at FROM users ORDER BY id ASC"
    ).fetchall()
    conn.close()
    users = []
    for r in rows:
        d = dict(r)
        d["role"] = normalize_role(d.get("role"))
        users.append(d)
    return jsonify(users)


@app.route("/api/admin/users", methods=["POST"])
@official_required
def create_user():
    data = request.get_json() or {}
    username = (data.get("username") or "").strip()
    full_name = (data.get("full_name") or "").strip() or username
    password = data.get("password") or ""
    role = normalize_role(data.get("role", "citizen"))

    if role not in ALLOWED_ROLES:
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
    return jsonify({"success": True, "message": f"Account '{username}' ({role}) created"}), 201


@app.route("/api/admin/users/<int:user_id>/role", methods=["PATCH"])
@official_required
def update_user_role(user_id):
    data = request.get_json() or {}
    role = normalize_role(data.get("role"))
    if role not in ALLOWED_ROLES:
        return jsonify({"success": False, "error": "Invalid role"}), 400
    if user_id == session.get("user_id") and role != "official":
        return jsonify({"success": False, "error": "Cannot demote your own active official session"}), 400

    conn = get_db_connection()
    conn.execute("UPDATE users SET role = ? WHERE id = ?", (role, user_id))
    conn.commit()
    conn.close()
    return jsonify({"success": True, "role": role})


@app.route("/api/admin/users/<int:user_id>", methods=["DELETE"])
@official_required
def delete_user(user_id):
    if user_id == session.get("user_id"):
        return jsonify({"success": False, "error": "Cannot delete your own active session"}), 400
    conn = get_db_connection()
    conn.execute("DELETE FROM users WHERE id = ?", (user_id,))
    conn.commit()
    conn.close()
    return jsonify({"success": True})


# --- GOVT OFFICIAL DATABASE ACCESS APIS ---
@app.route("/api/admin/db/tables", methods=["GET"])
@official_required
def db_list_tables():
    conn = get_db_connection()
    tables = _get_valid_table_names(conn)
    result = []
    for name in tables:
        count = conn.execute(f'SELECT COUNT(*) AS c FROM "{name}"').fetchone()["c"]
        schema = [dict(col) for col in conn.execute(f'PRAGMA table_info("{name}")').fetchall()]
        result.append({"name": name, "row_count": count, "columns": schema})
    conn.close()
    return jsonify({"success": True, "database": DB_NAME, "tables": result})


@app.route("/api/admin/db/table/<table_name>", methods=["GET"])
@official_required
def db_get_table_rows(table_name):
    conn = get_db_connection()
    valid_tables = _get_valid_table_names(conn)
    if table_name not in valid_tables:
        conn.close()
        return jsonify({"success": False, "error": "Table not found"}), 404

    limit = min(int(request.args.get("limit", 100)), 500)
    offset = max(int(request.args.get("offset", 0)), 0)
    schema = [dict(col) for col in conn.execute(f'PRAGMA table_info("{table_name}")').fetchall()]
    rows = conn.execute(f'SELECT * FROM "{table_name}" LIMIT ? OFFSET ?', (limit, offset)).fetchall()
    conn.close()
    return jsonify({
        "success": True,
        "table": table_name,
        "columns": [c["name"] for c in schema],
        "schema": schema,
        "rows": [dict(r) for r in rows],
    })


@app.route("/api/admin/db/table/<table_name>/<int:row_id>", methods=["DELETE"])
@official_required
def db_delete_row(table_name, row_id):
    conn = get_db_connection()
    valid_tables = _get_valid_table_names(conn)
    if table_name not in valid_tables:
        conn.close()
        return jsonify({"success": False, "error": "Table not found"}), 404
    if table_name == "users" and row_id == session.get("user_id"):
        conn.close()
        return jsonify({"success": False, "error": "Cannot delete active official user"}), 400

    cur = conn.execute(f'DELETE FROM "{table_name}" WHERE id = ?', (row_id,))
    conn.commit()
    conn.close()
    return jsonify({"success": True, "deleted": cur.rowcount})


@app.route("/api/admin/db/query", methods=["POST"])
@official_required
def db_execute_query():
    data = request.get_json() or {}
    sql = (data.get("sql") or "").strip()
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


@app.route("/api/admin/db/export", methods=["GET"])
@official_required
def db_export_file():
    if os.path.exists(LOCAL_DB_PATH):
        return send_file(LOCAL_DB_PATH, as_attachment=True, download_name="hazards_backup.db")
    return jsonify({"success": False, "error": "Local database backup file not available on cloud DB."}), 404


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
