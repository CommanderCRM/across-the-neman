"""Check the two archives produced by npm run package, without network access."""
import json
from pathlib import Path
import unittest
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
VERSION = json.loads((ROOT / "package.json").read_text())["version"]
PREFIX = ROOT / "releases" / f"Neman-{VERSION}"


class DistributionTest(unittest.TestCase):
    def test_notices_and_data(self):
        with ZipFile(f"{PREFIX}.zip") as game, ZipFile(f"{PREFIX}-source.zip") as source:
            for archive in (game, source):
                self.assertIsNone(archive.testzip())
                for name in ("LICENSE", "THIRD_PARTY.md"):
                    self.assertEqual(archive.read(name), (ROOT / name).read_bytes())
            self.assertEqual(game.read("THREE-LICENSE.txt"),
                             (ROOT / "node_modules/three/LICENSE").read_bytes())
            self.assertIn(b"project-osrm.org", game.read("index.html"))
            self.assertIn(b"openstreetmap.org/copyright", game.read("index.html"))
            notice = source.read("assets/ODbL.txt")
            self.assertIn(b"opendatacommons.org/licenses/odbl/1-0/", notice)
            for path in (ROOT / "assets").iterdir():
                if not path.is_file():
                    continue
                key = "assets/" + path.name
                self.assertIn(path.name, source.read("THIRD_PARTY.md").decode())
                self.assertEqual(source.read(key), path.read_bytes())
                if path.suffix == ".json" or path.name == "ODbL.txt":
                    self.assertEqual(game.read("map-source/" + key), source.read(key))
            for key in ("src/network.js", "src/sovetsk.js", "tools/sectors.js"):
                self.assertEqual(game.read("map-source/" + key), source.read(key))
            for name in game.namelist():
                if name.startswith("map-source/") and not name.endswith("/"):
                    self.assertEqual(game.read(name), source.read(name[len("map-source/"):]))


if __name__ == "__main__":
    unittest.main()
