"""Supplement the uncompressed part of the map with local OSM streets and paths."""
import json
from argparse import ArgumentParser
from pathlib import Path
from geo import load_map

parser = ArgumentParser(description=__doc__)
parser.add_argument("xml", type=Path)
parser.add_argument("--out", type=Path, default=Path("map-output"))
parser.add_argument("--base", type=Path, default=Path(__file__).resolve().parents[1] / "assets")
args = parser.parse_args()
args.out.mkdir(parents=True, exist_ok=True)
base = json.loads((args.base / "route.json").read_text())
known = {tuple(map(tuple, p)) for _, p in base["roads"]}
widths = {"service": 4, "living_street": 4, "residential": 6, "unclassified": 6,
          "footway": 2, "path": 2, "pedestrian": 2}
roads = []
for _, tags, points in load_map(args.xml)[2]:
    width = widths.get(tags.get("highway"))
    if not width or len(points) < 2 or tags.get("area") == "yes":
        continue
    if tags.get("bridge") or tags.get("tunnel") or tags.get("access") == "private":
        continue
    year = tags.get("start_date", "")[:4]
    if year.isdigit() and int(year) > 1999:
        continue
    if not all(-500 < x < 1660 and -1180 < y < 230 for x,y in points):
        continue
    line = tuple((round(x,1),round(y,1)) for x,y in points)
    if line in known or line[::-1] in known:
        continue
    known.add(line)
    roads.append([width,line])
(args.out / "infill.json").write_text(json.dumps(roads, separators=(",",":"))+"\n")
print(len(roads), "additional ways before clipping")
