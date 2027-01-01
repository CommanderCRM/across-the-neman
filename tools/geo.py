"""Local map projection and elevation sampling for the two OSM extracts."""

import collections
import gzip
from functools import lru_cache
import struct
import xml.etree.ElementTree as ET

ORIGIN_LON, ORIGIN_LAT = 21.906, 55.08
METRES_PER_LON, METRES_PER_LAT = 63800, 111320
TILE_INTERVALS = 3600


def load_map(filename):
    root = ET.parse(filename).getroot()
    points = {
        node.get("id"): (
            (ORIGIN_LON - float(node.get("lon"))) * METRES_PER_LON,
            (ORIGIN_LAT - float(node.get("lat"))) * METRES_PER_LAT,
        )
        for node in root.findall("node")
    }
    ways = [
        (
            way.get("id"),
            {tag.get("k"): tag.get("v") for tag in way.findall("tag")},
            [points[node.get("ref")] for node in way.findall("nd")],
        )
        for way in root.findall("way")
    ]
    return root, points, ways


@lru_cache(maxsize=1)
def read_dem(filename):
    with gzip.open(filename) as tile:
        return tile.read()


def alt(x, y, filename="alt.gz"):
    dem = read_dem(filename)
    # N55E021 starts in the north-west. Each sample is a signed big-endian short.
    row = round((0.92 + y / METRES_PER_LAT) * TILE_INTERVALS)
    column = round((0.906 - x / METRES_PER_LON) * TILE_INTERVALS)
    return struct.unpack_from(">h", dem, 2 * (row * (TILE_INTERVALS + 1) + column))[0]


def describe(points, ways):
    buildings = collections.Counter(
        tags["building"] for _, tags, _ in ways if "building" in tags
    )
    print(len(points), len(ways), buildings.most_common(8))
    for way_id, tags, line in ways:
        if (
            tags.get("highway") in ("trunk", "primary", "secondary")
            or tags.get("waterway") == "river"
            or tags.get("barrier") == "border_control"
        ):
            x, y = line[0]
            print(
                way_id,
                tags.get("name", ""),
                tags.get("ref", ""),
                len(line),
                tuple(map(round, line[0])),
                tuple(map(round, line[-1])),
                alt(x, y) if abs(x) < 4000 and abs(y) < 6000 else "",
            )


if __name__ == "__main__":
    _, pts, ways = load_map("osm.xml")
    describe(pts, ways)
