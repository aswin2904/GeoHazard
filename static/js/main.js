let map;
let markersLayer;

function showToast(message, isError = false) {
    const toast = document.getElementById('toast');
    const toastIcon = document.getElementById('toast-icon');
    const toastMsg = document.getElementById('toast-message');

    toast.className = `fixed top-14 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl shadow-lg border text-xs font-semibold flex items-center gap-2 max-w-xs transition-all duration-300 ${
        isError ? 'toast-error' : 'toast-success'
    }`;
    toastIcon.innerText = isError ? '!' : '✓';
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
        mapSection.classList.add('hidden');
        reportSection.classList.remove('hidden');
        tabReport.classList.add('active');
        tabReport.classList.remove('text-[#6E6E73]');
        tabMap.classList.remove('active');
        tabMap.classList.add('text-[#6E6E73]');
    } else {
        reportSection.classList.add('hidden');
        mapSection.classList.remove('hidden');
        tabMap.classList.add('active');
        tabMap.classList.remove('text-[#6E6E73]');
        tabReport.classList.remove('active');
        tabReport.classList.add('text-[#6E6E73]');

        initMap();
        loadHazardPins();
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

document.getElementById('submit-btn').addEventListener('click', async () => {
    if (!window.geoHazardState.stampedBase64 || !window.geoHazardState.latitude) {
        showToast("Please capture a photo first and enable GPS.", true);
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

    const submitBtn = document.getElementById('submit-btn');
    const originalText = submitBtn.innerText;
    submitBtn.disabled = true;
    submitBtn.innerText = 'Submitting...';

    const payload = {
        category: finalCategory,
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
            showToast("Incident report filed.");
            document.getElementById('preview-box').classList.add('hidden');
            document.getElementById('description').value = "";
            const otherIn = document.getElementById('other-category-input');
            if (otherIn) otherIn.value = "";
            document.getElementById('category').selectedIndex = 0;
            toggleOtherCategory();
            document.getElementById('retake-btn').click();
            setTimeout(() => switchTab('map'), 700);
        } else {
            showToast("Server rejected the submission.", true);
        }
    } catch (err) {
        showToast("Network transmission error: " + err.message, true);
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerText = originalText;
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
    markersLayer = L.layerGroup().addTo(map);
}

async function loadHazardPins() {
    try {
        const res = await fetch('/api/reports');
        const reports = await res.json();

        if (markersLayer) {
            markersLayer.clearLayers();
        }

        reports.forEach(report => {
            const color = report.status === 'Resolved' ? '#138808' : (report.status === 'Verified' ? '#0071E3' : '#D97706');
            L.circle([report.latitude, report.longitude], {
                color: color,
                fillColor: color,
                fillOpacity: 0.14,
                radius: 160
            }).addTo(markersLayer);

            const marker = L.marker([report.latitude, report.longitude]).addTo(markersLayer);
            marker.bindPopup(`
                <div style="color:#1D1D1F; min-width:190px; font-family:-apple-system,Inter,sans-serif;">
                    <span style="font-weight:700; color:#0B1F3A; font-size:13px;">${report.category}</span><br>
                    <small style="color:#6E6E73;"><b>Status:</b> ${report.status} • ${report.reporter_full_name ? report.reporter_full_name + ' (' : ''}@${report.reported_by || 'citizen'}${report.reporter_full_name ? ')' : ''}</small>
                    <p style="margin:4px 0; font-size:12px; color:#374151;">${report.description || 'No remarks provided'}</p>
                    <img src="${report.image_path}" style="width:100%; border-radius:8px; margin-top:6px; border:1px solid #E5E7EB;">
                    <small style="display:block; color:#6E6E73; margin-top:4px; font-size:10px;">${report.created_at}</small>
                </div>
            `);
        });
    } catch (err) {
        console.error("Failed to load map pins:", err);
    }
}
