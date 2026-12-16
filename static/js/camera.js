window.geoHazardState = {
    latitude: null,
    longitude: null,
    accuracy: null,
    address: "Acquiring street address...",
    stampedBase64: null
};

const video = document.getElementById('camera-stream');
const canvas = document.getElementById('capture-canvas');
const stampedPhoto = document.getElementById('stamped-photo');
const previewBox = document.getElementById('preview-box');
const snapBtn = document.getElementById('snap-btn');
const retakeBtn = document.getElementById('retake-btn');
const fallbackOverlay = document.getElementById('camera-fallback-overlay');
const cameraErrorMsg = document.getElementById('camera-error-msg');
const uploadInput = document.getElementById('photo-upload-input');

async function initCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (fallbackOverlay) fallbackOverlay.classList.remove('hidden');
        if (cameraErrorMsg) {
            cameraErrorMsg.innerHTML = "Live camera requires <b>http://127.0.0.1:5000</b> or <b>HTTPS</b>. You can still upload a photo below.";
        }
        return;
    }

    try {
        let stream;
        try {
            stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: { ideal: "environment" },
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

        video.srcObject = stream;
        await video.play().catch(() => {});
        if (fallbackOverlay) fallbackOverlay.classList.add('hidden');
    } catch (err) {
        console.error("Camera access failed:", err);
        if (fallbackOverlay) fallbackOverlay.classList.remove('hidden');
        if (cameraErrorMsg) {
            if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
                cameraErrorMsg.textContent = "Camera permission denied. Allow camera access in browser settings or upload a photo.";
            } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
                cameraErrorMsg.textContent = "No camera device detected. Please upload a photo from your device.";
            } else {
                cameraErrorMsg.textContent = "Camera unavailable (" + err.message + "). Upload a photo below.";
            }
        }
    }
}

function initGPS() {
    if (!("geolocation" in navigator)) {
        document.getElementById('hud-coords').innerText = "Geolocation not supported by browser";
        return;
    }

    navigator.geolocation.watchPosition(
        async (position) => {
            window.geoHazardState.latitude = position.coords.latitude.toFixed(6);
            window.geoHazardState.longitude = position.coords.longitude.toFixed(6);
            window.geoHazardState.accuracy = Math.round(position.coords.accuracy);

            document.getElementById('hud-coords').innerText =
                `LAT: ${window.geoHazardState.latitude} | LON: ${window.geoHazardState.longitude} (±${window.geoHazardState.accuracy}m)`;

            try {
                const endpoint = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${window.geoHazardState.latitude}&lon=${window.geoHazardState.longitude}`;
                const res = await fetch(endpoint);
                const data = await res.json();
                if (data && data.display_name) {
                    window.geoHazardState.address = data.display_name;
                    document.getElementById('hud-address').innerText = data.display_name;
                }
            } catch (error) {
                console.warn("Reverse geocode fetch failed:", error);
            }
        },
        (error) => {
            console.warn("GPS error:", error.message);
            document.getElementById('hud-coords').innerText = "Turn on High-Accuracy Device Location";
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }
    );
}

function stampAndPreviewImage(source, width, height) {
    // Cap max dimension to 1280px for fast upload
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

    const bannerHeight = Math.max(78, Math.round(outH * 0.22));
    ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
    ctx.fillRect(0, outH - bannerHeight, outW, bannerHeight);

    const baseFontSize = Math.max(13, Math.round(outW * 0.028));
    ctx.font = `bold ${baseFontSize}px monospace`;
    ctx.fillStyle = "#facc15";
    ctx.fillText(
        `LAT: ${window.geoHazardState.latitude || 'N/A'} | LON: ${window.geoHazardState.longitude || 'N/A'} (±${window.geoHazardState.accuracy || 0}m)`,
        18,
        outH - bannerHeight + baseFontSize + 10
    );

    ctx.font = `${Math.round(baseFontSize * 0.85)}px sans-serif`;
    ctx.fillStyle = "#ffffff";
    const truncatedAddress = window.geoHazardState.address.length > 68
        ? window.geoHazardState.address.substring(0, 68) + "..."
        : window.geoHazardState.address;
    ctx.fillText(truncatedAddress, 18, outH - bannerHeight + (baseFontSize * 2.1) + 10);

    ctx.font = `${Math.round(baseFontSize * 0.75)}px sans-serif`;
    ctx.fillStyle = "#94a3b8";
    ctx.fillText(`GeoHazard Verified Report • ${new Date().toLocaleString()}`, 18, outH - bannerHeight + (baseFontSize * 3.2) + 10);

    window.geoHazardState.stampedBase64 = canvas.toDataURL('image/jpeg', 0.85);
    stampedPhoto.src = window.geoHazardState.stampedBase64;

    previewBox.classList.remove('hidden');
    snapBtn.classList.add('hidden');
    retakeBtn.classList.remove('hidden');
}

snapBtn.addEventListener('click', () => {
    if (!video.srcObject || video.readyState < 2 || !video.videoWidth) {
        if (uploadInput) uploadInput.click();
        return;
    }
    stampAndPreviewImage(video, video.videoWidth, video.videoHeight);
});

if (uploadInput) {
    uploadInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            const img = new Image();
            img.onload = () => {
                stampAndPreviewImage(img, img.width, img.height);
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
        e.target.value = '';
    });
}

retakeBtn.addEventListener('click', () => {
    window.geoHazardState.stampedBase64 = null;
    previewBox.classList.add('hidden');
    retakeBtn.classList.add('hidden');
    snapBtn.classList.remove('hidden');
});

initCamera();
initGPS();
