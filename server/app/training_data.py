"""Labelled seed corpus for the hazard text classifier.

Short posts in English, romanised Hindi and native scripts (Hindi, Tamil, Malayalam,
Bengali, Telugu, Kannada, Odia). Extend this list with real labelled posts to improve
accuracy — the classifier retrains from it at start-up.
"""

HAZARD_TYPES = {
    "tsunami": "Tsunami",
    "storm_surge": "Storm surge",
    "high_waves": "High waves",
    "swell_surge": "Swell surge (Kallakkadal)",
    "coastal_flooding": "Coastal flooding",
    "coastal_erosion": "Coastal erosion",
    "rip_current": "Rip current",
    "abnormal_sea": "Abnormal sea behaviour",
    "oil_spill": "Oil spill",
}

LABELLED = [
    # --- tsunami
    ("Tsunami warning issued after earthquake, sea water rushing in", "tsunami"),
    ("Is there a tsunami coming? Huge earthquake felt in Andaman", "tsunami"),
    ("Earthquake offshore and then a giant wave hit the harbour, tsunami!", "tsunami"),
    ("tsunami alert sirens going off near the coast, everyone moving to higher ground", "tsunami"),
    ("Massive wall of water after the quake, tsunami waves reached the village", "tsunami"),
    ("सुनामी की चेतावनी, लोग ऊँची जगह पर जा रहे हैं", "tsunami"),
    ("सुनामी आ रही है क्या? भूकंप के बाद समुद्र पीछे हट गया", "tsunami"),
    ("சுனாமி எச்சரிக்கை, கடற்கரையில் இருந்து விலகி இருங்கள்", "tsunami"),
    ("സുനാമി മുന്നറിയിപ്പ്, തീരത്ത് നിന്ന് മാറുക", "tsunami"),
    ("সুনামি সতর্কতা জারি, উপকূল খালি করা হচ্ছে", "tsunami"),
    ("tsunami ka khatra hai, bhookamp ke baad lehrein badh rahi hain", "tsunami"),
    ("Quake of magnitude 7 near Nicobar, tsunami waves feared", "tsunami"),

    # --- storm surge
    ("Cyclone landfall tonight, storm surge flooding low lying coastal villages", "storm_surge"),
    ("Storm surge pushed seawater 2 km inland as the cyclone made landfall", "storm_surge"),
    ("Cyclone winds and surge destroyed fishing boats at the jetty", "storm_surge"),
    ("Severe cyclonic storm approaching, surge of 3 metres expected", "storm_surge"),
    ("Cyclone hit, sea water entered houses, storm surge everywhere", "storm_surge"),
    ("चक्रवात से तूफानी लहरें गाँव में घुस गईं", "storm_surge"),
    ("तूफान के कारण समुद्र का पानी घरों में आ गया", "storm_surge"),
    ("புயல் கரையை கடந்தது, கடல் நீர் ஊருக்குள் புகுந்தது", "storm_surge"),
    ("ঘূর্ণিঝড়ের জলোচ্ছ্বাসে গ্রাম প্লাবিত", "storm_surge"),
    ("ବାତ୍ୟା ପରେ ସମୁଦ୍ର ପାଣି ଗାଁରେ ପଶିଲା", "storm_surge"),
    ("తుఫాను వల్ల సముద్రపు నీరు ఊళ్లోకి వచ్చింది", "storm_surge"),
    ("toofan aur chakravat se samundar ka paani gaon mein ghus gaya", "storm_surge"),

    # --- high waves
    ("Very high waves at the beach today, 4 metre waves crashing on the promenade", "high_waves"),
    ("Huge waves hitting the sea wall, rough sea conditions, stay away", "high_waves"),
    ("Waves are crazy high today, splashing over the road", "high_waves"),
    ("Rough sea and big waves, fishermen told not to venture out", "high_waves"),
    ("High wave alert, waves taller than the lighthouse base", "high_waves"),
    ("Monster waves at the beach, water reaching the shops", "high_waves"),
    ("समुद्र में ऊँची लहरें उठ रही हैं, मछुआरे समुद्र में न जाएँ", "high_waves"),
    ("बहुत ऊँची लहरें किनारे से टकरा रही हैं", "high_waves"),
    ("கடலில் பெரிய அலைகள், மீனவர்கள் கடலுக்கு செல்ல வேண்டாம்", "high_waves"),
    ("ಸಮುದ್ರದಲ್ಲಿ ಎತ್ತರದ ಅಲೆಗಳು, ಮೀನುಗಾರರು ಎಚ್ಚರಿಕೆ", "high_waves"),
    ("సముద్రంలో పెద్ద అలలు, బీచ్‌కి వెళ్లవద్దు", "high_waves"),
    ("samundar mein bahut oonchi lehrein, beach pe mat jao", "high_waves"),

    # --- swell surge
    ("Kallakkadal again, swell waves came in without any wind or warning", "swell_surge"),
    ("Swell surge on a calm sunny day, sea suddenly rose and flooded the shore", "swell_surge"),
    ("Long period swell waves flooding the coast even though there is no storm here", "swell_surge"),
    ("Sudden swell surge damaged boats, sky is clear and no wind", "swell_surge"),
    ("കള്ളക്കടൽ പ്രതിഭാസം, തീരത്ത് കടൽ കയറി", "swell_surge"),
    ("കള്ളക്കടൽ മുന്നറിയിപ്പ്, തിരമാലകൾ ശക്തം", "swell_surge"),
    ("Kallakkadal alert issued for Kerala coast, swell surge expected", "swell_surge"),
    ("Swell waves from distant storm hitting our beach, no local wind", "swell_surge"),

    # --- coastal flooding
    ("Sea water flooding the streets near the beach, knee deep water", "coastal_flooding"),
    ("Coastal flooding in the colony, houses near the shore under water", "coastal_flooding"),
    ("Seawater inundation in the fishing village, roads submerged", "coastal_flooding"),
    ("High tide flooding the market area, water entering homes", "coastal_flooding"),
    ("Low lying coastal area flooded, families moved to relief camp", "coastal_flooding"),
    ("समुद्र का पानी सड़कों पर भर गया, घरों में पानी घुसा", "coastal_flooding"),
    ("तटीय इलाके में बाढ़, लोग राहत शिविर में", "coastal_flooding"),
    ("கடல் நீர் வீடுகளுக்குள் புகுந்தது, வெள்ளம்", "coastal_flooding"),
    ("കടൽ വെള്ളം വീടുകളിൽ കയറി, വെള്ളപ്പൊക്കം", "coastal_flooding"),
    ("সমুদ্রের জল রাস্তায়, উপকূলে বন্যা", "coastal_flooding"),
    ("samundar ka paani ghar mein ghus gaya, baadh jaisi halat", "coastal_flooding"),

    # --- coastal erosion
    ("Severe coastal erosion, the beach has disappeared and houses are collapsing", "coastal_erosion"),
    ("Sea eating away the shoreline, erosion destroyed the coastal road", "coastal_erosion"),
    ("Erosion has washed away 20 metres of beach this month", "coastal_erosion"),
    ("Sea wall collapsed due to erosion, homes at risk of falling into sea", "coastal_erosion"),
    ("Shoreline erosion threatens the fishing hamlet, coconut trees falling", "coastal_erosion"),
    ("कटाव से किनारा टूट रहा है, घर समुद्र में गिर रहे हैं", "coastal_erosion"),
    ("கடல் அரிப்பு, கடற்கரை சாலை சேதம்", "coastal_erosion"),
    ("കടലാക്രമണം രൂക്ഷം, തീരം ഇടിയുന്നു, വീടുകൾ തകർന്നു", "coastal_erosion"),
    ("ಕಡಲ್ಕೊರೆತ ತೀವ್ರ, ಮನೆಗಳು ಅಪಾಯದಲ್ಲಿ", "coastal_erosion"),

    # --- rip current
    ("Strong rip current at the beach, two swimmers dragged out to sea", "rip_current"),
    ("Rip currents pulling people away from shore, lifeguards rescued a boy", "rip_current"),
    ("Dangerous undertow today, do not swim, current dragging people out", "rip_current"),
    ("Rip current warning, beach closed for swimming", "rip_current"),
    ("Tourists caught in rip current, one missing near the shore", "rip_current"),
    ("तेज धारा में दो लोग बह गए, समुद्र में न नहाएँ", "rip_current"),
    ("கடலில் இழுப்பு அதிகம், குளித்த இருவர் இழுத்துச் செல்லப்பட்டனர்", "rip_current"),
    ("Undercurrent too strong, swimmer pulled out beyond the breakers", "rip_current"),

    # --- abnormal sea behaviour
    ("Sea receded unusually far, fish lying on the exposed sea bed", "abnormal_sea"),
    ("Strange sea behaviour, water pulled back 100 metres suddenly", "abnormal_sea"),
    ("Abnormal tide, sea level is much lower than ever, weird", "abnormal_sea"),
    ("The sea changed colour and is bubbling, unusual sea behaviour", "abnormal_sea"),
    ("Unusual whirlpools near the harbour and sea level fluctuating", "abnormal_sea"),
    ("समुद्र अचानक पीछे चला गया, अजीब नज़ारा", "abnormal_sea"),
    ("கடல் உள்வாங்கியது, அசாதாரண நிலை", "abnormal_sea"),
    ("കടൽ ഉൾവലിഞ്ഞു, അസാധാരണ പ്രതിഭാസം", "abnormal_sea"),
    ("samundar achanak peeche chala gaya, ajeeb lag raha hai", "abnormal_sea"),

    # --- oil spill
    ("Oil spill from the ship, black sludge washing up on the beach", "oil_spill"),
    ("Thick oil slick on the water, dead fish and birds covered in oil", "oil_spill"),
    ("Tar balls all over the beach after the tanker leak", "oil_spill"),
    ("Oil leak from capsized vessel spreading along the coast", "oil_spill"),
    ("तेल रिसाव से समुद्र तट काला हो गया", "oil_spill"),
    ("கப்பலில் இருந்து எண்ணெய் கசிவு, கடற்கரையில் எண்ணெய்", "oil_spill"),
    ("Chemical and oil pollution after cargo ship sank near port", "oil_spill"),

    # --- none (not a hazard / irrelevant)
    ("Beautiful sunset at the beach today, calm sea and clear sky", "none"),
    ("Had amazing fish curry at the beach shack", "none"),
    ("Morning walk on the beach, peaceful and quiet", "none"),
    ("Cricket match tonight, who is watching?", "none"),
    ("New cafe opened near the promenade, great coffee", "none"),
    ("Surfing lessons this weekend, waves are perfect and gentle", "none"),
    ("Traffic jam on the highway because of the festival", "none"),
    ("Watching the movie about the ocean, so good", "none"),
    ("Beach cleanup drive this Sunday, join us", "none"),
    ("Election results are out today", "none"),
    ("The sea looks calm and normal today, enjoying with family", "none"),
    ("Rain in the city but nothing unusual at the coast", "none"),
    ("आज समुद्र तट पर बहुत अच्छा मौसम है", "none"),
    ("கடற்கரையில் அழகான சூரிய அஸ்தமனம்", "none"),
    ("കടൽത്തീരത്ത് മനോഹരമായ സൂര്യാസ്തമയം", "none"),
    ("Mock drill for tsunami preparedness at school went well, all normal", "none"),
    ("Ordering seafood online, any recommendations?", "none"),
    ("My phone battery is dying", "none"),
    ("Lovely evening at the beach with friends", "none"),
    ("Evening stroll by the sea with family, lovely weather", "none"),
    ("Kids playing on the sand, nice breeze at the beach", "none"),
    ("Sunday at the beach with friends, ice cream and photos", "none"),
    ("Fishing harbour busy as usual this morning, good catch", "none"),
    ("Beach festival with music and food stalls tonight", "none"),
]

# Strong indicator terms. Matching a term adds a fixed bonus to that class score,
# which keeps the classifier robust when the seed corpus is small.
KEYWORDS = {
    "tsunami": ["tsunami", "सुनामी", "சுனாமி", "സുനാമി", "সুনামি", "సునామీ", "ಸುನಾಮಿ", "earthquake", "quake", "bhookamp", "भूकंप"],
    "storm_surge": ["storm surge", "surge", "cyclone", "landfall", "चक्रवात", "तूफान", "toofan", "chakravat", "புயல்",
                    "ചുഴലിക്കാറ്റ്", "ঘূর্ণিঝড়", "জলোচ্ছ্বাস", "ବାତ୍ୟା", "తుఫాను"],
    "high_waves": ["high waves", "huge waves", "big waves", "rough sea", "giant waves", "ऊँची लहरें", "लहरें", "lehrein",
                   "அலைகள்", "ಅಲೆಗಳು", "అలలు", "തിരമാല", "ঢেউ", "monster waves"],
    "swell_surge": ["kallakkadal", "swell surge", "swell waves", "swell", "കള്ളക്കടൽ"],
    "coastal_flooding": ["flooding", "flooded", "inundation", "submerged", "बाढ़", "baadh", "வெள்ளம்", "വെള്ളപ്പൊക്കം",
                         "বন্যা", "water entering", "knee deep", "ghus gaya"],
    "coastal_erosion": ["erosion", "eroded", "eroding", "erode", "eating away", "कटाव", "அரிப்பு", "കടലാക്രമണം", "ಕಡಲ್ಕೊರೆತ", "sea wall collapsed"],
    "rip_current": ["rip current", "rip currents", "undertow", "undercurrent", "dragged out", "pulled out", "இழுப்பு", "இழுத்து", "बह गए"],
    "abnormal_sea": ["receded", "pulled back", "abnormal", "unusual", "पीछे", "உள்வாங்கியது", "ഉൾവലിഞ്ഞു", "peeche"],
    "oil_spill": ["oil spill", "oil slick", "tar balls", "oil leak", "तेल रिसाव", "எண்ணெய்", "sludge"],
}
