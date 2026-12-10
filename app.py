from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
import os
import base64
import time
from database import get_db_connection, init_db

app = Flask(__name__)
CORS(app)

UPLOAD_FOLDER = os.path.join('static', 'uploads')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Ensure database table is created
init_db()

# --- WEB PAGE ROUTES ---
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/admin')
def admin():
    return render_template('admin.html')

# --- REST APIS (FOR CITIZEN WEB & MOBILE APPS) ---
@app.route('/api/reports', methods=['GET'])
def get_reports():
    conn = get_db_connection()
    rows = conn.execute('SELECT * FROM reports ORDER BY created_at DESC').fetchall()
    conn.close()
    return jsonify([dict(row) for row in rows])

@app.route('/api/reports', methods=['POST'])
def create_report():
    data = request.get_json()
    try:
        # Extract and decode base64 geo-stamped image
        image_data = data['image_base64'].split(',')[1]
        filename = f"hazard_{int(time.time())}.jpg"
        filepath = os.path.join(UPLOAD_FOLDER, filename)
        
        with open(filepath, "wb") as fh:
            fh.write(base64.b64decode(image_data))
            
        db_image_path = f"/static/uploads/{filename}"

        conn = get_db_connection()
        conn.execute('''
            INSERT INTO reports (category, description, latitude, longitude, address, image_path)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', (
            data.get('category', 'General Hazard'),
            data.get('description', ''),
            data['latitude'],
            data['longitude'],
            data.get('address', 'Unknown location'),
            db_image_path
        ))
        conn.commit()
        conn.close()

        return jsonify({"success": True, "message": "Hazard report filed!"}), 201
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 400

@app.route('/api/reports/<int:report_id>/status', methods=['PATCH'])
def update_status(report_id):
    data = request.get_json()
    new_status = data.get('status', 'Pending')
    conn = get_db_connection()
    conn.execute('UPDATE reports SET status = ? WHERE id = ?', (new_status, report_id))
    conn.commit()
    conn.close()
    return jsonify({"success": True, "message": "Status updated!"})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
