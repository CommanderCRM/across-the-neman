import json
import math

from extract import out, distances, point, route, ways_by_id

cross = []
streets = []
river = []
for t, p in ways_by_id.values():
    if t.get("waterway") == "river" and "Nemunas" in t.get("name", ""):
        river.append(p)
    if (
        t.get("highway")
        not in (
            "primary",
            "secondary",
            "residential",
            "tertiary",
            "unclassified",
            "living_street",
            "service",
            "trunk",
        )
        or t.get("ref") == "A21"
    ):
        continue
    streets.append(
        [4 if t["highway"] == "service" else 7, [[round(x), round(y)] for x, y in p]]
    )
    for j, q in enumerate(p):
        if q not in route:
            continue
        r = distances[route.index(q)]
        s = r if r < 300 else (300 + (r - 300) * 0.21 if r < 7500 else r - 5688)
        for n in [j - 1, j + 1]:
            if n < 0 or n >= len(p) or p[n] in route:
                continue
            u = point(r - 4)
            v = point(r + 4)
            dx, dy = [(b - a) / math.dist(u, v) for a, b in zip(u, v)]
            ex, ey = [(b - a) / math.dist(q, p[n]) for a, b in zip(q, p[n])]
            side = ex * dy - ey * dx
            if abs(side) < 0.43:
                continue
            cross.append(
                [
                    round(s),
                    1 if side > 0 else -1,
                    4 if t["highway"] == "service" else 7,
                    t.get("name", ""),
                ]
            )
print(cross)
with open(out / "gps.json", "w", encoding="utf-8") as output:
    json.dump(
        {
            "cross": cross,
            "streets": streets,
            "river": river,
            "line": [[round(x, 1), round(y, 1)] for x, y in route],
            "distance": distances,
        },
        output,
        separators=(",", ":"),
        ensure_ascii=False,
    )
