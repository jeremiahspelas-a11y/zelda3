"""Build a private Light World threshold contact sheet from registered native entrances."""
import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw
import yaml

ap = argparse.ArgumentParser(description=__doc__)
ap.add_argument("--source", type=Path, required=True, help="Local checkout containing the native overworld records")
ap.add_argument("--world", type=Path, required=True, help="Private world atlas folder")
ap.add_argument("--out", type=Path, required=True, help="Private review output; do not commit generated sprite crops")
args = ap.parse_args()
args.out.mkdir(parents=True, exist_ok=True)
layout = json.loads((args.world / "overworld-light.json").read_text())
owners = {row["id"]: row for row in layout["screens"] if row["owner"] == row["id"]}
image = Image.open(args.world / layout["full"]).convert("RGB")

rows = []
seen = set()
for area, screen in sorted(owners.items()):
    native = yaml.safe_load((args.source / "assets" / "overworld" / f"overworld-{area}.yaml").read_text())
    for e in native.get("Entrances", []):
        x, y = screen["x"] + e["x"] * 16, screen["y"] + e["y"] * 16
        row = {"area": area, "entry": e["entrance_id"], "x": x, "y": y}
        key = (area, e["entrance_id"], x, y)
        if key in seen:
            continue
        seen.add(key)
        rows.append(row)
        for a in native.get("Exits", []):
            d = a.get("door")
            if d and d[1] == e["x"] and abs(d[2] - e["y"]) <= 1:
                row.setdefault("exitDoorTypes", [])
                if d[0] not in row["exitDoorTypes"]:
                    row["exitDoorTypes"].append(d[0])
for j in range(0, len(rows), 36):
    batch = rows[j:j + 36]
    w, h = 132, 150
    sheet = Image.new("RGB", (w * 6, h * ((len(batch) + 5) // 6)), "#17281f")
    text = ImageDraw.Draw(sheet)
    for i, row in enumerate(batch):
        x, y = row["x"], row["y"]
        u, v = i % 6 * w, i // 6 * h
        img = image.crop((x - 24, y - 36, x + 40, y + 30)).resize((128, 132), Image.Resampling.NEAREST)
        mark = ImageDraw.Draw(img)
        mark.line([(48, 78), (48, 88)], fill="#ffda39", width=2)
        mark.line([(80, 78), (80, 88)], fill="#ffda39", width=2)
        sheet.paste(img, (u, v))
        text.text((u + 4, v + 134), f'A{row["area"]} / E{row["entry"]}  {x},{y}', fill="#fff7df")
    sheet.save(args.out / f"thresholds-{j // 36 + 1}.png")
(args.out / "entrance-review.json").write_text(json.dumps(rows, indent=2) + "\n")
print(f"{len(rows)} distinct exterior entrance locations; not a count of door meshes.")
