import itertools
import json
import math

from argparse import ArgumentParser
from functools import partial
from pathlib import Path
from geo import alt as sample_height, load_map

parser = ArgumentParser(description="Extract the main route and address data")
parser.add_argument("inputs", type=Path, help="directory with osm.xml, east.xml and alt.gz")
parser.add_argument("--out", type=Path, default=Path("map-output"))
args = parser.parse_args()
out = args.out
out.mkdir(parents=True, exist_ok=True)
alt = partial(sample_height, filename=args.inputs / "alt.gz")

_, _, ways = load_map(args.inputs / "osm.xml")
_, _, eastern_ways = load_map(args.inputs / "east.xml")
ways_by_id = {i: (t, p) for i, t, p in ways + eastern_ways}
route = []
# Negative OSM IDs indicate traversal in reverse order.
route_ids = [
    "1227782580",
    "193845542",
    "765538423",
    "1227782582",
    "765538424",
    "1227782583",
    "765538428",
    "68268756",
    "1227782586",
    "1227782587",
    "-153220472",
    "568482086",
    "153310815",
    "568482084",
    "196885995",
    "-907748733",
    "-256073017",
    "-256073018",
    "-708904980",
    "-708904981",
    "-708904983",
    "-708904982",
    "-188586967",
    "-188586969",
    "-335820626",
    "-335820628",
    "-255818967",
    "135703438",
    "335820627",
    "4998027",
    "-616370378",
    "-36823080",
    "626276442",
    "187771197",
    "626276441",
    "498235326",
    "498235325",
    "68015168",
    "-292443238",
    "-757910070",
    "67826886",
    "749215046",
    "1054530070",
]
for k in route_ids:
    p = ways_by_id[k.strip("-")][1][:: (-1 if k.startswith("-") else 1)]
    if k == "-757910070":
        p = p[:9]
    if route:
        assert math.dist(route[-1], p[0]) < 1, (k, route[-1], p[0])
    route.extend(p[1:] if route else p)
    if k in [
        "4998027",
        "-36823080",
        "-616370378",
        "-188586967",
        "-757910070",
        "67826886",
        "749215046",
    ]:
        print(k, sum(map(math.dist, route, route[1:])))
distances = [0]
for a, b in itertools.pairwise(route):
    distances.append(distances[-1] + math.dist(a, b))


def point(s):
    i = next(
        (i for i in range(len(distances) - 1) if distances[i + 1] > s),
        len(distances) - 2,
    )
    return [
        a + (b - a) * (s - distances[i]) / (distances[i + 1] - distances[i])
        for a, b in zip(route[i], route[i + 1])
    ]


print([(s, alt(*point(s))) for s in range(0, int(distances[-1]), 250)])


def real(s):
    return s if s < 300 else (300 + (s - 300) / 0.21 if s < 1812 else s + 5688)


def local(q, s):
    if s >= 1812:
        return q
    base = point(7500)
    return [
        round(a + 0.21 * (b - a) + (c - b), 2)
        for a, b, c in zip(base, point(300 if s < 300 else real(s)), q)
    ]


path = []
for s in range(-100, 4301, 5):
    q = point(real(s))
    u, v = point(real(s) - 5), point(real(s) + 5)
    dx, dy = [(b - a) / math.dist(u, v) for a, b in zip(u, v)]
    heights = [alt(q[0] + dy * w, q[1] - dx * w) for w in range(-300, 301, 30)]
    path.append([*(round(a, 2) for a in local(q, s)), *heights])
buildings = []
roads = []
addresses = []
for i, (t, p) in ways_by_id.items():
    if not p:
        continue
    x, y = p[0]
    if min(math.dist((x, y), point(s)) for s in range(0, 10200, 150)) > 510:
        continue
    if y < -5920 and x > -650:
        s = 0
    elif y > -1230 and x > -1250:
        s = 2000
    else:
        continue
    points = [[round(a, 1) for a in local(q, s)] for q in p]
    if "building" in t and p[0] == p[-1] and len(p) > 3:
        if t.get("addr:street") and t.get("addr:housenumber"):
            addresses.append([len(buildings), t["addr:street"], t["addr:housenumber"]])
        buildings.append(
            [
                int(t["building:levels"])
                if t.get("building:levels", "").isdigit()
                else (4 if t["building"] == "apartments" else 0),
                points[:-1],
            ]
        )
    elif (
        i not in ("67826886", "749215046", "1054530070")
        and t.get("highway")
        in (
            "residential",
            "tertiary",
            "secondary",
            "unclassified",
            "living_street",
            "service",
        )
        and len(p) > 1
    ):
        roads.append([4 if t["highway"] == "service" else 6, points])
print(len(buildings), len(roads), path[20][:2], path[380][:2])
with open(out / "route.json", "w", encoding="utf-8") as output:
    json.dump(
        {"path": path, "houses": buildings, "roads": roads},
        output,
        separators=(",", ":"),
    )

with open(out / "addresses.json", "w", encoding="utf-8") as output:
    json.dump(addresses, output, separators=(",", ":"), ensure_ascii=False)
