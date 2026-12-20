"""
GeoHazard AI Verification & Fake Report Detection Engine.

Works out of the box using pure-Python stdlib heuristics:
- Live camera source verification
- Image format, resolution, entropy/flatness & size integrity checks
- SHA-256 exact duplicate detection against existing reports
- GPS validity, Null-Island, accuracy & nearby-duplicate detection
- Optional Google Gemini Vision AI integration when GEMINI_API_KEY is set
"""

import base64
import hashlib
import json
import math
import os
import struct
import urllib.error
import urllib.request
from collections import Counter


def _parse_jpeg_size(data: bytes):
    """Extracts (width, height) from a JPEG byte buffer using stdlib only."""
    if len(data) < 4 or data[0:2] != b"\xff\xd8":
        return None
    i = 2
    length = len(data)
    while i < length - 9:
        if data[i] != 0xFF:
            i += 1
            continue
        marker = data[i + 1]
        if marker in (0xC0, 0xC1, 0xC2):
            try:
                height, width = struct.unpack(">HH", data[i + 5:i + 9])
                return (width, height)
            except struct.error:
                return None
        if marker in (0xD8, 0xD9, 0x01) or (0xD0 <= marker <= 0xD7):
            i += 2
            continue
        if i + 4 > length:
            break
        seg_len = struct.unpack(">H", data[i + 2:i + 4])[0]
        if seg_len < 2:
            break
        i += 2 + seg_len
    return None


def _parse_png_size(data: bytes):
    """Extracts (width, height) from a PNG byte buffer using stdlib only."""
    if len(data) >= 24 and data[:8] == b"\x89PNG\r\n\x1a\n":
        try:
            width, height = struct.unpack(">II", data[16:24])
            return (width, height)
        except struct.error:
            return None
    return None


def _byte_entropy(data: bytes, sample_size: int = 16384) -> float:
    """Computes Shannon entropy (0-8) on a representative slice of image bytes."""
    if not data:
        return 0.0
    # Skip headers and sample middle payload
    start = min(len(data) // 6, 4096)
    end = min(len(data), start + sample_size)
    sample = data[start:end] if end > start else data[:sample_size]
    if not sample:
        return 0.0
    counts = Counter(sample)
    total = len(sample)
    entropy = 0.0
    for count in counts.values():
        p = count / total
        entropy -= p * math.log2(p)
    return entropy


def _haversine_meters(lat1, lon1, lat2, lon2):
    """Distance in meters between two lat/lon coordinates."""
    r = 6371000.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = (
        math.sin(dphi / 2) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    )
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _infer_severity(category: str, description: str) -> str:
    text = f"{category} {description}".lower()
    if any(w in text for w in ("collapse", "landslide", "mudflow", "bridge", "sinkhole", "gas leak", "fire", "electric", "fatal", "emergency", "danger")):
        return "Critical"
    if any(w in text for w in ("blocked", "fallen tree", "severe", "flood", "deep", "major", "halted", "urgent")):
        return "High"
    if any(w in text for w in ("pothole", "waterlogging", "crack", "drain", "damaged", "broken")):
        return "Medium"
    return "Low"


def _call_gemini_vision(image_b64_raw: str, mime_type: str, category: str, description: str):
    """
    Calls Gemini Vision API if GEMINI_API_KEY is configured.
    Returns parsed dict on success, or None if unavailable/unconfigured.
    """
    api_key = (os.environ.get("GEMINI_API_KEY") or "").strip()
    if not api_key:
        return None

    model = os.environ.get("GEMINI_MODEL", "gemini-2.0-flash").strip()
    endpoint = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{model}:generateContent?key={api_key}"
    )

    prompt = (
        "You are an AI verification assistant for a government civic hazard reporting portal. "
        f"The citizen claims the hazard category is: '{category}'. "
        f"Citizen description: '{description or 'None'}'. "
        "Inspect the photo carefully (note: it may have a GPS watermark bar at the bottom; ignore the bar when judging authenticity). "
        "Determine:\n"
        "1. Is this a genuine real-world outdoor/road/civic hazard photo (not a blank wall, meme, screenshot, selfie, indoor object, or clearly fake/AI-generated)?\n"
        "2. Does the photo match the claimed hazard category?\n"
        "3. Estimated severity: Low, Medium, High, or Critical.\n"
        "Respond strictly as compact JSON with keys: "
        '{"is_genuine": true/false, "matches_category": true/false, '
        '"confidence": 0-100, "severity": "Low|Medium|High|Critical", '
        '"reason": "short 1-sentence explanation"}'
    )

    payload = json.dumps({
        "contents": [{
            "parts": [
                {"text": prompt},
                {
                    "inline_data": {
                        "mime_type": mime_type or "image/jpeg",
                        "data": image_b64_raw,
                    }
                },
            ]
        }],
        "generationConfig": {
            "temperature": 0.1,
            "responseMimeType": "application/json",
        },
    }).encode("utf-8")

    req = urllib.request.Request(
        endpoint,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=18) as resp:
            body = json.loads(resp.read().decode("utf-8"))
        text = (
            body.get("candidates", [{}])[0]
            .get("content", {})
            .get("parts", [{}])[0]
            .get("text", "")
        )
        if not text:
            return None
        parsed = json.loads(text)
        return parsed if isinstance(parsed, dict) else None
    except Exception:
        return None


def analyze_report(
    image_bytes: bytes,
    image_b64_raw: str,
    mime_type: str,
    category: str,
    description: str,
    latitude: float,
    longitude: float,
    gps_accuracy=None,
    capture_source: str = "live_camera",
    existing_reports=None,
):
    """
    Runs multi-layer authenticity, duplicate, GPS, and optional Gemini Vision checks.

    Returns dict:
    {
        "trust_score": int (0-100),
        "ai_verdict": str ('AI Verified' | 'Authentic' | 'Suspicious' | 'Likely Fake'),
        "ai_flags": list[str],
        "ai_summary": str,
        "severity": str,
        "image_hash": str,
        "gemini_used": bool,
    }
    """
    existing_reports = existing_reports or []
    score = 100
    flags = []

    image_hash = hashlib.sha256(image_bytes).hexdigest()

    # 1. Capture source integrity (uploads disallowed)
    if capture_source != "live_camera":
        score -= 40
        flags.append("Non-camera capture source detected")

    # 2. Image size & resolution integrity
    file_size = len(image_bytes)
    if file_size < 12 * 1024:
        score -= 35
        flags.append(f"Image payload very small ({file_size // 1024} KB) — possible blank/corrupt frame")
    elif file_size < 25 * 1024:
        score -= 12
        flags.append("Low image detail/compression")

    dims = _parse_jpeg_size(image_bytes) or _parse_png_size(image_bytes)
    if dims:
        w, h = dims
        if w < 320 or h < 240:
            score -= 25
            flags.append(f"Low resolution capture ({w}×{h}px)")
    else:
        score -= 10
        flags.append("Could not verify image dimensions")

    # 3. Entropy / blank or covered camera check
    entropy = _byte_entropy(image_bytes)
    if entropy < 5.5:
        score -= 35
        flags.append("Image appears blank, solid-color, or camera lens may be covered")
    elif entropy < 6.7:
        score -= 12
        flags.append("Low visual complexity detected in photo")

    # 4. Exact duplicate detection via SHA-256
    for rep in existing_reports:
        if rep.get("image_hash") and rep.get("image_hash") == image_hash:
            score -= 55
            flags.append(f"Duplicate image detected (matches report #{rep.get('id')})")
            break

    # 5. GPS validity & spoofing checks
    if latitude is None or longitude is None or not (-90 <= latitude <= 90) or not (-180 <= longitude <= 180):
        score -= 50
        flags.append("Invalid GPS coordinates")
    elif abs(latitude) < 0.0001 and abs(longitude) < 0.0001:
        score -= 45
        flags.append("Null Island (0, 0) coordinates — likely spoofed GPS")
    else:
        if gps_accuracy is not None:
            try:
                acc = float(gps_accuracy)
                if acc > 1000:
                    score -= 18
                    flags.append(f"Very weak GPS accuracy (±{round(acc)}m)")
                elif acc > 300:
                    score -= 8
                    flags.append(f"Low GPS accuracy (±{round(acc)}m)")
            except (TypeError, ValueError):
                pass

        # Nearby duplicate check (same category within 40m)
        for rep in existing_reports[:40]:
            try:
                rlat = float(rep.get("latitude"))
                rlon = float(rep.get("longitude"))
                dist = _haversine_meters(latitude, longitude, rlat, rlon)
                if dist < 40 and (rep.get("category") or "").lower() == (category or "").lower():
                    score -= 15
                    flags.append(f"Similar report #{rep.get('id')} already filed {round(dist)}m away")
                    break
            except (TypeError, ValueError):
                continue

    # 6. Severity baseline
    severity = _infer_severity(category, description)

    # 7. Optional Gemini Vision AI check
    gemini_used = False
    gemini_note = ""
    gemini_res = _call_gemini_vision(image_b64_raw, mime_type, category, description)
    if gemini_res:
        gemini_used = True
        is_genuine = bool(gemini_res.get("is_genuine", True))
        matches_cat = bool(gemini_res.get("matches_category", True))
        g_conf = int(gemini_res.get("confidence", 70) or 70)
        g_sev = str(gemini_res.get("severity", severity))
        g_reason = str(gemini_res.get("reason", "")).strip()

        if g_sev in ("Low", "Medium", "High", "Critical"):
            severity = g_sev

        if not is_genuine:
            score -= 50
            flags.append(f"AI Vision flagged non-hazard/fake image: {g_reason}")
        elif not matches_cat:
            score -= 20
            flags.append(f"AI Vision category mismatch: {g_reason}")
        elif g_conf >= 75:
            score = min(100, score + 8)

        gemini_note = g_reason or "Gemini Vision analysis completed."

    score = max(0, min(100, int(round(score))))

    if score >= 80:
        verdict = "AI Verified" if gemini_used else "Authentic"
    elif score >= 50:
        verdict = "Suspicious"
    else:
        verdict = "Likely Fake"

    if gemini_used and gemini_note:
        summary = gemini_note
    elif not flags:
        summary = "Live camera frame, image integrity, uniqueness, and GPS telemetry passed automated checks."
    else:
        summary = "; ".join(flags[:2])

    return {
        "trust_score": score,
        "ai_verdict": verdict,
        "ai_flags": flags,
        "ai_summary": summary,
        "severity": severity,
        "image_hash": image_hash,
        "gemini_used": gemini_used,
    }
