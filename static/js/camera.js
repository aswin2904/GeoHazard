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

async function initCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: { 
                facingMode: { ideal: "environment" },
                width: { ideal: 1280 },
                height: { ideal: 720 }
            },
            audio: false
        });
        video.srcObject = stream;
    } catch (err) {
        console.error("Camera access failed:", err);
        document.getElementById('hud-coords').innerText = "⚠️ Camera permission denied or HTTPS required";
    }
}

function initGPS() {
    if (!("geolocation" in navigator)) {
        document.getElementById('hud-coords').innerText = "⚠️ Geolocation not supported by browser";
        return;
    }

    navigator.geolocation.watchPosition(
        async (position) => {
            window.geoHazardState.latitude = position.coords.latitude.toFixed(6);
            window.geoHazardState.longitude = position.coords.longitude.toFixed(6);
            window.geoHazardState.accuracy = Math.round(position.coords.accuracy);

            document.getElementById('hud-coords').innerText = 
                `📍 LAT: ${window.geoHazardState.latitude} | LON: ${window.geoHazardState.longitude} (±${window.geoHazardState.accuracy}m)`;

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
            document.getElementById('hud-coords').innerText = "⚠️ Turn on High-Accuracy Device Location";
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }
    );
}

snapBtn.addEventListener('click', () => {
    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, width, height);

    const bannerHeight = Math.round(height * 0.22);
    ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
    ctx.fillRect(0, height - bannerHeight, width, bannerHeight);

    const baseFontSize = Math.round(width * 0.028);
    ctx.font = `bold ${baseFontSize}px monospace`;
    ctx.fillStyle = "#facc15";
    ctx.fillText(
        `LAT: ${window.geoHazardState.latitude || 'N/A'} | LON: ${window.geoHazardState.longitude || 'N/A'} (±${window.geoHazardState.accuracy || 0}m)`,
        18,
        height - bannerHeight + baseFontSize + 10
    );

    ctx.font = `${Math.round(baseFontSize * 0.85)}px sans-serif`;
    ctx.fillStyle = "#ffffff";
    const truncatedAddress = window.geoHazardState.address.length > 68 
        ? window.geoHazardState.address.substring(0, 68) + "..." 
        : window.geoHazardState.address;
    ctx.fillText(truncatedAddress, 18, height - bannerHeight + (baseFontSize * 2.1) + 10);

    ctx.font = `${Math.round(baseFontSize * 0.75)}px sans-serif`;
    ctx.fillStyle = "#94a3b8";
    ctx.fillText(`GeoHazard Verified Report • ${new Date().toLocaleString()}`, 18, height - bannerHeight + (baseFontSize * 3.2) + 10);

    window.geoHazardState.stampedBase64 = canvas.toDataURL('image/jpeg', 0.85);
    stampedPhoto.src = window.geoHazardState.stampedBase64;

    previewBox.classList.remove('hidden');
    snapBtn.classList.add('hidden');
    retakeBtn.classList.remove('hidden');
});

retakeBtn.addEventListener('click', () => {
    window.geoHazardState.stampedBase64 = null;
    previewBox.classList.add('hidden');
    retakeBtn.classList.add('hidden');
    snapBtn.classList.remove('hidden');
});

initCamera();
initGPS();
