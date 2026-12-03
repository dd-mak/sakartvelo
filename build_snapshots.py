"""Build the bundled study windows from a Geofabrik Georgia OSM PBF."""

import argparse
import gzip
import json
import re
from pathlib import Path

import osmium

HIGHWAY = re.compile(
    r"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|"
    r"living_street|service|track|path|footway|cycleway|pedestrian|bridleway|steps|"
    r"road|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link)$"
)
RAILWAYS = {"rail", "light_rail", "tram", "subway", "narrow_gauge"}
SERVICES = {
    "school", "kindergarten", "clinic", "hospital", "pharmacy", "library",
    "community_centre",
}
TAGS = ("highway", "railway", "amenity", "name", "surface", "maxspeed", "lit", "foot", "access")


def overlaps(a, b):
    return a[0] <= b[2] and a[2] >= b[0] and a[1] <= b[3] and a[3] >= b[1]


class Extract(osmium.SimpleHandler):
    def __init__(self, areas):
        super().__init__()
        self.areas = areas
        self.items = {name: [] for name in areas}

    def node(self, node):
        amenity = node.tags.get("amenity")
        if amenity not in SERVICES or not node.location.valid():
            return
        lon, lat = node.location.lon, node.location.lat
        for name, area in self.areas.items():
            if overlaps((lon, lat, lon, lat), area):
                self.items[name].append(
                    {"type": "node", "id": node.id, "lon": lon, "lat": lat,
                     "tags": {"amenity": amenity}}
                )

    def way(self, way):
        tags = {key: way.tags[key] for key in TAGS if key in way.tags}
        transport = HIGHWAY.fullmatch(tags.get("highway", "")) or tags.get("railway") in RAILWAYS
        service = tags.get("amenity") in SERVICES
        if not (transport or service):
            return
        geometry = [
            {"lon": node.lon, "lat": node.lat} if node.location.valid() else None
            for node in way.nodes
        ]
        points = [point for point in geometry if point is not None]
        if not points:
            return
        x = [point["lon"] for point in points]
        y = [point["lat"] for point in points]
        bounds = min(x), min(y), max(x), max(y)
        for name, area in self.areas.items():
            if not overlaps(bounds, area):
                continue
            record = {"type": "way", "id": way.id, "tags": tags}
            if service:
                record["center"] = {
                    "lon": (bounds[0] + bounds[2]) / 2,
                    "lat": (bounds[1] + bounds[3]) / 2,
                }
            if transport:
                record.update(geometry=geometry, nodes=[node.ref for node in way.nodes])
            self.items[name].append(record)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pbf", type=Path)
    parser.add_argument("--timestamp", help="Source snapshot date if absent from the PBF header")
    args = parser.parse_args()
    root = Path(__file__).resolve().parent
    areas = json.loads((root / "study-areas.json").read_text())
    reader = osmium.io.Reader(str(args.pbf))
    timestamp = args.timestamp or reader.header().get("osmosis_replication_timestamp")
    reader.close()
    if not timestamp:
        parser.error("Supply the source snapshot date with --timestamp")
    extract = Extract(areas)
    extract.apply_file(str(args.pbf), locations=True)
    for name, items in extract.items.items():
        if not any(item.get("geometry") and item["tags"].get("highway") for item in items):
            raise SystemExit(f"Missing mapped roads in {name}")
    output = root / "data"
    output.mkdir(exist_ok=True)
    for name, items in extract.items.items():
        payload = {"osm3s": {"timestamp_osm_base": timestamp}, "elements": items}
        compact = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode()
        (output / f"{name}.json.gz").write_bytes(gzip.compress(compact, mtime=0))
        print(name, len(items), timestamp)


if __name__ == "__main__":
    main()
