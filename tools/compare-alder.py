"""Compare two Foundry asset folders after the Alder 49 palette exercise."""
import gzip
import json
import struct
import sys
from pathlib import Path


def check(condition, message):
    if not condition:
        raise SystemExit("FAIL: " + message)


def read_faces(folder):
    payload = gzip.decompress((folder / "city-faces.gz").read_bytes())
    offset = 0
    result = {}
    while offset < len(payload):
        check(offset + 8 <= len(payload), "short header")
        template, count = struct.unpack_from("<II", payload, offset)
        offset += 8
        end = offset + 14 * count
        check(end <= len(payload) and template not in result, "invalid face section")
        result[template] = payload[offset:end]
        offset = end
    return result


def main(before, after):
    layout_a, layout_b = [json.loads((p / "layout.json").read_text(encoding="utf8"))
                          for p in (before, after)]
    check(layout_a == layout_b, "layout or cell totals changed")
    bits_a, bits_b = [gzip.decompress((p / "solids.gz").read_bytes())
                      for p in (before, after)]
    check(bits_a == bits_b, "occupancy changed")
    old, new = read_faces(before), read_faces(after)
    ids = {lot["template"] for lot in layout_a}
    check(old.keys() == new.keys() == ids, "unexpected template IDs")
    changed = sorted(i for i in old if old[i] != new[i])
    check(changed == [49], f"expected only template 49, saw {changed}")
    a, b = old[49], new[49]
    check(len(a) == len(b), "quad count changed")
    colors = 0
    for start in range(0, len(a), 14):
        # Sixteen-bit fields are little-endian. The high byte of field 6
        # holds red, preceded by the low byte containing the face direction.
        check(a[start:start+11] == b[start:start+11], "geometry or normal changed")
        colors += a[start+11:start+14] != b[start+11:start+14]
    print(f"PASS: {colors:,} of {len(a)//14:,} quads recolored on template 49")
    print(f"{len(old)-1} other site meshes, layout, occupancy and face geometry unchanged")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("Usage: python compare-alder.py BEFORE_ASSETS AFTER_ASSETS")
    main(Path(sys.argv[1]), Path(sys.argv[2]))
