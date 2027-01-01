"""Inspect the eastern OSM extract using the same projection as the main map."""

from geo import describe, load_map

root, pts, ways = load_map("east.xml")
if __name__ == "__main__":
    describe(pts, ways)
