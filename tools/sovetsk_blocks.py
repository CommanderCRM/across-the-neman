"""Extract neighbouring footprints from the local OSM XML for the two new streets."""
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
existing = json.loads((args.base / "route.json").read_text())["houses"]
known = {(round(x, 1), round(y, 1)) for _, poly in existing for x, y in poly}
blocks = []
for _, tags, points in load_map(args.xml)[2]:
    if not tags.get("building") or len(points) < 4 or points[0] != points[-1]:
        continue
    poly = [(round(x, 1), round(y, 1)) for x, y in points[:-1]]
    x, y = poly[0]
    if not (-510 < x < 30 and -180 < y < 240 or 1070 < x < 1670 and -850 < y < -330):
        continue
    if sum(pt in known for pt in poly) >= 2:
        continue
    area = abs(sum(u * poly[i-1][1] - v * poly[i-1][0] for i,(u,v) in enumerate(poly))) / 2
    if 48 < area < 2400:
        height = tags.get("building:levels", "")
        blocks.append([int(height) if height.isdigit() else 2, poly])
(args.out / "sovetsk.json").write_text(json.dumps(blocks, separators=(",", ":"))+"\n")
print(len(blocks), "additional OSM footprints before filtering")
