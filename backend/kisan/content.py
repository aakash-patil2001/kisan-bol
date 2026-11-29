"""Sample agricultural content. ALL entries are illustrative demo data, not verified agronomic or scheme data."""

CROPS = {
    "jowar": {
        "name": {"en": "Jowar", "hi": "ज्वार", "mr": "ज्वारी"},
        "image": "/images/jowar.jpg",
        "water": "low",
        "seasons": ["kharif", "rabi"],
        "inputs": "low",
        "desc": {
            "en": "A hardy grain crop grown in both kharif and rabi seasons across Maharashtra.",
            "hi": "एक मज़बूत अनाज फसल, जो महाराष्ट्र में खरीफ और रबी दोनों मौसम में उगाई जाती है।",
            "mr": "महाराष्ट्रात खरीप आणि रब्बी दोन्ही हंगामात घेतले जाणारे काटक धान्य पीक.",
        },
        "considerations": {
            "en": ["Handles dry spells better than many crops", "Grain and fodder both useful"],
            "hi": ["सूखे दौर को कई फसलों से बेहतर सहती है", "अनाज और चारा दोनों काम आते हैं"],
            "mr": ["कोरड्या काळात इतर पिकांपेक्षा चांगले तग धरते", "धान्य आणि चारा दोन्ही उपयोगी"],
        },
    },
    "bajra": {
        "name": {"en": "Bajra", "hi": "बाजरा", "mr": "बाजरी"},
        "image": "/images/bajra.jpg",
        "water": "low",
        "seasons": ["kharif", "summer"],
        "inputs": "low",
        "desc": {
            "en": "A very drought-tolerant millet that suits light soils and low-input farming.",
            "hi": "बहुत सूखा-सहनशील बाजरा, हल्की मिट्टी और कम लागत वाली खेती के लिए उपयुक्त।",
            "mr": "हलक्या जमिनीसाठी आणि कमी खर्चाच्या शेतीसाठी योग्य, दुष्काळ सहन करणारे पीक.",
        },
        "considerations": {
            "en": ["Needs less water", "Watch for bird damage near harvest"],
            "hi": ["कम पानी की ज़रूरत", "कटाई के पास पक्षियों से नुकसान पर ध्यान दें"],
            "mr": ["कमी पाणी लागते", "काढणीजवळ पक्ष्यांपासून होणाऱ्या नुकसानीकडे लक्ष द्या"],
        },
    },
    "soybean": {
        "name": {"en": "Soybean", "hi": "सोयाबीन", "mr": "सोयाबीन"},
        "image": "/images/soybean.jpg",
        "water": "medium",
        "seasons": ["kharif"],
        "inputs": "medium",
        "desc": {
            "en": "A major kharif oilseed crop that also adds nitrogen to the soil.",
            "hi": "खरीफ की प्रमुख तिलहन फसल, जो मिट्टी में नाइट्रोजन भी बढ़ाती है।",
            "mr": "खरीप हंगामातील प्रमुख तेलबिया पीक, जे जमिनीत नत्रही वाढवते.",
        },
        "considerations": {
            "en": ["Needs well-drained soil, avoid waterlogging", "Timely sowing after good rain matters"],
            "hi": ["अच्छी जल-निकासी वाली मिट्टी चाहिए, पानी भराव से बचें", "अच्छी बारिश के बाद समय पर बुवाई ज़रूरी"],
            "mr": ["पाण्याचा निचरा होणारी जमीन हवी, पाणी साचू देऊ नका", "चांगल्या पावसानंतर वेळेवर पेरणी महत्त्वाची"],
        },
    },
    "maize": {
        "name": {"en": "Maize", "hi": "मक्का", "mr": "मका"},
        "image": "/images/maize.jpg",
        "water": "medium",
        "seasons": ["kharif", "rabi"],
        "inputs": "medium",
        "desc": {
            "en": "A fast-growing crop used for grain and fodder, responsive to good care.",
            "hi": "तेज़ी से बढ़ने वाली फसल, अनाज और चारे दोनों के लिए, अच्छी देखभाल से अच्छा परिणाम।",
            "mr": "झपाट्याने वाढणारे पीक, धान्य व चाऱ्यासाठी उपयोगी, चांगल्या निगेला प्रतिसाद देते.",
        },
        "considerations": {
            "en": ["Needs water at key growth stages", "Watch for fall armyworm on young plants"],
            "hi": ["मुख्य बढ़वार के समय पानी ज़रूरी", "छोटे पौधों पर फॉल आर्मीवर्म पर नज़र रखें"],
            "mr": ["महत्त्वाच्या वाढीच्या टप्प्यांवर पाणी आवश्यक", "लहान रोपांवर लष्करी अळीकडे लक्ष ठेवा"],
        },
    },
    "cotton": {
        "name": {"en": "Cotton", "hi": "कपास", "mr": "कापूस"},
        "image": "/images/cotton.jpg",
        "water": "medium",
        "seasons": ["kharif"],
        "inputs": "high",
        "desc": {
            "en": "A long-duration cash crop that suits deep black soils and needs careful pest watch.",
            "hi": "लंबी अवधि की नकदी फसल, गहरी काली मिट्टी में अच्छी, कीटों पर सावधानी ज़रूरी।",
            "mr": "दीर्घ कालावधीचे नगदी पीक, खोल काळ्या जमिनीसाठी योग्य, किडींवर काळजी आवश्यक.",
        },
        "considerations": {
            "en": ["Longer season and more inputs", "Regular checks for bollworm needed"],
            "hi": ["लंबा मौसम और ज़्यादा लागत", "बॉलवर्म की नियमित जाँच ज़रूरी"],
            "mr": ["जास्त कालावधी आणि जास्त खर्च", "बोंडअळीची नियमित तपासणी आवश्यक"],
        },
    },
}

# Illustrative lifecycle shared by MVP crops. Override per crop via CROP_LIFECYCLE.
LIFECYCLE = [
    {"id": "land_preparation", "name": {"en": "Field preparation", "hi": "खेत की तैयारी", "mr": "शेताची मशागत"},
     "tip": {"en": "Plough and level the field, and remove old crop residue.",
             "hi": "खेत की जुताई करें, समतल करें और पुरानी फसल के अवशेष हटाएँ।",
             "mr": "शेताची नांगरणी करा, सपाट करा आणि जुन्या पिकाचे अवशेष काढा."}},
    {"id": "sowing", "name": {"en": "Sowing", "hi": "बुवाई", "mr": "पेरणी"},
     "tip": {"en": "Sow good quality seed when soil has enough moisture.",
             "hi": "मिट्टी में पर्याप्त नमी होने पर अच्छे बीज की बुवाई करें।",
             "mr": "जमिनीत पुरेसा ओलावा असताना चांगल्या बियाण्याची पेरणी करा."}},
    {"id": "nutrient_management", "name": {"en": "Fertiliser & nutrients", "hi": "खाद और पोषण", "mr": "खत व्यवस्थापन"},
     "tip": {"en": "Apply manure or fertiliser as advised by your soil test or local agri officer.",
             "hi": "मिट्टी जाँच या स्थानीय कृषि अधिकारी की सलाह अनुसार खाद डालें।",
             "mr": "माती परीक्षण किंवा स्थानिक कृषी अधिकाऱ्यांच्या सल्ल्यानुसार खत द्या."}},
    {"id": "weeding", "name": {"en": "Weeding", "hi": "निराई-गुड़ाई", "mr": "खुरपणी"},
     "tip": {"en": "Remove weeds early so the young crop gets light, water and nutrients.",
             "hi": "खरपतवार जल्दी हटाएँ ताकि छोटी फसल को रोशनी, पानी और पोषण मिले।",
             "mr": "तण लवकर काढा म्हणजे लहान पिकाला प्रकाश, पाणी आणि अन्नद्रव्ये मिळतील."}},
    {"id": "irrigation", "name": {"en": "Watering", "hi": "सिंचाई", "mr": "पाणी देणे"},
     "tip": {"en": "Give water during dry spells, especially at flowering and grain filling.",
             "hi": "सूखे दौर में पानी दें, खासकर फूल आने और दाना भरने के समय।",
             "mr": "कोरड्या काळात पाणी द्या, विशेषतः फुलोरा आणि दाणे भरताना."}},
    {"id": "crop_protection", "name": {"en": "Pest & disease watch", "hi": "कीट और रोग निगरानी", "mr": "कीड व रोग निरीक्षण"},
     "tip": {"en": "Walk the field weekly and look under leaves for insects or spots.",
             "hi": "हर हफ्ते खेत में घूमें और पत्तों के नीचे कीड़े या धब्बे देखें।",
             "mr": "दर आठवड्याला शेतात फिरा आणि पानांखाली किडी किंवा डाग तपासा."}},
    {"id": "harvest", "name": {"en": "Harvest", "hi": "कटाई", "mr": "काढणी"},
     "tip": {"en": "Harvest when the crop is mature and store produce in a dry place.",
             "hi": "फसल पकने पर कटाई करें और उपज को सूखी जगह रखें।",
             "mr": "पीक पक्व झाल्यावर काढणी करा आणि माल कोरड्या जागी साठवा."}},
]
CROP_LIFECYCLE = {c: LIFECYCLE for c in CROPS}

SCHEME_STATUSES = ["interested", "checking_eligibility", "documents_pending", "documents_submitted",
                   "application_submitted", "awaiting_response", "approved", "rejected"]

# ---- Last-season onboarding option keys (display text lives in frontend i18n) ----
LAST_SEASON_PROBLEMS = ["low_rainfall", "excess_rain_flood", "pests", "disease", "bad_seeds",
                        "fertilizer_shortage", "labour_shortage", "low_price", "no_buyer",
                        "loan_money", "other"]
LAST_SEASON_BUYERS = ["apmc", "private_trader", "commission_agent", "fpo", "enam",
                      "direct_consumer", "msp_procurement", "not_sold"]
LAST_SEASON_PAYMENT = ["paid_full", "delayed", "partly", "not_paid"]

_DOCS = {
    "en": ["Aadhaar card", "7/12 land extract", "Bank passbook"],
    "hi": ["आधार कार्ड", "7/12 भूमि उतारा", "बैंक पासबुक"],
    "mr": ["आधार कार्ड", "७/१२ उतारा", "बँक पासबुक"],
}
_PROCESS = {
    "en": "Usually through the official portal, a Common Service Centre or your local agriculture office. Verify before applying.",
    "hi": "आमतौर पर आधिकारिक पोर्टल, कॉमन सर्विस सेंटर या स्थानीय कृषि कार्यालय से। आवेदन से पहले जाँच लें।",
    "mr": "सहसा अधिकृत पोर्टल, आपले सरकार सेवा केंद्र किंवा स्थानिक कृषी कार्यालयामार्फत. अर्ज करण्यापूर्वी खात्री करा.",
}
_ELIG = {
    "en": "Sample only: generally meant for land-holding farmers. Check official rules.",
    "hi": "केवल नमूना: आम तौर पर भूमिधारक किसानों के लिए। आधिकारिक नियम देखें।",
    "mr": "फक्त नमुना: सामान्यतः जमीनधारक शेतकऱ्यांसाठी. अधिकृत नियम तपासा.",
}


def _scheme(sid, level, name, desc):
    return {"id": sid, "level": level, "name": name, "desc": desc, "eligibility": _ELIG, "process": _PROCESS,
            "documents": _DOCS, "deadline": None, "verified": False}


SCHEMES = [
    _scheme("pm_kisan", "central", {"en": "PM-KISAN", "hi": "पीएम-किसान", "mr": "पीएम-किसान"},
            {"en": "Central income support scheme for farmer families.",
             "hi": "किसान परिवारों के लिए केंद्र सरकार की आय सहायता योजना।",
             "mr": "शेतकरी कुटुंबांसाठी केंद्र सरकारची उत्पन्न सहाय्य योजना."}),
    _scheme("pmfby", "central", {"en": "PM Fasal Bima Yojana", "hi": "पीएम फसल बीमा योजना", "mr": "पीएम पीक विमा योजना"},
            {"en": "Crop insurance to protect against crop loss from natural causes.",
             "hi": "प्राकृतिक कारणों से फसल नुकसान से बचाने के लिए फसल बीमा।",
             "mr": "नैसर्गिक कारणांमुळे होणाऱ्या पीक नुकसानीपासून संरक्षणासाठी पीक विमा."}),
    _scheme("soil_health_card", "central", {"en": "Soil Health Card", "hi": "मृदा स्वास्थ्य कार्ड", "mr": "मृदा आरोग्य पत्रिका"},
            {"en": "Soil testing that tells you the nutrient status of your field.",
             "hi": "मिट्टी जाँच, जो आपके खेत की पोषक स्थिति बताती है।",
             "mr": "माती परीक्षण, जे तुमच्या शेतातील अन्नद्रव्यांची स्थिती सांगते."}),
    _scheme("pmksy_micro", "central", {"en": "PMKSY – Per Drop More Crop", "hi": "पीएमकेएसवाई – प्रति बूंद अधिक फसल", "mr": "पीएमकेएसवाय – प्रति थेंब अधिक पीक"},
            {"en": "Support for drip and sprinkler micro-irrigation.",
             "hi": "ड्रिप और स्प्रिंकलर सूक्ष्म सिंचाई के लिए सहायता।",
             "mr": "ठिबक आणि तुषार सूक्ष्म सिंचनासाठी सहाय्य."}),
    _scheme("mh_mechanisation", "maharashtra", {"en": "Farm Mechanisation (MahaDBT)", "hi": "कृषि यंत्रीकरण (महाडीबीटी)", "mr": "कृषी यांत्रिकीकरण (महाडीबीटी)"},
            {"en": "Maharashtra support for farm machinery, applied through the MahaDBT farmer portal.",
             "hi": "कृषि यंत्रों के लिए महाराष्ट्र सरकार की सहायता, महाडीबीटी पोर्टल से।",
             "mr": "शेती अवजारांसाठी महाराष्ट्र शासनाचे सहाय्य, महाडीबीटी पोर्टलमार्फत."}),
    _scheme("mh_farm_pond", "maharashtra", {"en": "Magel Tyala Shettale", "hi": "मागेल त्याला शेततळे", "mr": "मागेल त्याला शेततळे"},
            {"en": "Maharashtra scheme supporting farm ponds for water storage.",
             "hi": "पानी संग्रह के लिए खेत तालाब बनाने में महाराष्ट्र की योजना।",
             "mr": "पाणी साठवणुकीसाठी शेततळ्यांना सहाय्य करणारी महाराष्ट्र योजना."}),
]

TECH = [
    {"id": "drip", "category": "irrigation", "title": {"en": "Drip irrigation", "hi": "ड्रिप सिंचाई", "mr": "ठिबक सिंचन"},
     "desc": {"en": "Water reaches each plant's roots drop by drop, saving water and labour.",
              "hi": "पानी बूंद-बूंद करके हर पौधे की जड़ तक पहुँचता है, पानी और मेहनत बचती है।",
              "mr": "पाणी थेंबाथेंबाने प्रत्येक रोपाच्या मुळाशी पोहोचते, पाणी व मजुरी वाचते."}},
    {"id": "soil_test", "category": "soil", "title": {"en": "Soil testing", "hi": "मिट्टी जाँच", "mr": "माती परीक्षण"},
     "desc": {"en": "Test soil before the season so you apply only the fertiliser your field needs.",
              "hi": "मौसम से पहले मिट्टी जाँचें ताकि खेत को जितनी ज़रूरत हो उतनी ही खाद डालें।",
              "mr": "हंगामापूर्वी माती तपासा म्हणजे शेताला आवश्यक तेवढेच खत द्याल."}},
    {"id": "seed_treatment", "category": "crop", "title": {"en": "Seed treatment", "hi": "बीज उपचार", "mr": "बीजप्रक्रिया"},
     "desc": {"en": "Treating seed before sowing helps protect young plants from early disease.",
              "hi": "बुवाई से पहले बीज उपचार छोटे पौधों को शुरुआती रोग से बचाता है।",
              "mr": "पेरणीपूर्वी बीजप्रक्रिया केल्याने लहान रोपांचे सुरुवातीच्या रोगांपासून संरक्षण होते."}},
    {"id": "ipm", "category": "crop", "title": {"en": "Pheromone traps (IPM)", "hi": "फेरोमोन ट्रैप (आईपीएम)", "mr": "कामगंध सापळे (एकात्मिक कीड व्यवस्थापन)"},
     "desc": {"en": "Simple traps help you spot pests early and spray only when needed.",
              "hi": "साधारण ट्रैप कीटों को जल्दी पहचानने में मदद करते हैं, ज़रूरत पर ही छिड़काव करें।",
              "mr": "साधे सापळे किडी लवकर ओळखायला मदत करतात, गरज असेल तेव्हाच फवारणी करा."}},
    {"id": "seed_drill", "category": "mechanisation", "title": {"en": "Seed drill", "hi": "सीड ड्रिल", "mr": "पेरणी यंत्र"},
     "desc": {"en": "Sows seed at even depth and spacing, saving seed and time.",
              "hi": "बीज को समान गहराई और दूरी पर बोता है, बीज और समय बचता है।",
              "mr": "बियाणे समान खोली व अंतरावर पेरते, बियाणे आणि वेळ वाचतो."}},
    {"id": "mulching", "category": "soil", "title": {"en": "Mulching", "hi": "मल्चिंग", "mr": "आच्छादन"},
     "desc": {"en": "Covering soil with crop residue or sheets keeps moisture in and weeds down.",
              "hi": "मिट्टी को फसल अवशेष या शीट से ढकने से नमी बनी रहती है और खरपतवार कम होते हैं।",
              "mr": "जमीन पिकांच्या अवशेषांनी किंवा प्लास्टिकने झाकल्याने ओलावा टिकतो आणि तण कमी होते."}},
]
