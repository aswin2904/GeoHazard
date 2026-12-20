let map;
let markersLayer;
let miniMap;
let miniMarker;

function showToast(message, isError = false) {
    const toast = document.getElementById('toast');
    const toastIcon = document.getElementById('toast-icon');
    const toastMsg = document.getElementById('toast-message');
    if (!toast) return;

    toast.className = `fixed top-14 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl shadow-lg border text-xs font-semibold flex items-center gap-2 max-w-sm transition-all duration-300 ${
        isError ? 'toast-error' : 'toast-success'
    }`;
    toastIcon.innerText = isError ? '!' : '✓';
    toastMsg.innerText = message;

    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => {
        toast.classList.add('toast-hidden');
    }, 3600);
}

function updateStepBadges() {
    const gpsOk = window.geoHazardState && window.geoHazardState.latitude !== null;
    const photoOk = window.geoHazardState && Boolean(window.geoHazardState.stampedBase64);

    const s1 = document.getElementById('step-gps');
    const s2 = document.getElementById('step-photo');
    const s3 = document.getElementById('step-submit');

    if (s1) {
        s1.className = gpsOk
            ? 'flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-[#138808] border border-emerald-200'
            : 'flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200';
    }
    if (s2) {
        s2.className = photoOk
            ? 'flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-[#138808] border border-emerald-200'
            : 'flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#F5F5F7] text-[#6E6E73] border border-black/8';
    }
    if (s3) {
        s3.className = (gpsOk && photoOk)
            ? 'flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-[#0071E3] border border-blue-200'
            : 'flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#F5F5F7] text-[#6E6E73] border border-black/8';
    }
}

function updateMiniLocationMap(lat, lon) {
    const el = document.getElementById('mini-gps-map');
    if (!el || typeof L === 'undefined' || lat === null || lon === null) return;
    if (!miniMap) {
        miniMap = L.map('mini-gps-map', { zoomControl: false, attributionControl: false }).setView([lat, lon], 16);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(miniMap);
        miniMarker = L.circleMarker([lat, lon], {
            radius: 7,
            color: '#0071E3',
            fillColor: '#0071E3',
            fillOpacity: 0.9,
            weight: 2
        }).addTo(miniMap);
    } else {
        miniMap.setView([lat, lon], Math.max(miniMap.getZoom(), 15));
        miniMarker.setLatLng([lat, lon]);
        miniMap.invalidateSize();
    }
}

document.addEventListener('geohazard:gpsupdate', (e) => {
    updateStepBadges();
    if (e.detail && e.detail.latitude !== null && e.detail.longitude !== null) {
        updateMiniLocationMap(e.detail.latitude, e.detail.longitude);
    }
});

document.addEventListener('geohazard:captureupdate', updateStepBadges);

function switchTab(tabName) {
    const sections = {
        report: document.getElementById('report-section'),
        myreports: document.getElementById('myreports-section'),
        map: document.getElementById('map-section')
    };
    const tabs = {
        report: document.getElementById('tab-report'),
        myreports: document.getElementById('tab-myreports'),
        map: document.getElementById('tab-map')
    };

    Object.keys(sections).forEach(key => {
        if (!sections[key] || !tabs[key]) return;
        if (key === tabName) {
            sections[key].classList.remove('hidden');
            tabs[key].classList.add('active');
            tabs[key].classList.remove('text-[#6E6E73]');
        } else {
            sections[key].classList.add('hidden');
            tabs[key].classList.remove('active');
            tabs[key].classList.add('text-[#6E6E73]');
        }
    });

    if (tabName === 'map') {
        initMap();
        loadHazardPins();
    } else if (tabName === 'myreports') {
        loadMyReports();
    } else if (miniMap) {
        setTimeout(() => miniMap.invalidateSize(), 150);
    }
}

const MULTILINGUAL_CHIPS = {
    en: ["Road blocked", "Deep waterlogging", "Traffic halted", "Urgent repair needed"],
    hi: ["सड़क बंद है", "गहरा जलभराव", "यातायात रुका है", "तत्काल मरम्मत आवश्यक"],
    ta: ["சாலை அடைப்பு", "நீர் தேங்கியுள்ளது", "போக்குவரத்து பாதிப்பு", "அவசர சீரமைப்பு தேவை"],
    te: ["రహదారి మూసివేత", "నీరు నిలిచింది", "ట్రాఫిక్ నిలిచిపోయింది", "తక్షణ మరమ్మతు అవసరం"],
    mr: ["रस्ता बंद आहे", "पाणी साचले आहे", "वाहतूक ठप्प", "तातडीची दुरुस्ती हवी"],
    bn: ["রাস্তা বন্ধ", "জল জমেছে", "যানবাহন আটকে আছে", "জরুরি মেরামত প্রয়োজন"],
    kn: ["ರಸ್ತೆ ಬಂದ್ ಆಗಿದೆ", "ನೀರು ನಿಂತಿದೆ", "ಸಂಚಾರ ಸ್ಥಗಿತ", "ತುರ್ತು ದುರಸ್ತಿ ಅಗತ್ಯ"],
    ml: ["റോഡ് തടസ്സപ്പെട്ടു", "വെള്ളക്കെട്ടുണ്ട്", "ഗതാഗതം സ്തംഭിച്ചു", "അടിയന്തര അറ്റകുറ്റപ്പണി വേണം"],
    gu: ["રસ્તો બંધ છે", "પાણી ભરાયું છે", "ટ્રાફિક જામ", "તાત્કાલિક સમારકામ જરૂરી"],
    pa: ["ਸੜਕ ਬੰਦ ਹੈ", "ਪਾਣੀ ਭਰਿਆ ਹੈ", "ਆਵਾਜਾਈ ਰੁਕੀ ਹੈ", "ਤੁਰੰਤ ਮੁਰੰਮਤ ਲੋੜੀਂਦੀ ਹੈ"]
};

function toggleOtherCategory() {
    const sel = document.getElementById('category');
    const wrap = document.getElementById('other-category-wrap');
    const input = document.getElementById('other-category-input');
    if (!sel || !wrap) return;

    if (sel.value === 'Others') {
        wrap.classList.remove('hidden');
        if (input) input.focus();
    } else {
        wrap.classList.add('hidden');
    }
}

function renderMultilingualChips(lang) {
    const container = document.getElementById('multilingual-chips');
    const badge = document.getElementById('input-locale-badge');
    if (badge && window.geoI18n) {
        badge.textContent = window.geoI18n.SPEECH_LOCALES[lang] || 'en-IN';
    }
    if (!container) return;

    const phrases = MULTILINGUAL_CHIPS[lang] || MULTILINGUAL_CHIPS.en;
    container.innerHTML = '';
    phrases.forEach(phrase => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'btn-tactile text-[11px] px-2.5 py-1 rounded-full bg-[#F5F5F7] hover:bg-[#E8E8ED] text-[#1D1D1F] border border-black/8 transition';
        chip.textContent = '+ ' + phrase;
        chip.addEventListener('click', () => {
            const desc = document.getElementById('description');
            desc.value = desc.value.trim() ? `${desc.value.trim()}, ${phrase}` : phrase;
            desc.focus();
        });
        container.appendChild(chip);
    });
}

function startMultilingualVoice(targetId, btn) {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
        showToast("Voice input is not supported in this browser. Use Chrome or Edge.", true);
        return;
    }
    const lang = window.geoI18n ? window.geoI18n.getLang() : 'en';
    const locale = window.geoI18n ? (window.geoI18n.SPEECH_LOCALES[lang] || 'en-IN') : 'en-IN';
    const recognition = new SpeechRec();
    recognition.lang = locale;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    btn.classList.add('ring-2', 'ring-red-500');
    showToast(`Listening (${locale})...`);

    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        const target = document.getElementById(targetId);
        if (target) {
            target.value = target.value.trim() ? `${target.value.trim()} ${transcript}` : transcript;
        }
    };
    recognition.onerror = (e) => {
        showToast("Voice recognition error: " + e.error, true);
    };
    recognition.onend = () => {
        btn.classList.remove('ring-2', 'ring-red-500');
    };
    recognition.start();
}

document.addEventListener('geohazard:langchange', (e) => {
    renderMultilingualChips(e.detail.lang);
});

if (window.geoI18n) {
    renderMultilingualChips(window.geoI18n.getLang());
}

function verdictBadgeClass(verdict) {
    if (verdict === 'AI Verified' || verdict === 'Authentic') return 'bg-emerald-50 text-[#138808] border-emerald-200';
    if (verdict === 'Suspicious') return 'bg-amber-50 text-amber-700 border-amber-200';
    if (verdict === 'Likely Fake') return 'bg-red-50 text-red-700 border-red-200';
    return 'bg-slate-100 text-slate-600 border-slate-200';
}

function statusBadgeClass(status) {
    if (status === 'Resolved') return 'bg-emerald-50 text-[#138808] border-emerald-200';
    if (status === 'Verified') return 'bg-blue-50 text-[#0071E3] border-blue-200';
    if (status === 'In Progress') return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    if (status === 'Rejected') return 'bg-red-50 text-red-700 border-red-200';
    return 'bg-amber-50 text-amber-700 border-amber-200';
}

const submitBtn = document.getElementById('submit-btn');
if (submitBtn) {
    submitBtn.addEventListener('click', async () => {
        if (!window.geoHazardState.stampedBase64 || window.geoHazardState.captureSource !== 'live_camera') {
            showToast("Please capture a live camera photo first.", true);
            return;
        }
        if (window.geoHazardState.latitude === null || window.geoHazardState.longitude === null) {
            showToast("GPS location is required. Tap Retry GPS and wait for lock.", true);
            return;
        }

        const catSelect = document.getElementById('category').value;
        let finalCategory = catSelect;
        if (catSelect === 'Others') {
            const customCat = (document.getElementById('other-category-input').value || '').trim();
            if (!customCat) {
                showToast("Please specify the hazard type in the text box.", true);
                document.getElementById('other-category-input').focus();
                return;
            }
            finalCategory = `Others: ${customCat}`;
        }

        const originalText = submitBtn.innerText;
        submitBtn.disabled = true;
        submitBtn.innerText = 'Running AI Authenticity Check...';

        const payload = {
            category: finalCategory,
            description: document.getElementById('description').value,
            latitude: parseFloat(window.geoHazardState.latitude),
            longitude: parseFloat(window.geoHazardState.longitude),
            gps_accuracy: window.geoHazardState.accuracy,
            address: window.geoHazardState.address,
            image_base64: window.geoHazardState.stampedBase64,
            capture_source: 'live_camera'
        };

        try {
            const res = await fetch('/api/reports', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();

            if (res.ok && data.success) {
                const ai = data.ai_verification || {};
                showAiResultCard(data.report_id, ai);
                showToast(`Report #${data.report_id} filed • AI Score: ${ai.trust_score ?? '--'}/100`);

                document.getElementById('description').value = "";
                const otherIn = document.getElementById('other-category-input');
                if (otherIn) otherIn.value = "";
                document.getElementById('category').selectedIndex = 0;
                toggleOtherCategory();
                const retake = document.getElementById('retake-btn');
                if (retake) retake.click();
            } else {
                showToast(data.error || "Server rejected the submission.", true);
            }
        } catch (err) {
            showToast("Network transmission error: " + err.message, true);
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerText = originalText;
        }
    });
}

function showAiResultCard(reportId, ai) {
    const card = document.getElementById('ai-result-banner');
    if (!card) return;
    const score = ai.trust_score ?? 0;
    const verdict = ai.ai_verdict || 'Pending Check';
    const summary = ai.ai_summary || 'Automated authenticity check completed.';
    const severity = ai.severity || 'Medium';

    card.className = 'apple-card p-4 space-y-2 border-l-4 reveal ' + (
        score >= 80 ? 'border-l-[#138808]' : score >= 50 ? 'border-l-amber-500' : 'border-l-red-500'
    );
    card.innerHTML = `
        <div class="flex items-center justify-between gap-2">
            <div class="text-xs font-semibold text-[#1D1D1F]">Report #${reportId} — AI Authenticity Scan</div>
            <span class="px-2 py-0.5 text-[10px] font-bold rounded-full border ${verdictBadgeClass(verdict)}">${verdict}</span>
        </div>
        <div class="flex items-center gap-3">
            <div class="flex-1 h-2 rounded-full bg-black/8 overflow-hidden">
                <div class="h-full rounded-full ${score >= 80 ? 'bg-[#138808]' : score >= 50 ? 'bg-amber-500' : 'bg-red-500'}" style="width:${score}%"></div>
            </div>
            <span class="font-mono text-xs font-bold text-[#1D1D1F]">${score}/100</span>
        </div>
        <p class="text-[11px] text-[#6E6E73]"><b>Severity:</b> ${severity} • ${summary}</p>
        <div class="flex justify-end gap-2 pt-1">
            <button type="button" onclick="switchTab('myreports')" class="text-[11px] font-semibold text-[#0071E3] hover:underline">View My Reports →</button>
        </div>
    `;
    card.classList.remove('hidden');
}

async function loadMyReports() {
    const container = document.getElementById('myreports-list');
    if (!container) return;
    container.innerHTML = '<p class="text-xs text-[#6E6E73] text-center py-6">Loading your submitted reports...</p>';
    try {
        const res = await fetch('/api/reports?mine=1');
        const rows = await res.json();
        if (!rows.length) {
            container.innerHTML = '<div class="apple-card p-6 text-center text-xs text-[#6E6E73]">No reports filed yet. Capture a live photo to report a hazard.</div>';
            return;
        }
        container.innerHTML = rows.map(r => `
            <div class="apple-card p-4 flex gap-3.5 items-start">
                <img src="${r.image_path}" onerror="this.style.display='none'" class="w-20 h-20 object-cover rounded-xl border border-black/10 shrink-0 bg-[#F5F5F7]" alt="Proof">
                <div class="flex-1 min-w-0 space-y-1.5">
                    <div class="flex flex-wrap items-center justify-between gap-1.5">
                        <span class="text-xs font-semibold text-[#1D1D1F] truncate">#${r.id} • ${r.category}</span>
                        <span class="px-2 py-0.5 text-[10px] font-semibold rounded-full border ${statusBadgeClass(r.status)}">${r.status}</span>
                    </div>
                    <p class="text-[11px] text-[#6E6E73] truncate">${r.address || `${r.latitude}, ${r.longitude}`}</p>
                    <div class="flex flex-wrap items-center gap-1.5">
                        <span class="px-2 py-0.5 text-[10px] font-semibold rounded-full border ${verdictBadgeClass(r.ai_verdict)}">AI ${r.trust_score}/100 • ${r.ai_verdict}</span>
                        <span class="text-[10px] font-mono text-[#6E6E73]">${r.created_at || ''}</span>
                    </div>
                    ${r.resolution_note ? `<p class="text-[11px] bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-lg border border-emerald-200"><b>Field Update:</b> ${r.resolution_note}</p>` : ''}
                </div>
            </div>
        `).join('');
    } catch (err) {
        container.innerHTML = '<div class="apple-card p-6 text-center text-xs text-red-600">Failed to load your reports.</div>';
    }
}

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
    markersLayer = L.layerGroup().addTo(map);
}

async function loadHazardPins() {
    try {
        const res = await fetch('/api/reports');
        const reports = await res.json();

        if (markersLayer) {
            markersLayer.clearLayers();
        }

        const bounds = [];
        reports.forEach(report => {
            const color = report.status === 'Resolved' ? '#138808' :
                          report.status === 'Verified' ? '#0071E3' :
                          report.status === 'In Progress' ? '#4F46E5' :
                          report.status === 'Rejected' ? '#DC2626' : '#D97706';
            const lat = parseFloat(report.latitude);
            const lon = parseFloat(report.longitude);
            if (isNaN(lat) || isNaN(lon)) return;
            bounds.push([lat, lon]);

            L.circle([lat, lon], {
                color: color,
                fillColor: color,
                fillOpacity: 0.14,
                radius: 140
            }).addTo(markersLayer);

            const marker = L.marker([lat, lon]).addTo(markersLayer);
            marker.bindPopup(`
                <div style="color:#1D1D1F; min-width:210px; font-family:-apple-system,Inter,sans-serif;">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                        <span style="font-weight:700; color:#0B1F3A; font-size:13px;">${report.category}</span>
                        <span style="font-size:10px; font-weight:700; padding:2px 6px; border-radius:999px; background:#F3F4F6;">${report.status}</span>
                    </div>
                    <small style="color:#6E6E73; display:block; margin-top:2px;">@${report.reported_by || 'citizen'} • AI ${report.trust_score ?? '--'}/100 (${report.ai_verdict || 'Pending'})</small>
                    <p style="margin:5px 0; font-size:12px; color:#374151;">${report.description || 'No remarks provided'}</p>
                    <img src="${report.image_path}" onerror="this.style.display='none'" style="width:100%; max-height:140px; object-fit:cover; border-radius:8px; margin-top:6px; border:1px solid #E5E7EB;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-top:6px;">
                        <small style="color:#6E6E73; font-size:10px;">${report.created_at || ''}</small>
                        <a href="https://www.google.com/maps?q=${lat},${lon}" target="_blank" style="font-size:10px; color:#0071E3; font-weight:600; text-decoration:none;">Open Maps ↗</a>
                    </div>
                </div>
            `);
        });

        if (map && bounds.length > 0) {
            map.fitBounds(bounds, { padding: [32, 32], maxZoom: 15 });
        }
    } catch (err) {
        console.error("Failed to load map pins:", err);
    }
}

updateStepBadges();
