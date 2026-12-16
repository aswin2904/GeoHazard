let map;

function showToast(message, isError = false) {
    const toast = document.getElementById('toast');
    const toastIcon = document.getElementById('toast-icon');
    const toastMsg = document.getElementById('toast-message');

    toast.className = `fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl shadow-2xl border text-xs font-semibold flex items-center gap-2 max-w-xs transition-all duration-300 ${
        isError ? 'toast-error' : 'toast-success'
    }`;
    toastIcon.innerText = isError ? '⚠️' : '✅';
    toastMsg.innerText = message;

    setTimeout(() => {
        toast.classList.add('toast-hidden');
    }, 3200);
}

function switchTab(tabName) {
    const reportSection = document.getElementById('report-section');
    const mapSection = document.getElementById('map-section');
    const tabReport = document.getElementById('tab-report');
    const tabMap = document.getElementById('tab-map');

    if (tabName === 'report') {
        reportSection.classList.remove('hidden');
        mapSection.classList.add('hidden');
        tabReport.classList.add('text-red-500');
        tabReport.classList.remove('text-slate-400');
        tabMap.classList.remove('text-blue-400');
        tabMap.classList.add('text-slate-400');
    } else {
        reportSection.classList.add('hidden');
        mapSection.classList.remove('hidden');
        tabMap.classList.add('text-blue-400');
        tabMap.classList.remove('text-slate-400');
        tabReport.classList.remove('text-red-500');
        tabReport.classList.add('text-slate-400');
        
        initMap();
        loadHazardPins();
    }
}

document.getElementById('submit-btn').addEventListener('click', async () => {
    if (!window.geoHazardState.stampedBase64 || !window.geoHazardState.latitude) {
        showToast("Please capture a photo first and enable GPS!", true);
        return;
    }

    const payload = {
        category: document.getElementById('category').value,
        description: document.getElementById('description').value,
        latitude: parseFloat(window.geoHazardState.latitude),
        longitude: parseFloat(window.geoHazardState.longitude),
        address: window.geoHazardState.address,
        image_base64: window.geoHazardState.stampedBase64
    };

    try {
        const res = await fetch('/api/reports', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            showToast("Incident report filed successfully!");
            document.getElementById('preview-box').classList.add('hidden');
            document.getElementById('description').value = "";
            document.getElementById('retake-btn').click();
            setTimeout(() => switchTab('map'), 800);
        } else {
            showToast("Server rejected the submission.", true);
        }
    } catch (err) {
        showToast("Network transmission error: " + err.message, true);
    }
});

function initMap() {
    if (map) {
        setTimeout(() => map.invalidateSize(), 200);
        return;
    }

    const startLat = parseFloat(window.geoHazardState.latitude) || 11.2742;
    const startLon = parseFloat(window.geoHazardState.longitude) || 77.6070;

    map = L.map('map').setView([startLat, startLon], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap'
    }).addTo(map);
}

async function loadHazardPins() {
    try {
        const res = await fetch('/api/reports');
        const reports = await res.json();

        reports.forEach(report => {
            const marker = L.marker([report.latitude, report.longitude]).addTo(map);
            marker.bindPopup(`
                <div style="color:#0f172a; min-width:180px; font-family:sans-serif;">
                    <span style="font-weight:bold; color:#dc2626; font-size:13px;">${report.category}</span><br>
                    <small><b>Status:</b> ${report.status}</small>
                    <p style="margin:4px 0; font-size:12px; color:#334155;">${report.description || 'No remarks provided'}</p>
                    <img src="${report.image_path}" style="width:100%; border-radius:8px; margin-top:6px; border:1px solid #cbd5e1;">
                    <small style="display:block; color:#64748b; margin-top:4px; font-size:10px;">${report.created_at}</small>
                </div>
            `);
        });
    } catch (err) {
        console.error("Failed to load map pins:", err);
    }
}
