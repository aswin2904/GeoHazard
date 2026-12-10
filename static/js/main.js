let map;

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
        alert("Please capture a geo-tagged photo first and allow GPS location!");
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
            alert("✅ Hazard report submitted successfully!");
            document.getElementById('preview-box').classList.add('hidden');
            document.getElementById('description').value = "";
            document.getElementById('retake-btn').click();
            switchTab('map');
        } else {
            alert("Failed to submit report. Please try again.");
        }
    } catch (err) {
        alert("Network error: " + err.message);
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
                <div style="color:#0f172a; min-width:180px;">
                    <span style="font-weight:bold; color:#dc2626;">${report.category}</span><br>
                    <small><b>Status:</b> ${report.status}</small><br>
                    <p style="margin:4px 0; font-size:12px;">${report.description || 'No additional remarks'}</p>
                    <img src="${report.image_path}" style="width:100%; border-radius:6px; margin-top:6px; border:1px solid #cbd5e1;">
                    <small style="display:block; color:#64748b; margin-top:4px; font-size:10px;">${report.created_at}</small>
                </div>
            `);
        });
    } catch (err) {
        console.error("Failed to load map pins:", err);
    }
}
