window.geoHazardState = {
    latitude: null,
    longitude: null,
    accuracy: null,
    address: "Acquiring street address...",
    stampedBase64: null,
    captureSource: null,
    captureTimestamp: null,
    cameraReady: false,
    gpsStatus: "acquiring", // 'acquiring' | 'locked' | 'error'
    facingMode: "environment"
};

let activeStream = null;
let gpsWatchId = null;
let lastGeocodeLat = null;
let lastGeocodeLon = null;
let lastGeocodeTime = 0;

const video = document.getElementById('camera-stream');
const canvas = document.getElementById('capture-canvas');
const stampedPhoto = document.getElementById('stamped-photo');
const previewBox = document.getElementById('preview-box');
const snapBtn = document.getElementById('snap-btn');
const retakeBtn = document.getElementById('retake-btn');
const flipBtn = document.getElementById('flip-camera-btn');
const fallbackOverlay = document.getElementById('camera-fallback-overlay');
const cameraErrorMsg = document.getElementById('camera-error-msg');
const gpsDot = document.getElementById('gps-status-dot');
const gpsLabel = document.getElementById('gps-status-label');
const hudCoords = document.getElementById('hud-coords');
const hudAddress = document.getElementById('hud-address');

function stopCameraStream() {
    if (activeStream) {
        activeStream.getTracks().forEach(track => track.stop());
        activeStream = null;
    }
    if (video) {
        video.srcObject = null;
    }
    window.geoHazardState.cameraReady = false;
}

function updateGpsIndicator(status, labelText) {
    window.geoHazardState.gpsStatus = status;
    if (gpsDot) {
        gpsDot.className = 'w-2 h-2 rounded-full shrink-0 ' + (
            status === 'locked' ? 'bg-[#138808]' :
            status === 'error' ? 'bg-red-500' :
            'bg-amber-400 animate-pulse'
        );
    }
    if (gpsLabel && labelText) {
        gpsLabel.textContent = labelText;
    }
    document.dispatchEvent(new CustomEvent('geohazard:gpsupdate', { detail: { ...window.geoHazardState } }));
}

function notifyCaptureState() {
    document.dispatchEvent(new CustomEvent('geohazard:captureupdate', {
        detail: {
            hasPhoto: Boolean(window.geoHazardState.stampedBase64),
            cameraReady: window.geoHazardState.cameraReady
        }
    }));
}

async function initCamera(preferredFacing) {
    if (!video) return;
    const facing = preferredFacing || window.geoHazardState.facingMode || 'environment';
    window.geoHazardState.facingMode = facing;
    stopCameraStream();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (fallbackOverlay) fallbackOverlay.classList.remove('hidden');
        if (cameraErrorMsg) {
            cameraErrorMsg.innerHTML = "Live camera requires <b>http://127.0.0.1:5000</b> or <b>HTTPS</b>. Please open this portal in a secure context with a camera.";
        }
        notifyCaptureState();
        return;
    }

    try {
        let stream;
        try {
            stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: { ideal: facing },
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                },
                audio: false
            });
        } catch (constraintErr) {
            // Fallback for desktop webcams that reject facingMode/resolution constraints
            stream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: false
            });
        }

        activeStream = stream;
        video.srcObject = stream;

        await new Promise((resolve) => {
            const onReady = () => {
                video.removeEventListener('loadedmetadata', onReady);
                resolve();
            };
            if (video.readyState >= 1) {
                resolve();
            } else {
                video.addEventListener('loadedmetadata', onReady);
                setTimeout(resolve, 2000);
            }
        });

        await video.play().catch(() => {});
        window.geoHazardState.cameraReady = true;
        if (fallbackOverlay) fallbackOverlay.classList.add('hidden');
        notifyCaptureState();
    } catch (err) {
        console.error("Camera access failed:", err);
        window.geoHazardState.cameraReady = false;
        if (fallbackOverlay) fallbackOverlay.classList.remove('hidden');
        if (cameraErrorMsg) {
            if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
                cameraErrorMsg.textContent = "Camera permission denied. Allow camera access in browser settings and tap Retry Camera.";
            } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
                cameraErrorMsg.textContent = "No camera detected on this device. Live camera capture is required to file verified reports.";
            } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
                cameraErrorMsg.textContent = "Camera is busy in another app or tab. Close it and tap Retry Camera.";
            } else {
                cameraErrorMsg.textContent = "Camera unavailable (" + err.message + "). Tap Retry Camera to try again.";
            }
        }
        notifyCaptureState();
    }
}

function flipCamera() {
    const nextFacing = window.geoHazardState.facingMode === 'environment' ? 'user' : 'environment';
    initCamera(nextFacing);
}

function _distanceMeters(lat1, lon1, lat2, lon2) {
    const R = 6371000;
    const toRad = (deg) => deg * Math.PI / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function reverseGeocode(lat, lon) {
    const now = Date.now();
    if (lastGeocodeLat !== null && lastGeocodeLon !== null) {
        const moved = _distanceMeters(lastGeocodeLat, lastGeocodeLon, lat, lon);
        if (moved < 30 && (now - lastGeocodeTime) < 15000) {
            return;
        }
    }
    lastGeocodeLat = lat;
    lastGeocodeLon = lon;
    lastGeocodeTime = now;

    try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 7000);
        const endpoint = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`;
        const res = await fetch(endpoint, { signal: controller.signal });
        clearTimeout(timer);
        if (!res.ok) throw new Error("Geocode HTTP " + res.status);
        const data = await res.json();
        if (data && data.display_name) {
            window.geoHazardState.address = data.display_name;
            if (hudAddress) hudAddress.innerText = data.display_name;
        }
    } catch (error) {
        console.warn("Reverse geocode unavailable:", error.message || error);
        if (!window.geoHazardState.address || window.geoHazardState.address.startsWith("Acquiring")) {
            const fallbackAddr = `Near ${Number(lat).toFixed(5)}, ${Number(lon).toFixed(5)}`;
            window.geoHazardState.address = fallbackAddr;
            if (hudAddress) hudAddress.innerText = fallbackAddr;
        }
    }
}

function handleGpsSuccess(position) {
    const lat = Number(position.coords.latitude.toFixed(6));
    const lon = Number(position.coords.longitude.toFixed(6));
    const acc = Math.round(position.coords.accuracy || 0);

    window.geoHazardState.latitude = lat;
    window.geoHazardState.longitude = lon;
    window.geoHazardState.accuracy = acc;

    if (hudCoords) {
        hudCoords.innerText = `LAT: ${lat.toFixed(6)} | LON: ${lon.toFixed(6)} (±${acc}m)`;
    }
    if (window.geoHazardState.address.startsWith("Acquiring") || window.geoHazardState.address.startsWith("Waiting")) {
        if (hudAddress) hudAddress.innerText = "Resolving physical street address...";
    }

    updateGpsIndicator('locked', `GPS Locked (±${acc}m)`);
    reverseGeocode(lat, lon);
}

function handleGpsError(error, isFallbackAttempt) {
    console.warn("GPS error:", error.code, error.message);
    if (error.code === 1) {
        // PERMISSION_DENIED
        if (hudCoords) hudCoords.innerText = "Location permission denied — allow in browser";
        if (hudAddress) hudAddress.innerText = "Enable location permission and tap Retry GPS";
        updateGpsIndicator('error', 'Permission Denied');
        return;
    }

    if (!isFallbackAttempt) {
        // Fallback from high-accuracy GPS to standard/network geolocation
        if (hudCoords) hudCoords.innerText = "High-accuracy GPS slow — switching to network location...";
        navigator.geolocation.getCurrentPosition(
            handleGpsSuccess,
            (fallbackErr) => handleGpsError(fallbackErr, true),
            { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 }
        );
        return;
    }

    if (error.code === 2) {
        if (hudCoords) hudCoords.innerText = "Location signal unavailable — move outdoors or retry";
    } else if (error.code === 3) {
        if (hudCoords) hudCoords.innerText = "GPS timed out — tap Retry GPS";
    } else {
        if (hudCoords) hudCoords.innerText = "Unable to acquire GPS — tap Retry GPS";
    }
    updateGpsIndicator('error', 'GPS Unavailable');
}

function initGPS() {
    if (!("geolocation" in navigator)) {
        if (hudCoords) hudCoords.innerText = "Geolocation not supported by this browser";
        updateGpsIndicator('error', 'No GPS Support');
        return;
    }

    if (gpsWatchId !== null) {
        navigator.geolocation.clearWatch(gpsWatchId);
        gpsWatchId = null;
    }

    updateGpsIndicator('acquiring', 'Acquiring GPS...');
    if (hudCoords) hudCoords.innerText = "Acquiring High-Precision GPS...";

    // Quick initial fix (with automatic fallback inside handleGpsError)
    navigator.geolocation.getCurrentPosition(
        handleGpsSuccess,
        (err) => handleGpsError(err, false),
        { enableHighAccuracy: true, maximumAge: 10000, timeout: 10000 }
    );

    // Continuous watch for live updates
    gpsWatchId = navigator.geolocation.watchPosition(
        handleGpsSuccess,
        (err) => {
            if (window.geoHazardState.latitude === null) {
                handleGpsError(err, false);
            }
        },
        { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
    );
}

function stampAndPreviewImage(source, width, height) {
    const maxDim = 1280;
    let outW = width || 640;
    let outH = height || 480;
    if (outW > maxDim || outH > maxDim) {
        const scale = maxDim / Math.max(outW, outH);
        outW = Math.round(outW * scale);
        outH = Math.round(outH * scale);
    }

    canvas.width = outW;
    canvas.height = outH;

    const ctx = canvas.getContext('2d');
    ctx.drawImage(source, 0, 0, outW, outH);

    // Top-right authenticity badge
    const badgeW = Math.max(148, Math.round(outW * 0.23));
    const badgeH = Math.max(28, Math.round(outH * 0.055));
    ctx.fillStyle = "rgba(11, 31, 58, 0.85)";
    ctx.fillRect(outW - badgeW - 14, 14, badgeW, badgeH);
    ctx.fillStyle = "#4ADE80";
    ctx.font = `bold ${Math.max(11, Math.round(badgeH * 0.44))}px monospace`;
    ctx.fillText("● LIVE CAM PROOF", outW - badgeW - 4, 14 + Math.round(badgeH * 0.66));

    // Bottom GPS Watermark Banner
    const bannerHeight = Math.max(82, Math.round(outH * 0.2));
    const grad = ctx.createLinearGradient(0, outH - bannerHeight, 0, outH);
    grad.addColorStop(0, "rgba(11, 31, 58, 0.82)");
    grad.addColorStop(1, "rgba(11, 31, 58, 0.96)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, outH - bannerHeight, outW, bannerHeight);

    const baseFontSize = Math.max(13, Math.round(outW * 0.025));
    const latStr = window.geoHazardState.latitude !== null ? Number(window.geoHazardState.latitude).toFixed(6) : 'PENDING';
    const lonStr = window.geoHazardState.longitude !== null ? Number(window.geoHazardState.longitude).toFixed(6) : 'PENDING';
    const accStr = window.geoHazardState.accuracy !== null ? `±${window.geoHazardState.accuracy}m` : '--';

    ctx.font = `bold ${baseFontSize}px monospace`;
    ctx.fillStyle = "#FACC15";
    ctx.fillText(`LAT: ${latStr} | LON: ${lonStr} (${accStr})`, 18, outH - bannerHeight + baseFontSize + 10);

    ctx.font = `${Math.round(baseFontSize * 0.82)}px sans-serif`;
    ctx.fillStyle = "#FFFFFF";
    const addr = window.geoHazardState.address || "Location pending";
    const truncatedAddress = addr.length > 74 ? addr.substring(0, 74) + "..." : addr;
    ctx.fillText(truncatedAddress, 18, outH - bannerHeight + (baseFontSize * 2.05) + 10);

    ctx.font = `${Math.round(baseFontSize * 0.72)}px sans-serif`;
    ctx.fillStyle = "#94A3B8";
    ctx.fillText(
        `GeoHazard Live Verified Capture • ${new Date().toLocaleString()}`,
        18,
        outH - bannerHeight + (baseFontSize * 3.05) + 10
    );

    window.geoHazardState.stampedBase64 = canvas.toDataURL('image/jpeg', 0.86);
    window.geoHazardState.captureSource = 'live_camera';
    window.geoHazardState.captureTimestamp = new Date().toISOString();

    if (stampedPhoto) stampedPhoto.src = window.geoHazardState.stampedBase64;
    if (previewBox) previewBox.classList.remove('hidden');
    if (snapBtn) snapBtn.classList.add('hidden');
    if (retakeBtn) retakeBtn.classList.remove('hidden');
    notifyCaptureState();
}

if (snapBtn) {
    snapBtn.addEventListener('click', () => {
        if (!video || !video.srcObject || video.readyState < 2 || !video.videoWidth) {
            if (typeof showToast === 'function') {
                showToast("Live camera is not ready yet. Allow camera access and tap Retry Camera.", true);
            }
            initCamera();
            return;
        }
        if (window.geoHazardState.latitude === null) {
            if (typeof showToast === 'function') {
                showToast("Wait for GPS lock before capturing, or tap Retry GPS.", true);
            }
            initGPS();
            return;
        }
        stampAndPreviewImage(video, video.videoWidth, video.videoHeight);
        if (typeof showToast === 'function') {
            showToast("Live GPS-watermarked photo captured!");
        }
    });
}

if (flipBtn) {
    flipBtn.addEventListener('click', flipCamera);
}

if (retakeBtn) {
    retakeBtn.addEventListener('click', () => {
        window.geoHazardState.stampedBase64 = null;
        window.geoHazardState.captureSource = null;
        window.geoHazardState.captureTimestamp = null;
        if (previewBox) previewBox.classList.add('hidden');
        if (retakeBtn) retakeBtn.classList.add('hidden');
        if (snapBtn) snapBtn.classList.remove('hidden');
        notifyCaptureState();
    });
}

initCamera();
initGPS();
