"""Small offline import fixture. No OSM downloads or elevation tiles needed."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

TOOLS = Path(__file__).resolve().parents[1] / "tools"
XML = """<osm>
  <node id="1" lat="55.08" lon="21.906"/>
  <node id="2" lat="55.08" lon="21.9058"/>
  <node id="3" lat="55.0799" lon="21.9058"/>
  <node id="4" lat="55.0799" lon="21.906"/>
  <way id="5"><nd ref="1"/><nd ref="2"/><tag k="highway" v="service"/></way>
  <way id="6"><nd ref="2"/><nd ref="1"/><tag k="highway" v="service"/></way>
  <way id="7"><nd ref="1"/><nd ref="3"/><tag k="highway" v="service"/>
    <tag k="access" v="private"/></way>
  <way id="8"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="4"/><nd ref="1"/>
    <tag k="building" v="yes"/><tag k="building:levels" v="3"/></way>
</osm>"""


class ImportTest(unittest.TestCase):
    def test_import_without_height_tile(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "osm.xml").write_text(XML)
            base = root / "route.json"
            base.write_text('{"roads":[],"houses":[]}')
            for script in ("infill.py", "sovetsk_blocks.py"):
                subprocess.run(
                    [sys.executable, TOOLS / script, "osm.xml", "--base", "."],
                    cwd=root, check=True,
                )
            out = root / "map-output"
            self.assertEqual(json.loads((out / "infill.json").read_text()),
                             [[4, [[0, 0], [12.8, 0]]]])
            blocks = json.loads((out / "sovetsk.json").read_text())
            self.assertEqual([(n, len(p)) for n, p in blocks], [(3, 4)])
            self.assertEqual(base.read_text(), '{"roads":[],"houses":[]}')


if __name__ == "__main__":
    unittest.main()
