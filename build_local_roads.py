"""Build a viewport grid from the national tier-3 OpenStreetMap snapshot."""
import json
import math
from collections import Counter, defaultdict
from pathlib import Path

STEP = 0.125
CLASSES = {"unclassified", "residential", "track", "service", "path"}


def key(x, y):
    return f"{x}-{y}"


def build(data):
    meta = json.loads((data / "meta.json").read_text())
    source_files = meta["files"]["3"]
    if not source_files:
        raise ValueError("No national local-road shards")
    tiles, unique, counts = defaultdict(list), set(), Counter()
    for source in source_files:
        layer = json.loads((data / source).read_text())
        if not layer["features"]:
            raise ValueError(f"Empty source shard: {source}")
        for feature in layer["features"]:
            props = feature["properties"]
            coords = feature["geometry"]["coordinates"]
            way = props["id"]
            cls = props["cls"]
            if way in unique or cls not in CLASSES or len(coords) < 2:
                raise ValueError(f"Invalid or duplicate local way: {way}")
            unique.add(way)
            counts[cls] += 1
            # Index every cell crossed by a segment's box, retaining whole ways
            # for inspection, export and exact viewport clipping in the viewer.
            cells = set()
            for (x0, y0), (x1, y1) in zip(coords, coords[1:]):
                for x in range(math.floor(min(x0, x1) / STEP), math.floor(max(x0, x1) / STEP) + 1):
                    for y in range(math.floor(min(y0, y1) / STEP), math.floor(max(y0, y1) / STEP) + 1):
                        cells.add(key(x, y))
            row = json.dumps(feature, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
            for cell in cells:
                tiles[cell].append(row)
    if set(counts) != CLASSES:
        raise ValueError(f"Missing local-road classes: {counts}")
    stats = json.loads((data / "stats.json").read_text()) if (data / "stats.json").exists() else {}
    if stats.get("updated") == meta["updated"]:
        expected = sum(stats["classes"][cls]["total"]["ways"] for cls in CLASSES)
        if expected != len(unique):
            raise ValueError(f"Expected {expected} local ways, got {len(unique)}")
    for old in data.glob("local-roads-*-*.geojson"):
        old.unlink()
    for cell, rows in sorted(tiles.items()):
        (data / f"local-roads-{cell}.geojson").write_text(
            '{"type":"FeatureCollection","features":[' + ",".join(rows) + "]}",
            encoding="utf-8",
        )
    manifest = dict(version=1, step=STEP, updated=meta["updated"], ways=len(unique),
                    counts=dict(counts), tiles=sorted(tiles))
    (data / "local-roads-grid.json").write_text(json.dumps(manifest, separators=(",", ":")), encoding="utf-8")
    print(f"Validated {len(unique):,} local ways across {len(tiles)} grid cells: {dict(counts)}")


if __name__ == "__main__":
    build(Path("data"))
