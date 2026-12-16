(function () {
    const LANGUAGES = {
        en: "English",
        hi: "हिन्दी (Hindi)",
        ta: "தமிழ் (Tamil)",
        te: "తెలుగు (Telugu)",
        mr: "मराठी (Marathi)",
        bn: "বাংলা (Bengali)",
        kn: "ಕನ್ನಡ (Kannada)",
        ml: "മലയാളം (Malayalam)",
        gu: "ગુજરાતી (Gujarati)",
        pa: "ਪੰਜਾਬੀ (Punjabi)"
    };

    const TRANSLATIONS = {
        en: {
            govt_banner: "Government of India • National GeoHazard Telemetry Portal",
            skip_main: "Skip to main content",
            portal_title: "GeoHazard",
            portal_subtitle: "National Infrastructure & Civic Telemetry",
            citizen_portal: "Citizen Portal",
            admin_portal: "Authority Portal",
            sign_in: "Sign In",
            create_account: "Register",
            username: "Username",
            password: "Password",
            full_name: "Full Name",
            sign_in_btn: "Sign In",
            register_btn: "Create Citizen Account",
            admin_login_link: "Authority Sign In",
            citizen_login_link: "Citizen Sign In",
            admin_heading: "Authority Verification",
            admin_subheading: "Disaster Response & Database Management Terminal",
            admin_id: "Officer ID / Username",
            admin_passkey: "Security Passkey",
            admin_signin_btn: "Authenticate & Enter",
            citizen_heading: "Citizen Sign In",
            citizen_subheading: "Report road, drainage, and structural hazards with verified GPS proof",
            demo_fill: "Use Demo Credentials",
            tab_report: "Report Incident",
            tab_map: "Hazard Map",
            live_telemetry: "Live GPS Telemetry",
            capture_btn: "Capture Watermarked Photo",
            retake_btn: "Retake Photo",
            proof_label: "Verified Watermark Proof",
            category_label: "Hazard Classification",
            remarks_label: "Field Remarks",
            remarks_placeholder: "Describe severity, traffic impact, or landmarks...",
            submit_btn: "Submit Official Ticket",
            map_heading: "Active Hazard Registry",
            refresh_btn: "Refresh",
            logout_btn: "Sign Out",
            stat_total: "Total Reports",
            stat_pending: "Pending Review",
            stat_verified: "Verified",
            stat_resolved: "Resolved",
            nav_tickets: "Incident Tickets",
            nav_users: "Users & Roles",
            nav_database: "Database Explorer",
            filter_all: "All Statuses",
            filter_pending: "Pending",
            filter_verified: "Verified",
            filter_resolved: "Resolved",
            col_id: "Ticket ID",
            col_proof: "Evidence",
            col_category: "Classification",
            col_reporter: "Reported By",
            col_location: "Coordinates & Address",
            col_time: "Timestamp",
            col_status: "Status",
            col_action: "Action",
            db_backup: "Download Backup (.db)",
            sql_console: "SQL Query Console",
            sql_execute: "Run Query",
            table_browser: "Table Inspector"
        },
        hi: {
            govt_banner: "भारत सरकार • राष्ट्रीय भू-आपदा टेलीमेट्री पोर्टल",
            skip_main: "मुख्य सामग्री पर जाएं",
            portal_title: "जियोहैज़र्ड",
            portal_subtitle: "राष्ट्रीय बुनियादी ढांचा एवं नागरिक टेलीमेट्री",
            citizen_portal: "नागरिक पोर्टल",
            admin_portal: "प्राधिकरण पोर्टल",
            sign_in: "लॉग इन",
            create_account: "पंजीकरण",
            username: "उपयोगकर्ता नाम",
            password: "पासवर्ड",
            full_name: "पूरा नाम",
            sign_in_btn: "साइन इन करें",
            register_btn: "नागरिक खाता बनाएं",
            admin_login_link: "अधिकारी लॉग इन",
            citizen_login_link: "नागरिक लॉग इन",
            admin_heading: "प्राधिकरण सत्यापन",
            admin_subheading: "आपदा प्रतिक्रिया और डेटाबेस प्रबंधन टर्मिनल",
            admin_id: "अधिकारी आईडी",
            admin_passkey: "सुरक्षा पासकी",
            admin_signin_btn: "सत्यापित करें और प्रवेश करें",
            citizen_heading: "नागरिक लॉग इन",
            citizen_subheading: "सत्यापित जीपीएस प्रमाण के साथ सड़क और संरचनात्मक खतरों की रिपोर्ट करें",
            demo_fill: "डेमो विवरण भरें",
            tab_report: "घटना दर्ज करें",
            tab_map: "आपदा मानचित्र",
            live_telemetry: "लाइव जीपीएस टेलीमेट्री",
            capture_btn: "वॉटरमार्क फ़ोटो खींचें",
            retake_btn: "पुनः प्रयास करें",
            proof_label: "सत्यापित वॉटरमार्क प्रमाण",
            category_label: "खतरे की श्रेणी",
            remarks_label: "क्षेत्रीय टिप्पणी",
            remarks_placeholder: "गंभीरता, यातायात प्रभाव या पास के स्थान का विवरण दें...",
            submit_btn: "आधिकारिक टिकट जमा करें",
            map_heading: "सक्रिय खतरा रजिस्ट्री",
            refresh_btn: "रीफ्रेश करें",
            logout_btn: "लॉग आउट",
            stat_total: "कुल रिपोर्ट",
            stat_pending: "समीक्षा लंबित",
            stat_verified: "सत्यापित",
            stat_resolved: "समाधान हो गया",
            nav_tickets: "घटना टिकट",
            nav_users: "उपयोगकर्ता एवं भूमिकाएं",
            nav_database: "डेटाबेस एक्सप्लोरर",
            filter_all: "सभी स्थितियां",
            filter_pending: "लंबित",
            filter_verified: "सत्यापित",
            filter_resolved: "हल किया गया",
            col_id: "टिकट आईडी",
            col_proof: "साक्ष्य",
            col_category: "वर्गीकरण",
            col_reporter: "रिपोर्टर",
            col_location: "स्थान और पता",
            col_time: "समय",
            col_status: "स्थिति",
            col_action: "कार्रवाई",
            db_backup: "बैकअप डाउनलोड (.db)",
            sql_console: "SQL क्वेरी कंसोल",
            sql_execute: "क्वेरी चलाएं",
            table_browser: "तालिका निरीक्षक"
        },
        ta: {
            govt_banner: "இந்திய அரசு • தேசிய புவி-இடர் தொலைநிலை தளம்",
            skip_main: "முதன்மை உள்ளடக்கத்திற்குச் செல்லவும்",
            portal_title: "ஜியோஹசார்ட்",
            portal_subtitle: "தேசிய உள்கட்டமைப்பு மற்றும் குடிமக்கள் தகவல் தளம்",
            citizen_portal: "குடிமக்கள் தளம்",
            admin_portal: "அதிகாரிகள் தளம்",
            sign_in: "உள்நுழைக",
            create_account: "பதிவு செய்க",
            username: "பயனர் பெயர்",
            password: "கடவுச்சொல்",
            full_name: "முழுப் பெயர்",
            sign_in_btn: "உள்நுழைக",
            register_btn: "குடிமக்கள் கணக்கை உருவாக்கு",
            admin_login_link: "அதிகாரி உள்நுழைவு",
            citizen_login_link: "குடிமக்கள் உள்நுழைவு",
            admin_heading: "அதிகாரப்பூர்வ சரிபார்ப்பு",
            admin_subheading: "பேரிடர் மேலாண்மை மற்றும் தரவுத்தள கட்டுப்பாட்டு மையம்",
            admin_id: "அதிகாரி ஐடி",
            admin_passkey: "பாதுகாப்பு கடவுச்சொல்",
            admin_signin_btn: "சரிபார்த்து உள்ளே செல்லவும்",
            citizen_heading: "குடிமக்கள் உள்நுழைவு",
            citizen_subheading: "சரிபார்க்கப்பட்ட GPS ஆதாரத்துடன் சாலை மற்றும் கட்டிட இடர்களைப் புகாரளிக்கவும்",
            demo_fill: "மாதிரி விவரங்களை நிரப்புக",
            tab_report: "புகார் பதிவு",
            tab_map: "இடர் வரைபடம்",
            live_telemetry: "நேரலை GPS",
            capture_btn: "புகைப்படம் எடுக்கவும்",
            retake_btn: "மீண்டும் எடுக்கவும்",
            proof_label: "சரிபார்க்கப்பட்ட சான்று",
            category_label: "இடர் வகை",
            remarks_label: "களக் குறிப்புகள்",
            remarks_placeholder: "பாதிப்பு மற்றும் போக்குவரத்து விவரங்களை உள்ளிடவும்...",
            submit_btn: "அதிகாரப்பூர்வ புகாரை சமர்ப்பி",
            map_heading: "செயலில் உள்ள இடர் வரைபடம்",
            refresh_btn: "புதுப்பி",
            logout_btn: "வெளியேறு",
            stat_total: "மொத்த புகார்கள்",
            stat_pending: "நிலுவையில்",
            stat_verified: "சரிபார்க்கப்பட்டது",
            stat_resolved: "தீர்க்கப்பட்டது",
            nav_tickets: "புகார் பட்டியல்",
            nav_users: "பயனர்கள்",
            nav_database: "தரவுத்தளம்",
            filter_all: "அனைத்தும்",
            filter_pending: "நிலுவை",
            filter_verified: "சரிபார்த்தது",
            filter_resolved: "தீர்ந்தது",
            col_id: "எண்",
            col_proof: "ஆதாரம்",
            col_category: "வகை",
            col_reporter: "புகார்தாரர்",
            col_location: "இடம்",
            col_time: "நேரம்",
            col_status: "நிலை",
            col_action: "நடவடிக்கை",
            db_backup: "காப்பு நகல் (.db)",
            sql_console: "SQL முனையம்",
            sql_execute: "இயக்கு",
            table_browser: "அட்டவணை பார்வை"
        },
        te: {
            govt_banner: "భారత ప్రభుత్వం • జాతీయ భూ-విపత్తు టెలిమెట్రీ పోర్టల్",
            skip_main: "ప్రధాన విషయానికి వెళ్ళండి",
            portal_title: "జియోహజార్డ్",
            portal_subtitle: "జాతీయ మౌలిక సదుపాయాల & పౌర టెలిమెట్రీ",
            citizen_portal: "పౌర పోర్టల్",
            admin_portal: "అధికార పోర్టల్",
            sign_in: "సైన్ ఇన్",
            create_account: "నమోదు",
            username: "వినియోగదారు పేరు",
            password: "పాస్‌వర్డ్",
            full_name: "పూర్తి పేరు",
            sign_in_btn: "సైన్ ఇన్ చేయండి",
            register_btn: "పౌర ఖాతాను సృష్టించండి",
            admin_login_link: "అధికారి లాగిన్",
            citizen_login_link: "పౌర లాగిన్",
            admin_heading: "అధికార ధృవీకరణ",
            admin_subheading: "విపత్తు స్పందన & డేటాబేస్ నిర్వహణ టెర్మినల్",
            admin_id: "అధికారి ఐడి",
            admin_passkey: "భద్రతా పాస్‌కీ",
            admin_signin_btn: "ధృవీకరించి ప్రవేశించండి",
            citizen_heading: "పౌర సైన్ ఇన్",
            citizen_subheading: "ధృవీకరించబడిన GPS రుజువుతో రహదారి మరియు నిర్మాణ ప్రమాదాలను నివేదించండి",
            demo_fill: "డెమో వివరాలు నింపండి",
            tab_report: "ఫిర్యాదు నమోదు",
            tab_map: "ప్రమాద పటం",
            live_telemetry: "లైవ్ GPS టెలిమెట్రీ",
            capture_btn: "వాటర్‌మార్క్ ఫోటో తీయండి",
            retake_btn: "మళ్ళీ తీయండి",
            proof_label: "ధృవీకరించిన ఫోటో రుజువు",
            category_label: "ప్రమాద వర్గం",
            remarks_label: "క్షేత్ర వ్యాఖ్యలు",
            remarks_placeholder: "తీవ్రత మరియు ట్రాఫిక్ ప్రభావాన్ని వివరించండి...",
            submit_btn: "అధికారిక టికెట్ సమర్పించండి",
            map_heading: "క్రియాశీల ప్రమాద రిజిస్ట్రీ",
            refresh_btn: "రిఫ్రెష్",
            logout_btn: "సైన్ అవుట్",
            stat_total: "మొత్తం నివేదికలు",
            stat_pending: "పెండింగ్‌లో ఉంది",
            stat_verified: "ధృవీకరించబడింది",
            stat_resolved: "పరిష్కరించబడింది",
            nav_tickets: "టికెట్లు",
            nav_users: "వినియోగదారులు",
            nav_database: "డేటాబేస్",
            filter_all: "అన్నీ",
            filter_pending: "పెండింగ్",
            filter_verified: "ధృవీకరించినవి",
            filter_resolved: "పరిష్కరించినవి",
            col_id: "టికెట్ ఐడి",
            col_proof: "సాక్ష్యం",
            col_category: "వర్గం",
            col_reporter: "నివేదించినవారు",
            col_location: "స్థానం",
            col_time: "సమయం",
            col_status: "స్థితి",
            col_action: "చర్య",
            db_backup: "బ్యాకప్ (.db)",
            sql_console: "SQL కన్సోల్",
            sql_execute: "అమలు చేయండి",
            table_browser: "టేబుల్ వీక్షణ"
        },
        mr: {
            govt_banner: "भारत सरकार • राष्ट्रीय भू-आपत्ती टेलीमेट्री पोर्टल",
            skip_main: "मुख्य मजकुरावर जा",
            portal_title: "जिओहॅझार्ड",
            portal_subtitle: "राष्ट्रीय पायाभूत सुविधा व नागरी टेलीमेट्री",
            citizen_portal: "नागरी पोर्टल",
            admin_portal: "प्राधिकरण पोर्टल",
            sign_in: "साइन इन",
            create_account: "नोंदणी",
            username: "वापरकर्ता नाव",
            password: "पासवर्ड",
            full_name: "पूर्ण नाव",
            sign_in_btn: "साइन इन करा",
            register_btn: "नागरी खाते तयार करा",
            admin_login_link: "अधिकारी लॉगिन",
            citizen_login_link: "नागरी लॉगिन",
            admin_heading: "प्राधिकरण पडताळणी",
            admin_subheading: "आपत्ती प्रतिसाद आणि डेटाबेस व्यवस्थापन टर्मिनल",
            admin_id: "अधिकारी आयडी",
            admin_passkey: "सुरक्षा पासकी",
            admin_signin_btn: "पडताळणी करून प्रवेश करा",
            citizen_heading: "नागरी लॉगिन",
            citizen_subheading: "पडताळलेल्या GPS पुराव्यासह रस्ते व बांधकाम धोक्यांची तक्रार नोंदवा",
            demo_fill: "डेमो माहिती भरा",
            tab_report: "तक्रार नोंदवा",
            tab_map: "धोका नकाशा",
            live_telemetry: "थेट GPS टेलीमेट्री",
            capture_btn: "वॉटरमार्क फोटो काढा",
            retake_btn: "पुन्हा काढा",
            proof_label: "पडताळलेला पुरावा",
            category_label: "धोक्याचा प्रकार",
            remarks_label: "क्षेत्रीय शेरा",
            remarks_placeholder: "तीव्रता आणि वाहतूक परिणामाचे वर्णन करा...",
            submit_btn: "अधिकृत तिकीट सबमिट करा",
            map_heading: "सक्रिय धोका नोंदणी",
            refresh_btn: "रिफ्रेश",
            logout_btn: "बाहेर पडा",
            stat_total: "एकूण तक्रारी",
            stat_pending: "प्रलंबित",
            stat_verified: "पडताळलेले",
            stat_resolved: "निराकरण झाले",
            nav_tickets: "घटना तिकिटे",
            nav_users: "वापरकर्ते",
            nav_database: "डेटाबेस",
            filter_all: "सर्व स्थिती",
            filter_pending: "प्रलंबित",
            filter_verified: "पडताळलेले",
            filter_resolved: "सोडवलेले",
            col_id: "आयडी",
            col_proof: "पुरावा",
            col_category: "प्रकार",
            col_reporter: "तक्रारदार",
            col_location: "ठिकाण",
            col_time: "वेळ",
            col_status: "स्थिती",
            col_action: "कारवाई",
            db_backup: "बॅकअप (.db)",
            sql_console: "SQL कन्सोल",
            sql_execute: "चालवा",
            table_browser: "तक्ता निरीक्षक"
        },
        bn: {
            govt_banner: "ভারত সরকার • জাতীয় ভূ-বিপর্যয় টেলিমেট্রি পোর্টাল",
            skip_main: "মূল বিষয়বস্তুতে যান",
            portal_title: "জিওহ্যাজার্ড",
            portal_subtitle: "জাতীয় পরিকাঠামো ও নাগরিক টেলিমেট্রি",
            citizen_portal: "নাগরিক পোর্টাল",
            admin_portal: "কর্তৃপক্ষ পোর্টাল",
            sign_in: "সাইন ইন",
            create_account: "নিবন্ধন",
            username: "ব্যবহারকারীর নাম",
            password: "পাসওয়ার্ড",
            full_name: "পুরো নাম",
            sign_in_btn: "সাইন ইন করুন",
            register_btn: "নাগরিক অ্যাকাউন্ট তৈরি করুন",
            admin_login_link: "অফিসার লগইন",
            citizen_login_link: "নাগরিক লগইন",
            admin_heading: "কর্তৃপক্ষ যাচাইকরণ",
            admin_subheading: "বিপর্যয় মোকাবিলা ও ডেটাবেস নিয়ন্ত্রণ কেন্দ্র",
            admin_id: "অফিসার আইডি",
            admin_passkey: "সুরক্ষা পাসকি",
            admin_signin_btn: "যাচাই করে প্রবেশ করুন",
            citizen_heading: "নাগরিক লগইন",
            citizen_subheading: "যাচাইকৃত GPS প্রমাণসহ রাস্তা ও পরিকাঠামোগত বিপদের রিপোর্ট করুন",
            demo_fill: "ডেমো তথ্য পূরণ করুন",
            tab_report: "রিপোর্ট করুন",
            tab_map: "বিপদ মানচিত্র",
            live_telemetry: "লাইভ GPS",
            capture_btn: "ওয়াটারমার্ক ছবি তুলুন",
            retake_btn: "আবার তুলুন",
            proof_label: "যাচাইকৃত প্রমাণ",
            category_label: "বিপদের ধরন",
            remarks_label: "মন্তব্য",
            remarks_placeholder: "তীব্রতা ও যানবাহন চলাচলের প্রভাব লিখুন...",
            submit_btn: "অফিসিয়াল টিকিট জমা দিন",
            map_heading: "সক্রিয় বিপদ তালিকা",
            refresh_btn: "রিফ্রেশ",
            logout_btn: "লগ আউট",
            stat_total: "মোট রিপোর্ট",
            stat_pending: "অপেক্ষমান",
            stat_verified: "যাচাইকৃত",
            stat_resolved: "সমাধান হয়েছে",
            nav_tickets: "ঘটনার টিকিট",
            nav_users: "ব্যবহারকারী",
            nav_database: "ডেটাবেস",
            filter_all: "সব অবস্থা",
            filter_pending: "অপেক্ষমান",
            filter_verified: "যাচাইকৃত",
            filter_resolved: "সমাধান",
            col_id: "আইডি",
            col_proof: "প্রমাণ",
            col_category: "শ্রেণী",
            col_reporter: "রিপোর্টার",
            col_location: "অবস্থান",
            col_time: "সময়",
            col_status: "অবস্থা",
            col_action: "পদক্ষেপ",
            db_backup: "ব্যাকআপ (.db)",
            sql_console: "SQL কনসোল",
            sql_execute: "চালান",
            table_browser: "টেবিল ব্রাউজার"
        },
        kn: {
            govt_banner: "ಭಾರತ ಸರ್ಕಾರ • ರಾಷ್ಟ್ರೀಯ ಭೂ-ವಿಪತ್ತು ಟೆಲಿಮೆಟ್ರಿ ಪೋರ್ಟಲ್",
            skip_main: "ಮುಖ್ಯ ವಿಷಯಕ್ಕೆ ತೆರಳಿ",
            portal_title: "ಜಿಯೋಹಜಾರ್ಡ್",
            portal_subtitle: "ರಾಷ್ಟ್ರೀಯ ಮೂಲಸೌಕರ್ಯ ಮತ್ತು ನಾಗರಿಕ ಟೆಲಿಮೆಟ್ರಿ",
            citizen_portal: "ನಾಗರಿಕ ಪೋರ್ಟಲ್",
            admin_portal: "ಅಧಿಕಾರ ಪೋರ್ಟಲ್",
            sign_in: "ಸೈನ್ ಇನ್",
            create_account: "ನೋಂದಣಿ",
            username: "ಬಳಕೆದಾರ ಹೆಸರು",
            password: "ಪಾಸ್‌ವರ್ಡ್",
            full_name: "ಪೂರ್ಣ ಹೆಸರು",
            sign_in_btn: "ಸೈನ್ ಇನ್ ಮಾಡಿ",
            register_btn: "ನಾಗರಿಕ ಖಾತೆ ರಚಿಸಿ",
            admin_login_link: "ಅಧಿಕಾರಿ ಲಾಗಿನ್",
            citizen_login_link: "ನಾಗರಿಕ ಲಾಗಿನ್",
            admin_heading: "ಅಧಿಕಾರ ಪರಿಶೀಲನೆ",
            admin_subheading: "ವಿಪತ್ತು ನಿರ್ವಹಣೆ ಮತ್ತು ಡೇಟಾಬೇಸ್ ಟರ್ಮಿನಲ್",
            admin_id: "ಅಧಿಕಾರಿ ಐಡಿ",
            admin_passkey: "ಭದ್ರತಾ ಪಾಸ್‌ಕೀ",
            admin_signin_btn: "ದೃಢೀಕರಿಸಿ ಪ್ರವೇಶಿಸಿ",
            citizen_heading: "ನಾಗರಿಕ ಸೈನ್ ಇನ್",
            citizen_subheading: "ದೃಢೀಕೃತ GPS ಪುರಾವೆಯೊಂದಿಗೆ ರಸ್ತೆ ಮತ್ತು ಕಟ್ಟಡ ಅಪಾಯಗಳನ್ನು ವರದಿ ಮಾಡಿ",
            demo_fill: "ಡೆಮೊ ವಿವರ ತುಂಬಿ",
            tab_report: "ವರದಿ ಮಾಡಿ",
            tab_map: "ಅಪಾಯದ ನಕ್ಷೆ",
            live_telemetry: "ಲೈವ್ GPS",
            capture_btn: "ಫೋಟೋ ತೆಗೆಯಿರಿ",
            retake_btn: "ಮತ್ತೆ ತೆಗೆಯಿರಿ",
            proof_label: "ದೃಢೀಕೃತ ಪುರಾವೆ",
            category_label: "ಅಪಾಯದ ವರ್ಗ",
            remarks_label: "ಟಿಪ್ಪಣಿಗಳು",
            remarks_placeholder: "ತೀವ್ರತೆ ಮತ್ತು ಸಂಚಾರ ಪರಿಣಾಮವನ್ನು ವಿವರಿಸಿ...",
            submit_btn: "ಅಧಿಕೃತ ಟಿಕೆಟ್ ಸಲ್ಲಿಸಿ",
            map_heading: "ಸಕ್ರಿಯ ಅಪಾಯ ನೋಂದಣಿ",
            refresh_btn: "ರಿಫ್ರೆಶ್",
            logout_btn: "ಸೈನ್ ಔಟ್",
            stat_total: "ಒಟ್ಟು ವರದಿಗಳು",
            stat_pending: "ಬಾಕಿ ಇದೆ",
            stat_verified: "ಪರಿಶೀಲಿಸಲಾಗಿದೆ",
            stat_resolved: "ಪರಿಹರಿಸಲಾಗಿದೆ",
            nav_tickets: "ಟಿಕೆಟ್‌ಗಳು",
            nav_users: "ಬಳಕೆದಾರರು",
            nav_database: "ಡೇಟಾಬೇಸ್",
            filter_all: "ಎಲ್ಲಾ",
            filter_pending: "ಬಾಕಿ",
            filter_verified: "ಪರಿಶೀಲಿತ",
            filter_resolved: "ಪರಿಹರಿಸಿದ",
            col_id: "ಐಡಿ",
            col_proof: "ಪುರಾವೆ",
            col_category: "ವರ್ಗ",
            col_reporter: "ವರದಿಗಾರ",
            col_location: "ಸ್ಥಳ",
            col_time: "ಸಮಯ",
            col_status: "ಸ್ಥಿತಿ",
            col_action: "ಕ್ರಮ",
            db_backup: "ಬ್ಯಾಕಪ್ (.db)",
            sql_console: "SQL ಕನ್ಸೋಲ್",
            sql_execute: "ರನ್ ಮಾಡಿ",
            table_browser: "ಟೇಬಲ್ ವೀಕ್ಷಣೆ"
        },
        ml: {
            govt_banner: "ഭാരത സർക്കാർ • ദേശീയ ഭൂ-ദുരന്ത ടെലിമെട്രി പോർട്ടൽ",
            skip_main: "പ്രധാന ഉള്ളടക്കത്തിലേക്ക് പോകുക",
            portal_title: "ജിയോഹസാർഡ്",
            portal_subtitle: "ദേശീയ അടിസ്ഥാന സൗകര്യ & പൗര ടെലിമെട്രി",
            citizen_portal: "പൗര പോർട്ടൽ",
            admin_portal: "അധികാര പോർട്ടൽ",
            sign_in: "സൈൻ ഇൻ",
            create_account: "രജിസ്റ്റർ",
            username: "ഉപയോക്തൃനാമം",
            password: "പാസ്‌വേഡ്",
            full_name: "പൂർണ്ണ നാമം",
            sign_in_btn: "സൈൻ ഇൻ ചെയ്യുക",
            register_btn: "പൗര അക്കൗണ്ട് തുറക്കുക",
            admin_login_link: "ഉദ്യോഗസ്ഥ ലോഗിൻ",
            citizen_login_link: "പൗര ലോഗിൻ",
            admin_heading: "അധികാര പരിശോധന",
            admin_subheading: "ദുരന്തനിവാരണ & ഡാറ്റാബേസ് നിയന്ത്രണ കേന്ദ്രം",
            admin_id: "ഉദ്യോഗസ്ഥ ഐഡി",
            admin_passkey: "സുരക്ഷാ പാസ്‌കീ",
            admin_signin_btn: "പരിശോധിച്ച് പ്രവേശിക്കുക",
            citizen_heading: "പൗര സൈൻ ഇൻ",
            citizen_subheading: "സാക്ഷ്യപ്പെടുത്തിയ GPS തെളിവോടെ റോഡ് അപകടങ്ങൾ റിപ്പോർട്ട് ചെയ്യുക",
            demo_fill: "ഡെമോ വിവരങ്ങൾ നിറയ്ക്കുക",
            tab_report: "റിപ്പോർട്ട് ചെയ്യുക",
            tab_map: "അപകട ഭൂപടം",
            live_telemetry: "തത്സമയ GPS",
            capture_btn: "ഫോട്ടോ എടുക്കുക",
            retake_btn: "വീണ്ടും എടുക്കുക",
            proof_label: "സാക്ഷ്യപ്പെടുത്തിയ തെളിവ്",
            category_label: "അപകട വിഭാഗം",
            remarks_label: "കുറിപ്പുകൾ",
            remarks_placeholder: "തീവ്രതയും ഗതാഗത തടസ്സവും രേഖപ്പെടുത്തുക...",
            submit_btn: "ഔദ്യോഗിക ടിക്കറ്റ് സമർപ്പിക്കുക",
            map_heading: "സജീവ അപകട രജിസ്ട്രി",
            refresh_btn: "പുതുക്കുക",
            logout_btn: "സൈൻ ഔട്ട്",
            stat_total: "ആകെ റിപ്പോർട്ടുകൾ",
            stat_pending: "തീരുമാനമാകാനുള്ളവ",
            stat_verified: "സ്ഥിരീകരിച്ചവ",
            stat_resolved: "പരിഹരിച്ചവ",
            nav_tickets: "ടിക്കറ്റുകൾ",
            nav_users: "ഉപയോക്താക്കൾ",
            nav_database: "ഡാറ്റാബേസ്",
            filter_all: "എല്ലാം",
            filter_pending: "ബാക്കിയുള്ളവ",
            filter_verified: "സ്ഥിരീകരിച്ചത്",
            filter_resolved: "പരിഹരിച്ചത്",
            col_id: "ഐഡി",
            col_proof: "തെളിവ്",
            col_category: "വിഭാഗം",
            col_reporter: "റിപ്പോർട്ടർ",
            col_location: "സ്ഥലം",
            col_time: "സമയം",
            col_status: "നില",
            col_action: "നടപടി",
            db_backup: "ബാക്കപ്പ് (.db)",
            sql_console: "SQL കൺസോൾ",
            sql_execute: "പ്രവർത്തിപ്പിക്കുക",
            table_browser: "ടേബിൾ കാഴ്ച"
        },
        gu: {
            govt_banner: "ભારત સરકાર • રાષ્ટ્રીય ભૂ-આપત્તિ ટેલિમેટ્રી પોર્ટલ",
            skip_main: "મુખ્ય સામગ્રી પર જાઓ",
            portal_title: "જિયોહેઝાર્ડ",
            portal_subtitle: "રાષ્ટ્રીય માળખાકીય અને નાગરિક ટેલિમેટ્રી",
            citizen_portal: "નાગરિક પોર્ટલ",
            admin_portal: "અધિકારી પોર્ટલ",
            sign_in: "સાઇન ઇન",
            create_account: "નોંધણી",
            username: "વપરાશકર્તા નામ",
            password: "પાસવર્ડ",
            full_name: "પૂરું નામ",
            sign_in_btn: "સાઇન ઇન કરો",
            register_btn: "નાગરિક ખાતું બનાવો",
            admin_login_link: "અધિકારી લોગિન",
            citizen_login_link: "નાગરિક લોગિન",
            admin_heading: "અધિકારી ચકાસણી",
            admin_subheading: "આપત્તિ વ્યવસ્થાપન અને ડેટાબેઝ ટર્મિનલ",
            admin_id: "અધિકારી આઈડી",
            admin_passkey: "સુરક્ષા પાસકી",
            admin_signin_btn: "ચકાસીને પ્રવેશ કરો",
            citizen_heading: "નાગરિક સાઇન ઇન",
            citizen_subheading: "ચકાસાયેલ GPS પુરાવા સાથે રસ્તા અને બાંધકામના જોખમોની જાણ કરો",
            demo_fill: "ડેમો વિગતો ભરો",
            tab_report: "ફરિયાદ નોંધો",
            tab_map: "જોખમ નકશો",
            live_telemetry: "લાઇવ GPS",
            capture_btn: "ફોટો પાડો",
            retake_btn: "ફરી પાડો",
            proof_label: "ચકાસાયેલ પુરાવો",
            category_label: "જોખમનો પ્રકાર",
            remarks_label: "ટિપ્પણી",
            remarks_placeholder: "તીવ્રતા અને ટ્રાફિક અસર જણાવો...",
            submit_btn: "સત્તાવાર ટિકિટ સબમિટ કરો",
            map_heading: "સક્રિય જોખમ રજિસ્ટ્રી",
            refresh_btn: "રિફ્રેશ",
            logout_btn: "સાઇન આઉટ",
            stat_total: "કુલ અહેવાલો",
            stat_pending: "બાકી",
            stat_verified: "ચકાસાયેલ",
            stat_resolved: "ઉકેલાયેલ",
            nav_tickets: "ટિકિટો",
            nav_users: "વપરાશકર્તાઓ",
            nav_database: "ડેટાબેઝ",
            filter_all: "બધા",
            filter_pending: "બાકી",
            filter_verified: "ચકાસાયેલ",
            filter_resolved: "ઉકેલાયેલ",
            col_id: "આઈડી",
            col_proof: "પુરાવો",
            col_category: "પ્રકાર",
            col_reporter: "રિપોર્ટર",
            col_location: "સ્થળ",
            col_time: "સમય",
            col_status: "સ્થિતિ",
            col_action: "પગલું",
            db_backup: "બેકઅપ (.db)",
            sql_console: "SQL કન્સોલ",
            sql_execute: "ચલાવો",
            table_browser: "ટેબલ વ્યૂ"
        },
        pa: {
            govt_banner: "ਭਾਰਤ ਸਰਕਾਰ • ਰਾਸ਼ਟਰੀ ਭੂ-ਆਫ਼ਤ ਟੈਲੀਮੈਟਰੀ ਪੋਰਟਲ",
            skip_main: "ਮੁੱਖ ਸਮੱਗਰੀ 'ਤੇ ਜਾਓ",
            portal_title: "ਜੀਓਹੈਜ਼ਰਡ",
            portal_subtitle: "ਰਾਸ਼ਟਰੀ ਬੁਨਿਆਦੀ ਢਾਂਚਾ ਅਤੇ ਨਾਗਰਿਕ ਟੈਲੀਮੈਟਰੀ",
            citizen_portal: "ਨਾਗਰਿਕ ਪੋਰਟਲ",
            admin_portal: "ਅਧਿਕਾਰੀ ਪੋਰਟਲ",
            sign_in: "ਸਾਈਨ ਇਨ",
            create_account: "ਰਜਿਸਟਰ",
            username: "ਵਰਤੋਂਕਾਰ ਨਾਮ",
            password: "ਪਾਸਵਰਡ",
            full_name: "ਪੂਰਾ ਨਾਮ",
            sign_in_btn: "ਸਾਈਨ ਇਨ ਕਰੋ",
            register_btn: "ਨਾਗਰਿਕ ਖਾਤਾ ਬਣਾਓ",
            admin_login_link: "ਅਧਿਕਾਰੀ ਲੌਗਇਨ",
            citizen_login_link: "ਨਾਗਰਿਕ ਲੌਗਇਨ",
            admin_heading: "ਅਧਿਕਾਰੀ ਤਸਦੀਕ",
            admin_subheading: "ਆਫ਼ਤ ਪ੍ਰਬੰਧਨ ਅਤੇ ਡੇਟਾਬੇਸ ਟਰਮੀਨਲ",
            admin_id: "ਅਧਿਕਾਰੀ ਆਈਡੀ",
            admin_passkey: "ਸੁਰੱਖਿਆ ਪਾਸਕੀ",
            admin_signin_btn: "ਤਸਦੀਕ ਕਰਕੇ ਦਾਖਲ ਹੋਵੋ",
            citizen_heading: "ਨਾਗਰਿਕ ਸਾਈਨ ਇਨ",
            citizen_subheading: "ਤਸਦੀਕਸ਼ੁਦਾ GPS ਸਬੂਤ ਨਾਲ ਸੜਕ ਅਤੇ ਢਾਂਚਾਗਤ ਖਤਰਿਆਂ ਦੀ ਰਿਪੋਰਟ ਕਰੋ",
            demo_fill: "ਡੈਮੋ ਵੇਰਵੇ ਭਰੋ",
            tab_report: "ਰਿਪੋਰਟ ਦਰਜ ਕਰੋ",
            tab_map: "ਖ਼ਤਰਾ ਨਕਸ਼ਾ",
            live_telemetry: "ਲਾਈਵ GPS",
            capture_btn: "ਫ਼ੋਟੋ ਖਿੱਚੋ",
            retake_btn: "ਦੁਬਾਰਾ ਖਿੱਚੋ",
            proof_label: "ਤਸਦੀਕਸ਼ੁਦਾ ਸਬੂਤ",
            category_label: "ਖ਼ਤਰੇ ਦੀ ਸ਼੍ਰੇਣੀ",
            remarks_label: "ਟਿੱਪਣੀ",
            remarks_placeholder: "ਗੰਭੀਰਤਾ ਅਤੇ ਆਵਾਜਾਈ ਦੇ ਪ੍ਰਭਾਵ ਬਾਰੇ ਲਿਖੋ...",
            submit_btn: "ਅਧਿਕਾਰਤ ਟਿਕਟ ਜਮ੍ਹਾਂ ਕਰੋ",
            map_heading: "ਸਰਗਰਮ ਖ਼ਤਰਾ ਰਜਿਸਟਰੀ",
            refresh_btn: "ਤਾਜ਼ਾ ਕਰੋ",
            logout_btn: "ਸਾਈਨ ਆਊਟ",
            stat_total: "ਕੁੱਲ ਰਿਪੋਰਟਾਂ",
            stat_pending: "ਬਕਾਇਆ",
            stat_verified: "ਤਸਦੀਕਸ਼ੁਦਾ",
            stat_resolved: "ਹੱਲ ਹੋਇਆ",
            nav_tickets: "ਟਿਕਟਾਂ",
            nav_users: "ਵਰਤੋਂਕਾਰ",
            nav_database: "ਡੇਟਾਬੇਸ",
            filter_all: "ਸਾਰੇ",
            filter_pending: "ਬਕਾਇਆ",
            filter_verified: "ਤਸਦੀਕਸ਼ੁਦਾ",
            filter_resolved: "ਹੱਲ",
            col_id: "ਆਈਡੀ",
            col_proof: "ਸਬੂਤ",
            col_category: "ਸ਼੍ਰੇਣੀ",
            col_reporter: "ਰਿਪੋਰਟਰ",
            col_location: "ਸਥਾਨ",
            col_time: "ਸਮਾਂ",
            col_status: "ਸਥਿਤੀ",
            col_action: "ਕਾਰਵਾਈ",
            db_backup: "ਬੈਕਅੱਪ (.db)",
            sql_console: "SQL ਕੰਸੋਲ",
            sql_execute: "ਚਲਾਓ",
            table_browser: "ਟੇਬਲ ਦ੍ਰਿਸ਼"
        }
    };

    const SPEECH_LOCALES = {
        en: "en-IN",
        hi: "hi-IN",
        ta: "ta-IN",
        te: "te-IN",
        mr: "mr-IN",
        bn: "bn-IN",
        kn: "kn-IN",
        ml: "ml-IN",
        gu: "gu-IN",
        pa: "pa-IN"
    };

    const EXTRA_TRANSLATIONS = {
        en: {
            cat_waterlogging: "Severe Waterlogging",
            cat_road_blocked: "Road Blocked / Fallen Tree",
            cat_pothole: "Dangerous Pothole / Crater",
            cat_landslide: "Landslide / Mudflow",
            cat_structural: "Structural / Bridge Defect",
            cat_others: "Others (Specify)",
            other_category_label: "Specify Hazard Type",
            other_category_placeholder: "e.g., Broken electric pole, gas leak...",
            voice_input: "Voice Input",
            script_keyboard: "Quick Script"
        },
        hi: {
            cat_waterlogging: "गंभीर जलभराव",
            cat_road_blocked: "सड़क अवरुद्ध / गिरा हुआ पेड़",
            cat_pothole: "खतरनाक गड्ढा",
            cat_landslide: "भूस्खलन / कीचड़ प्रवाह",
            cat_structural: "पुल / संरचनात्मक क्षति",
            cat_others: "अन्य (निर्दिष्ट करें)",
            other_category_label: "खतरे का प्रकार लिखें",
            other_category_placeholder: "जैसे: टूटा बिजली का खंभा, गैस रिसाव...",
            voice_input: "बोलकर लिखें",
            script_keyboard: "त्वरित लिपि"
        },
        ta: {
            cat_waterlogging: "கடுமையான நீர் தேக்கம்",
            cat_road_blocked: "சாலை அடைப்பு / விழுந்த மரம்",
            cat_pothole: "ஆபத்தான பள்ளம்",
            cat_landslide: "நிலச்சரிவு",
            cat_structural: "பாலம் / கட்டிட சேதம்",
            cat_others: "மற்றவை (குறிப்பிடவும்)",
            other_category_label: "இடர் வகையைக் குறிப்பிடவும்",
            other_category_placeholder: "எ.கா: உடைந்த மின்கம்பம், வாயு கசிவு...",
            voice_input: "குரல் உள்ளீடு",
            script_keyboard: "விரைவு எழுத்து"
        },
        te: {
            cat_waterlogging: "తీవ్రమైన నీటి నిల్వ",
            cat_road_blocked: "రహదారి అడ్డు / కూలిన చెట్టు",
            cat_pothole: "ప్రమాదకరమైన గుంత",
            cat_landslide: "కొండచరియలు విరిగిపడటం",
            cat_structural: "వంతెన / నిర్మాణ నష్టం",
            cat_others: "ఇతరాలు (పేర్కొనండి)",
            other_category_label: "ప్రమాద రకాన్ని పేర్కొనండి",
            other_category_placeholder: "ఉదా: విరిగిన విద్యుత్ స్తంభం, గ్యాస్ లీక్...",
            voice_input: "వాయిస్ ఇన్‌పుట్",
            script_keyboard: "త్వరిత లిపి"
        },
        mr: {
            cat_waterlogging: "तीव्र पाणी साचणे",
            cat_road_blocked: "रस्ता बंद / पडलेले झाड",
            cat_pothole: "धोकादायक खड्डा",
            cat_landslide: "दरड कोसळणे",
            cat_structural: "पूल / बांधकाम नुकसान",
            cat_others: "इतर (नमूद करा)",
            other_category_label: "धोक्याचा प्रकार नमूद करा",
            other_category_placeholder: "उदा: तुटलेला विजेचा खांब, गॅस गळती...",
            voice_input: "व्हॉइस इनपुट",
            script_keyboard: "जलद लिपी"
        },
        bn: {
            cat_waterlogging: "তীব্র জলাবদ্ধতা",
            cat_road_blocked: "রাস্তা বন্ধ / উপড়ে পড়া গাছ",
            cat_pothole: "বিপজ্জনক গর্ত",
            cat_landslide: "ভূমিধস",
            cat_structural: "সেতু / কাঠামোগত ক্ষতি",
            cat_others: "অন্যান্য (উল্লেখ করুন)",
            other_category_label: "বিপদের ধরন উল্লেখ করুন",
            other_category_placeholder: "যেমন: ভাঙা বিদ্যুতের খুঁটি, গ্যাস লিক...",
            voice_input: "ভয়েস ইনপুট",
            script_keyboard: "দ্রুত লিপি"
        },
        kn: {
            cat_waterlogging: "ತೀವ್ರ ನೀರು ನಿಲ್ಲುವಿಕೆ",
            cat_road_blocked: "ರಸ್ತೆ ತಡೆ / ಬಿದ್ದ ಮರ",
            cat_pothole: "ಅಪಾಯಕಾರಿ ಗುಂಡಿ",
            cat_landslide: "ಭೂಕುಸಿತ",
            cat_structural: "ಸೇತುವೆ / ಕಟ್ಟಡ ಹಾನಿ",
            cat_others: "ಇತರೆ (ತಿಳಿಸಿ)",
            other_category_label: "ಅಪಾಯದ ಪ್ರಕಾರವನ್ನು ತಿಳಿಸಿ",
            other_category_placeholder: "ಉದಾ: ಮುರಿದ ವಿದ್ಯುತ್ ಕಂಬ, ಗ್ಯಾಸ್ ಸೋರಿಕೆ...",
            voice_input: "ಧ್ವನಿ ಇನ್‌ಪುಟ್",
            script_keyboard: "ತ್ವರಿತ ಲಿಪಿ"
        },
        ml: {
            cat_waterlogging: "രൂക്ഷമായ വെള്ളക്കെട്ട്",
            cat_road_blocked: "റോഡ് തടസ്സം / വീണ മരം",
            cat_pothole: "അപകടകരമായ കുഴി",
            cat_landslide: "മണ്ണിടിച്ചിൽ",
            cat_structural: "പാലം / നിർമ്മാണ തകരാർ",
            cat_others: "മറ്റുള്ളവ (വ്യക്തമാക്കുക)",
            other_category_label: "അപകടത്തിന്റെ തരം വ്യക്തമാക്കുക",
            other_category_placeholder: "ഉദാ: പൊട്ടിയ വൈദ്യുത പോസ്റ്റ്, ഗ്യാസ് ചോർച്ച...",
            voice_input: "വോയ്‌സ് ഇൻപുട്ട്",
            script_keyboard: "ദ്രുത ലിപി"
        },
        gu: {
            cat_waterlogging: "ગંભીર પાણી ભરાવો",
            cat_road_blocked: "રસ્તો બંધ / પડેલું ઝાડ",
            cat_pothole: "ખતરનાક ખાડો",
            cat_landslide: "ભૂસ્ખલન",
            cat_structural: "પુલ / માળખાકીય નુકસાન",
            cat_others: "અન્ય (જણાવો)",
            other_category_label: "જોખમનો પ્રકાર જણાવો",
            other_category_placeholder: "દા.ત. તૂટેલો વીજ થાંભલો, ગેસ લીકેજ...",
            voice_input: "વૉઇસ ઇનપુટ",
            script_keyboard: "ઝડપી લિપિ"
        },
        pa: {
            cat_waterlogging: "ਗੰਭੀਰ ਪਾਣੀ ਭਰਨਾ",
            cat_road_blocked: "ਸੜਕ ਬੰਦ / ਡਿੱਗਿਆ ਦਰੱਖਤ",
            cat_pothole: "ਖ਼ਤਰਨਾਕ ਟੋਆ",
            cat_landslide: "ਜ਼ਮੀਨ ਖਿਸਕਣਾ",
            cat_structural: "ਪੁਲ / ਢਾਂਚਾਗਤ ਨੁਕਸਾਨ",
            cat_others: "ਹੋਰ (ਦੱਸੋ)",
            other_category_label: "ਖ਼ਤਰੇ ਦੀ ਕਿਸਮ ਦੱਸੋ",
            other_category_placeholder: "ਜਿਵੇਂ: ਟੁੱਟਿਆ ਬਿਜਲੀ ਦਾ ਖੰਭਾ, ਗੈਸ ਲੀਕ...",
            voice_input: "ਆਵਾਜ਼ ਇਨਪੁੱਟ",
            script_keyboard: "ਤੇਜ਼ ਲਿਪੀ"
        }
    };

    Object.keys(TRANSLATIONS).forEach(code => {
        Object.assign(TRANSLATIONS[code], EXTRA_TRANSLATIONS[code] || {});
    });

    function getTheme() {
        return localStorage.getItem('geohazard_theme') || 'light';
    }

    function applyTheme(theme) {
        const isDark = theme === 'dark';
        document.documentElement.classList.toggle('dark', isDark);
        localStorage.setItem('geohazard_theme', isDark ? 'dark' : 'light');
        document.querySelectorAll('.theme-toggle-btn').forEach(btn => {
            btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
            btn.innerHTML = isDark
                ? `<svg class="w-3.5 h-3.5 text-amber-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`
                : `<svg class="w-3.5 h-3.5 text-white/85" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M21 12.79A9 9 0 1111.21 3a7 7 0 009.79 9.79z"/></svg>`;
        });
    }

    applyTheme(getTheme());

    function getLang() {
        const saved = localStorage.getItem('geohazard_lang') || 'en';
        return TRANSLATIONS[saved] ? saved : 'en';
    }

    function applyLanguage(lang) {
        if (!TRANSLATIONS[lang]) lang = 'en';
        localStorage.setItem('geohazard_lang', lang);
        document.documentElement.lang = lang;

        const dict = TRANSLATIONS[lang];
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (dict[key]) el.textContent = dict[key];
        });
        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
            const key = el.getAttribute('data-i18n-placeholder');
            if (dict[key]) el.setAttribute('placeholder', dict[key]);
        });
        document.querySelectorAll('input[type="text"], textarea').forEach(el => {
            el.setAttribute('lang', lang);
        });
        document.querySelectorAll('.lang-select').forEach(sel => {
            sel.value = lang;
        });
        document.querySelectorAll('.lang-picker-label').forEach(lbl => {
            lbl.textContent = LANGUAGES[lang];
        });
        document.querySelectorAll('.lang-option-item').forEach(item => {
            const isActive = item.getAttribute('data-lang') === lang;
            item.classList.toggle('bg-[#0071E3]', isActive);
            item.classList.toggle('text-white', isActive);
            item.classList.toggle('text-[#1D1D1F]', !isActive);
            const check = item.querySelector('.lang-check');
            if (check) check.classList.toggle('opacity-0', !isActive);
        });
        document.dispatchEvent(new CustomEvent('geohazard:langchange', { detail: { lang, locale: SPEECH_LOCALES[lang] || 'en-IN' } }));
    }

    function initLanguageSelector() {
        document.querySelectorAll('.lang-select').forEach(sel => {
            if (sel.dataset.enhanced === '1') return;
            sel.dataset.enhanced = '1';
            sel.classList.add('hidden');

            const container = document.createElement('div');
            container.className = 'inline-flex items-center gap-2';

            const themeBtn = document.createElement('button');
            themeBtn.type = 'button';
            themeBtn.title = 'Toggle Dark / Light Mode';
            themeBtn.className = 'theme-toggle-btn btn-tactile inline-flex items-center justify-center bg-white/12 hover:bg-white/20 border border-white/20 rounded-md p-1.5 cursor-pointer';
            themeBtn.addEventListener('click', () => {
                applyTheme(getTheme() === 'dark' ? 'light' : 'dark');
            });

            const wrapper = document.createElement('div');
            wrapper.className = 'relative inline-block text-left';

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn-tactile inline-flex items-center gap-1.5 bg-white/12 hover:bg-white/20 text-white border border-white/20 rounded-md px-2.5 py-1 text-[11px] font-medium focus:outline-none cursor-pointer';
            btn.innerHTML = `
                <svg class="w-3.5 h-3.5 text-white/80 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <circle cx="12" cy="12" r="9"/>
                    <path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/>
                </svg>
                <span class="lang-picker-label"></span>
                <svg class="w-3 h-3 text-white/70" viewBox="0 0 20 20" fill="currentColor">
                    <path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clip-rule="evenodd"/>
                </svg>
            `;

            const menu = document.createElement('div');
            menu.className = 'lang-menu-popover closed absolute right-0 mt-1.5 w-48 rounded-xl p-1 z-50';

            Object.entries(LANGUAGES).forEach(([code, label]) => {
                const item = document.createElement('button');
                item.type = 'button';
                item.setAttribute('data-lang', code);
                item.className = 'lang-option-item w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between hover:bg-black/5 transition';
                item.innerHTML = `
                    <span>${label}</span>
                    <svg class="lang-check w-3.5 h-3.5 shrink-0 opacity-0" viewBox="0 0 20 20" fill="currentColor">
                        <path fill-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clip-rule="evenodd"/>
                    </svg>
                `;
                item.addEventListener('click', (e) => {
                    e.stopPropagation();
                    applyLanguage(code);
                    menu.classList.add('closed');
                });
                menu.appendChild(item);
            });

            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                document.querySelectorAll('.lang-menu-popover').forEach(m => {
                    if (m !== menu) m.classList.add('closed');
                });
                menu.classList.toggle('closed');
            });

            document.addEventListener('click', () => {
                menu.classList.add('closed');
            });

            wrapper.appendChild(btn);
            wrapper.appendChild(menu);
            container.appendChild(themeBtn);
            container.appendChild(wrapper);
            sel.parentNode.insertBefore(container, sel.nextSibling);
        });
        applyTheme(getTheme());
        applyLanguage(getLang());
    }

    window.geoI18n = {
        LANGUAGES,
        SPEECH_LOCALES,
        getLang,
        applyLanguage,
        getTheme,
        applyTheme,
        initLanguageSelector
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initLanguageSelector);
    } else {
        initLanguageSelector();
    }
})();
