"""Text analytics for citizen reports and social media posts.

Pure-Python pipeline (no ML framework needed):
  * language detection by Unicode script
  * hazard classification: multinomial Naive Bayes + strong-keyword boosting
  * lexicon sentiment (distress vs calm) and urgency scoring
  * heuristic misinformation / rumour risk
  * place extraction from a coastal gazetteer
  * keyword / hashtag extraction for trend analysis
"""
import math
import re
from collections import Counter, defaultdict

from . import gazetteer
from .training_data import KEYWORDS, LABELLED

TOKEN_RE = re.compile(r"[a-z0-9]+|[ऀ-෿‌‍]+")
HASHTAG_RE = re.compile(r"#(\w+)", re.UNICODE)

SCRIPTS = [
    ("hi", 0x0900, 0x097F),  # Devanagari (Hindi, Marathi)
    ("bn", 0x0980, 0x09FF),  # Bengali
    ("gu", 0x0A80, 0x0AFF),  # Gujarati
    ("or", 0x0B00, 0x0B7F),  # Odia
    ("ta", 0x0B80, 0x0BFF),  # Tamil
    ("te", 0x0C00, 0x0C7F),  # Telugu
    ("kn", 0x0C80, 0x0CFF),  # Kannada
    ("ml", 0x0D00, 0x0D7F),  # Malayalam
]
LANGUAGE_NAMES = {
    "en": "English", "hi": "Hindi", "bn": "Bengali", "gu": "Gujarati", "or": "Odia",
    "ta": "Tamil", "te": "Telugu", "kn": "Kannada", "ml": "Malayalam",
}

STOPWORDS = set("""
a an the and or but if is are was were be been being to of in on at by for with from as it its this that these
those there here i me my we our you your he she they them his her their not no do does did done have has had
so too very just can will would should could may might also than then into over out up down near about all
any some more most much many such what which who whom when where why how today now please get got going go
one two its im dont cant ka ki ke hai hain se mein ko par aur bhi
में का की के है हैं से को पर और नहीं मत गए गया गई रहे रही रहा लोग आज बहुत
இருந்து வேண்டாம் மக்கள் ഇന്ന്
""".split())


def _place_terms() -> set[str]:
    terms = set()
    for name, _state, _lat, _lon, aliases in gazetteer.PLACES:
        for t in [name, *aliases]:
            terms.update(tokenize_plain(t))
    return terms


def tokenize_plain(text: str) -> list[str]:
    return TOKEN_RE.findall(text.lower())

NEGATIVE = {
    "scared", "panic", "panicking", "terrified", "fear", "afraid", "help", "trapped", "dead", "death", "died",
    "missing", "destroyed", "damage", "damaged", "danger", "dangerous", "worst", "horrible", "terrible",
    "loss", "lost", "collapsed", "collapsing", "washed", "drowned", "injured", "stranded", "devastated",
    "crying", "sos", "emergency", "flooded", "evacuate", "fleeing", "disaster", "chaos",
    "डर", "मदद", "खतरा", "भयानक", "बचाओ", "नुकसान", "உதவி", "பயம்", "ஆபத்து", "ഭയം", "സഹായം", "അപകടം",
    "সাহায্য", "ভয়", "khatra", "madad", "bachao", "dar",
}
POSITIVE = {
    "safe", "calm", "normal", "rescued", "relief", "thank", "thanks", "restored", "fine", "beautiful",
    "enjoying", "peaceful", "okay", "ok", "receding", "improving", "cleared", "reopened", "great", "good",
    "सुरक्षित", "शांत", "பாதுகாப்பாக", "அமைதி", "സുരക്ഷിതം", "surakshit",
}
URGENT = {
    "help", "urgent", "sos", "emergency", "trapped", "evacuate", "immediately", "stranded", "rescue",
    "missing", "now", "asap", "hurry", "run", "मदद", "बचाओ", "तुरंत", "உதவி", "உடனே", "സഹായം", "ഉടൻ", "madad", "bachao",
}
RUMOUR_PHRASES = [
    "forward this", "forward to", "share before", "share this", "whatsapp", "rumour", "rumor", "unconfirmed",
    "heard that", "i heard", "nasa says", "nasa", "100 feet", "end of the world", "government hiding",
    "they are hiding", "viral", "they say", "sunte hain", "suna hai", "fake", "hoax", "prediction", "predicted",
    "astrologer", "100%", "confirmed by sources", "breaking!!!", "आगे भेजें", "फॉरवर्ड",
]


def tokenize(text: str) -> list[str]:
    return TOKEN_RE.findall(text.lower())


def detect_language(text: str) -> str:
    counts: Counter = Counter()
    for ch in text:
        cp = ord(ch)
        for code, lo, hi in SCRIPTS:
            if lo <= cp <= hi:
                counts[code] += 1
                break
    if counts:
        return counts.most_common(1)[0][0]
    return "en"


def _features(text: str) -> list[str]:
    toks = tokenize(text)
    return toks + [f"{a}_{b}" for a, b in zip(toks, toks[1:])]


def _keyword_hits(text: str) -> dict[str, int]:
    lowered = text.lower()
    hits: dict[str, int] = {}
    for label, terms in KEYWORDS.items():
        n = 0
        for term in terms:
            if term.isascii():
                if re.search(rf"(?<![a-z]){re.escape(term)}(?![a-z])", lowered):
                    n += 1
            elif term in lowered:
                n += 1
        if n:
            hits[label] = n
    return hits


class HazardClassifier:
    KW_BONUS = 3.0

    def __init__(self, examples: list[tuple[str, str]]):
        self.class_counts: Counter = Counter()
        self.token_counts: dict[str, Counter] = defaultdict(Counter)
        self.vocab: set[str] = set()
        for text, label in examples:
            self.class_counts[label] += 1
            feats = _features(text)
            self.token_counts[label].update(feats)
            self.vocab.update(feats)
        self.labels = sorted(self.class_counts)
        self.total_tokens = {c: sum(self.token_counts[c].values()) for c in self.labels}
        self.n_docs = sum(self.class_counts.values())

    def predict_proba(self, text: str) -> dict[str, float]:
        feats = [f for f in _features(text) if f in self.vocab]
        hits = _keyword_hits(text)
        v = len(self.vocab)
        scores = {}
        for c in self.labels:
            s = math.log(self.class_counts[c] / self.n_docs)
            denom = self.total_tokens[c] + v
            for f in feats:
                s += math.log((self.token_counts[c][f] + 1) / denom)
            s += self.KW_BONUS * hits.get(c, 0)
            scores[c] = s
        if hits:
            # Explicit hazard vocabulary makes "none" much less likely.
            scores["none"] -= self.KW_BONUS * sum(hits.values())
        # Temperature keeps probabilities from collapsing to 0/1 on long texts.
        temp = max(1.0, math.sqrt(len(feats) or 1))
        m = max(scores.values())
        exps = {c: math.exp((s - m) / temp) for c, s in scores.items()}
        z = sum(exps.values())
        return {c: e / z for c, e in exps.items()}

    def classify(self, text: str) -> tuple[str, float, float]:
        """Return (best hazard label, confidence in that label, relevance = 1 - P(none))."""
        probs = self.predict_proba(text)
        relevance = 1.0 - probs.get("none", 0.0)
        hazard_probs = {c: p for c, p in probs.items() if c != "none"}
        best = max(hazard_probs, key=hazard_probs.get)
        conf = hazard_probs[best] / max(relevance, 1e-9)
        if not _keyword_hits(text) and sentiment(text) > 0:
            # Upbeat posts with no hazard vocabulary ("great day surfing") are rarely reports.
            relevance *= 0.7
        if relevance < 0.5:
            return "none", 1.0 - relevance, relevance
        return best, conf, relevance


CLASSIFIER = HazardClassifier(LABELLED)
PLACE_TERMS = _place_terms()


def sentiment(text: str) -> float:
    toks = tokenize(text)
    lowered = text.lower()
    neg = sum(1 for t in toks if t in NEGATIVE) + sum(1 for w in NEGATIVE if not w.isascii() and w in lowered)
    pos = sum(1 for t in toks if t in POSITIVE) + sum(1 for w in POSITIVE if not w.isascii() and w in lowered)
    if text.count("!") >= 2:
        neg += 1
    if neg == pos == 0:
        return 0.0
    return round((pos - neg) / (pos + neg), 3)


def urgency(text: str) -> float:
    toks = tokenize(text)
    lowered = text.lower()
    hits = sum(1 for t in toks if t in URGENT) + sum(1 for w in URGENT if not w.isascii() and w in lowered)
    letters = [c for c in text if c.isascii() and c.isalpha()]
    caps_ratio = sum(1 for c in letters if c.isupper()) / len(letters) if len(letters) > 15 else 0.0
    score = 0.25 * hits + 0.1 * min(text.count("!"), 4) + (0.3 if caps_ratio > 0.6 else 0.0)
    return round(min(1.0, score), 3)


def misinformation_risk(text: str, has_location: bool) -> float:
    lowered = text.lower()
    score = 0.0
    score += 0.3 * sum(1 for p in RUMOUR_PHRASES if p in lowered)
    if text.count("!") >= 3:
        score += 0.15
    if not has_location:
        score += 0.15
    if re.search(r"\b\d{3,}\s*(feet|ft|metre|meter|m)\b", lowered):
        score += 0.2  # implausibly precise / huge wave heights are a common rumour signal
    return round(min(1.0, score), 3)


def keywords(text: str, limit: int = 8) -> list[str]:
    """Hashtags plus content words; place names are left out (they are tracked separately)."""
    tags = [f"#{t.lower()}" for t in HASHTAG_RE.findall(text)]
    toks = [t for t in tokenize(text)
            if t not in STOPWORDS and t not in PLACE_TERMS and len(t) > 2 and not t.isdigit()]
    seen, out = set(), []
    for t in tags + toks:
        if t not in seen:
            seen.add(t)
            out.append(t)
    return out[:limit]


def analyse(text: str, lat: float | None = None, lon: float | None = None) -> dict:
    """Full pipeline for one piece of text. Returns a dict ready to store."""
    hazard, conf, relevance = CLASSIFIER.classify(text)
    place = gazetteer.find_place(text)
    if place is None and lat is not None and lon is not None:
        place = gazetteer.nearest_place(lat, lon)
    if lat is None and place is not None:
        lat, lon = place["lat"], place["lon"]
    return {
        "language": detect_language(text),
        "hazard_type": hazard,
        "confidence": round(conf, 3),
        "relevance": round(relevance, 3),
        "sentiment": sentiment(text),
        "urgency": urgency(text),
        "misinfo_score": misinformation_risk(text, has_location=place is not None),
        "place": place["name"] if place else None,
        "lat": lat,
        "lon": lon,
        "keywords": keywords(text),
    }
