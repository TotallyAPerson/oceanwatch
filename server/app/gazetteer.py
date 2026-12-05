"""Coastal place gazetteer for India (and nearby island territories).

Each entry: canonical name, state, lat, lon, and alternate spellings / native-script names
used to geolocate social media posts that carry no GPS tag.
Coordinates are approximate town centres.
"""

PLACES = [
    # name, state, lat, lon, aliases
    ("Mumbai", "Maharashtra", 18.94, 72.83, ["bombay", "मुंबई", "juhu", "marine drive", "colaba", "bandra"]),
    ("Ratnagiri", "Maharashtra", 16.99, 73.30, ["रत्नागिरी"]),
    ("Alibag", "Maharashtra", 18.64, 72.87, ["alibaug", "अलिबाग"]),
    ("Panaji", "Goa", 15.49, 73.83, ["panjim", "goa", "गोवा", "calangute", "baga"]),
    ("Karwar", "Karnataka", 14.81, 74.13, ["ಕಾರವಾರ"]),
    ("Udupi", "Karnataka", 13.34, 74.75, ["malpe", "ಉಡುಪಿ"]),
    ("Mangaluru", "Karnataka", 12.87, 74.84, ["mangalore", "ಮಂಗಳೂರು", "panambur", "ullal"]),
    ("Kasaragod", "Kerala", 12.50, 74.99, ["കാസർഗോഡ്"]),
    ("Kozhikode", "Kerala", 11.25, 75.77, ["calicut", "കോഴിക്കോട്"]),
    ("Kochi", "Kerala", 9.96, 76.24, ["cochin", "ernakulam", "കൊച്ചി", "fort kochi", "chellanam"]),
    ("Alappuzha", "Kerala", 9.49, 76.32, ["alleppey", "ആലപ്പുഴ"]),
    ("Kollam", "Kerala", 8.88, 76.59, ["quilon", "കൊല്ലം"]),
    ("Thiruvananthapuram", "Kerala", 8.48, 76.92, ["trivandrum", "kovalam", "തിരുവനന്തപുരം", "vizhinjam", "shanghumugham"]),
    ("Kanyakumari", "Tamil Nadu", 8.08, 77.54, ["kanniyakumari", "cape comorin", "கன்னியாகுமரி"]),
    ("Thoothukudi", "Tamil Nadu", 8.79, 78.13, ["tuticorin", "தூத்துக்குடி"]),
    ("Rameswaram", "Tamil Nadu", 9.29, 79.31, ["dhanushkodi", "ராமேஸ்வரம்", "pamban"]),
    ("Nagapattinam", "Tamil Nadu", 10.77, 79.84, ["நாகப்பட்டினம்", "velankanni"]),
    ("Cuddalore", "Tamil Nadu", 11.75, 79.77, ["கடலூர்"]),
    ("Puducherry", "Puducherry", 11.93, 79.83, ["pondicherry", "pondy", "புதுச்சேரி"]),
    ("Mahabalipuram", "Tamil Nadu", 12.62, 80.19, ["mamallapuram", "மாமல்லபுரம்"]),
    ("Chennai", "Tamil Nadu", 13.05, 80.28, ["madras", "சென்னை", "marina", "besant nagar", "ennore", "kasimedu"]),
    ("Nellore", "Andhra Pradesh", 14.44, 79.99, ["నెల్లూరు", "mypadu"]),
    ("Machilipatnam", "Andhra Pradesh", 16.18, 81.13, ["masulipatnam", "మచిలీపట్నం"]),
    ("Kakinada", "Andhra Pradesh", 16.99, 82.25, ["కాకినాడ", "uppada"]),
    ("Visakhapatnam", "Andhra Pradesh", 17.69, 83.30, ["vizag", "విశాఖపట్నం", "rk beach"]),
    ("Gopalpur", "Odisha", 19.26, 84.91, ["ଗୋପାଳପୁର"]),
    ("Puri", "Odisha", 19.80, 85.83, ["ପୁରୀ", "पुरी"]),
    ("Paradip", "Odisha", 20.27, 86.66, ["paradeep", "ପାରାଦୀପ"]),
    ("Chandipur", "Odisha", 21.45, 87.02, ["balasore", "balasore coast"]),
    ("Digha", "West Bengal", 21.63, 87.51, ["দীঘা", "दीघा"]),
    ("Sundarbans", "West Bengal", 21.95, 88.90, ["sagar island", "সুন্দরবন", "gangasagar"]),
    ("Kolkata", "West Bengal", 22.57, 88.36, ["calcutta", "কলকাতা"]),
    ("Veraval", "Gujarat", 20.91, 70.37, ["somnath", "वेरावल"]),
    ("Porbandar", "Gujarat", 21.64, 69.61, ["पोरबंदर"]),
    ("Dwarka", "Gujarat", 22.24, 68.97, ["द्वारका", "okha"]),
    ("Mandvi", "Gujarat", 22.83, 69.35, ["kutch", "kachchh", "mundra"]),
    ("Surat", "Gujarat", 21.17, 72.83, ["dumas", "hazira", "सूरत"]),
    ("Daman", "Daman and Diu", 20.40, 72.83, ["diu", "दमन"]),
    ("Port Blair", "Andaman and Nicobar", 11.62, 92.73, ["andaman", "havelock", "neil island", "पोर्ट ब्लेयर"]),
    ("Car Nicobar", "Andaman and Nicobar", 9.16, 92.82, ["nicobar", "campbell bay"]),
    ("Kavaratti", "Lakshadweep", 10.57, 72.64, ["lakshadweep", "agatti", "minicoy"]),
]


def _build_index():
    index = []
    for name, state, lat, lon, aliases in PLACES:
        rec = {"name": name, "state": state, "lat": lat, "lon": lon}
        for term in [name.lower(), *[a.lower() for a in aliases]]:
            index.append((term, rec))
    # Longest terms first so "fort kochi" wins over "kochi", "port blair" over "blair".
    index.sort(key=lambda t: len(t[0]), reverse=True)
    return index


INDEX = _build_index()


def find_place(text: str) -> dict | None:
    """Return the first gazetteer place mentioned in the text, or None."""
    lowered = f" {text.lower()} "
    for term, rec in INDEX:
        if term.isascii():
            # Word-boundary-ish match for latin terms.
            for sep_l in (" ", "#", "@", "(", "\n", ",", "."):
                if f"{sep_l}{term}" in lowered:
                    idx = lowered.find(f"{sep_l}{term}") + 1 + len(term)
                    nxt = lowered[idx] if idx < len(lowered) else " "
                    if not nxt.isalpha():
                        return rec
        elif term in lowered:
            return rec
    return None


def nearest_place(lat: float, lon: float, max_km: float = 60.0) -> dict | None:
    from .geo import haversine_km

    best, best_d = None, max_km
    for name, state, plat, plon, _ in PLACES:
        d = haversine_km(lat, lon, plat, plon)
        if d < best_d:
            best, best_d = {"name": name, "state": state, "lat": plat, "lon": plon}, d
    return best
