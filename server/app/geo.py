import math

EARTH_RADIUS_KM = 6371.0088


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dphi = p2 - p1
    dlmb = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dlmb / 2) ** 2
    return 2 * EARTH_RADIUS_KM * math.asin(math.sqrt(a))


# Rough bounding box of India's coastline incl. Andaman & Nicobar and Lakshadweep.
INDIA_BBOX = (5.0, 66.0, 25.5, 95.0)  # min_lat, min_lon, max_lat, max_lon


def in_service_area(lat: float, lon: float) -> bool:
    min_lat, min_lon, max_lat, max_lon = INDIA_BBOX
    return min_lat <= lat <= max_lat and min_lon <= lon <= max_lon
