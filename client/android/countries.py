"""Pack Natural Earth v5.1.2 ne_50m_admin_0_map_units.geojson from stdin for Countries.kt."""

import json
import struct
import sys
from pathlib import Path


def pack(output, iso, polygon):
    xs, ys = zip(*polygon[0])
    # Absolute next polygon offset, bounds, ISO code, then closed rings (exterior first).
    end = output.tell() + 22 + sum(4 + 8 * len(ring) for ring in polygon)
    output.write(struct.pack(">I4f2s", end, min(xs), max(xs), min(ys), max(ys), iso.encode()))
    for ring in polygon:
        assert ring[0] == ring[-1]
        output.write(struct.pack(">I", len(ring)))
        for x, y in ring:
            output.write(struct.pack(">ff", x, y))


source = json.load(sys.stdin)
asset = Path(__file__).parent / "app/src/main/assets/atlas/countries.bin"
with asset.open("wb") as output:
    for feature in source["features"]:
        fields = feature["properties"]
        iso = fields["ISO_A2_EH"]
        if iso == "-99":
            iso = {"SOL": "SO", "CYN": "CY"}.get(fields["ADM0_A3"])
            if not iso:
                continue
        assert len(iso) == 2 and iso.isupper() and iso.isascii()
        geometry = feature["geometry"]
        coordinates = geometry["coordinates"]
        for polygon in [coordinates] if geometry["type"] == "Polygon" else coordinates:
            pack(output, iso, polygon)
