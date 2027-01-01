"""Rebuild assets/dairy.json from OSRM GeoJSON response, OSM XML and two Skadi tiles.
Run from project root: python3 tools/dairy.py route.json vilk.xml N55E021.hgt.gz N55E022.hgt.gz lumpenai.xml
OSRM driving 21.941963,55.121104;22.131075,55.120956 overview=full geometries=geojson
OSM bbox 22.112,55.108,22.145,55.13. No network needed by build or game.
"""

import gzip
import itertools
import json
import math
import struct
import sys
import xml.etree.ElementTree as ET
from bisect import bisect

raw, xml, *tiles, town = sys.argv[1:]
dem = []
for filename in tiles:
    with gzip.open(filename) as tile:
        dem.append(tile.read())


def height(lon, lat):
    return struct.unpack_from(
        ">h",
        dem[int(lon) - 21],
        2 * (round((56 - lat) * 3600) * 3601 + round((lon % 1) * 3600)),
    )[0]


def delta(a, b):
    return (a[0] - b[0]) * 63800, (a[1] - b[1]) * 111320


with open(raw, encoding="utf-8") as source:
    points = json.load(source)["routes"][0]["geometry"]["coordinates"][9:]
coords = [(0, 0)]
length = [0]
real = [0]
for a, b in itertools.pairwise(points):
    k = 1 if a[0] > 22.119 else 0.39
    dx, dy = delta(a, b)
    coords.append((coords[-1][0] + dx * k, coords[-1][1] + dy * k))
    length.append(length[-1] + math.hypot(dx, dy) * k)
    real.append(real[-1] + math.hypot(dx, dy))


def sample(s):
    i = min(len(points) - 2, max(0, bisect(length, s) - 1))
    u = (s - length[i]) / (length[i + 1] - length[i])

    def at(arr):
        return [a + (b - a) * u for a, b in zip(arr[i], arr[i + 1])]

    x, y = at(coords)
    # Ease the split from the original A12 bend and retain a straight approach at the yard.
    f = min(1, s / 115) ** 2 * (3 - 2 * min(1, s / 115))
    return (
        -s * 0.986 * (1 - f) + x * f,
        s * 0.166 * (1 - f) + y * f,
        height(*at(points)),
        real[i] + u * (real[i + 1] - real[i]),
    )


rows = [sample(s) for s in range(0, int(length[-1]), 3)]


def avg(i, r, k):
    return sum(
        rows[min(len(rows) - 1, max(i - r, 0))][k] for i in range(i, i + 2 * r + 1)
    ) / (2 * r + 1)


path = []
for i, row in enumerate(rows):
    x, y = [avg(i, 5, k) if 5 <= i < len(rows) - 5 else row[k] for k in (0, 1)]
    h = avg(min(i, len(rows) - 22), 21, 2)
    path.append([round(v, 2) for v in (x, y, h, row[3])])
root = ET.parse(xml).getroot()
pts = {
    n.get("id"): delta(points[-1], (float(n.get("lon")), float(n.get("lat"))))
    for n in root.findall("node")
}
homes = []
for w in root.findall("way"):
    tags = {k.get("k"): k.get("v") for k in w.findall("tag")}
    if "building" not in tags:
        continue
    p = [pts[n.get("ref")] for n in w.findall("nd")][:-1]
    if len(p) < 3 or not -180 < p[0][0] < 605 or not -250 < p[0][1] < 500:
        continue
    homes.append(
        [[round(x + coords[-1][0], 1), round(y + coords[-1][1], 1)] for x, y in p]
    )
print(path[::300], path[-1], len(homes))
# Keep individual farmsteads full size while compressing gaps between them.
root = ET.parse(town).getroot()
pts = {
    n.get("id"): (float(n.get("lon")), float(n.get("lat")))
    for n in root.findall("node")
}
lots = []
for w in root.findall("way"):
    tags = {k.get("k"): k.get("v") for k in w.findall("tag")}
    if "building" not in tags:
        continue
    nodes = [pts[n.get("ref")] for n in w.findall("nd")][:-1]
    if not 3 <= len(nodes) <= 16 or not 22.023 < nodes[0][0] < 22.051:
        continue
    center = tuple(sum(z) / len(nodes) for z in zip(*nodes))
    x, y = [v * 0.39 for v in delta(points[0], center)]
    p = [
        [round(x + u, 1), round(y + v, 1)] for u, v in [delta(center, n) for n in nodes]
    ]
    radius = max(math.hypot(u - x, v - y) for u, v in p)
    if radius > 18 or any(
        math.hypot(x - a, y - b) < radius + r + 4 for a, b, r in lots
    ):
        continue
    lots.append((x, y, radius))
    homes.append(p)
print("Lumpėnai", len(lots), delta(points[0], (22.03877, 55.10694)))
# Match the projections used for the two groups of buildings.
roads = []
for file, anchor, scale, base in [
    (xml, points[-1], 1, coords[-1]),
    (town, points[0], 0.39, (0, 0)),
]:
    root = ET.parse(file).getroot()
    pts = {
        n.get("id"): delta(anchor, (float(n.get("lon")), float(n.get("lat"))))
        for n in root.findall("node")
    }
    for w in root.findall("way"):
        tags = {k.get("k"): k.get("v") for k in w.findall("tag")}
        kind = tags.get("highway")
        if kind not in (
            "residential",
            "service",
            "unclassified",
            "living_street",
            "secondary",
            "tertiary",
            "footway",
            "pedestrian",
            "track",
        ):
            continue
        width = (
            2
            if kind in ("footway", "pedestrian")
            else 4
            if kind in ("service", "track")
            else 6
        )
        line = [
            [round(base[0] + x * scale, 1), round(base[1] + y * scale, 1)]
            for x, y in (pts[n.get("ref")] for n in w.findall("nd"))
        ]
        roads.append([width, line])
print("Roads", len(roads))
with open("assets/dairy.json", "w", encoding="utf-8") as output:
    json.dump(
        {"path": path, "homes": homes, "roads": roads},
        output,
        separators=(",", ":"),
    )
