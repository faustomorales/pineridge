# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["resvg-py>=0.2,<1", "pillow>=11,<13"]
# ///
"""Export refined.svg as two aligned black PNGs with transparent backgrounds.

Run from any directory: uv run /path/to/tshirt/export_layers.py
Outputs are written to tshirt/output/ with the SVG's full canvas preserved.
"""
from copy import deepcopy
from io import BytesIO
from pathlib import Path
import xml.etree.ElementTree as ET

from PIL import Image
import resvg_py

HERE = Path(__file__).resolve().parent
SOURCE = HERE / "refined.svg"
OUTPUT = HERE / "output"
SVG = "http://www.w3.org/2000/svg"
LAYERS = {"needles": "leaves", "cones-and-branches": "branches"}
RENDER_WIDTH = 2960


def main():
    root = ET.parse(SOURCE).getroot()
    groups = {group.get("id"): group for group in root.findall(f"{{{SVG}}}g")}
    missing = LAYERS.keys() - groups.keys()
    if missing:
        raise ValueError(f"Missing SVG groups: {', '.join(sorted(missing))}")
    OUTPUT.mkdir(parents=True, exist_ok=True)
    ET.register_namespace("", SVG)
    for group_id, name in LAYERS.items():
        layer = deepcopy(root)
        for group in layer.findall(f"{{{SVG}}}g"):
            if group.get("id") != group_id:
                layer.remove(group)
        # Render the original styles, then use only alpha so Inkscape's inline
        # fills cannot override black. This also preserves antialiased edges.
        png = resvg_py.svg_to_bytes(svg_string=ET.tostring(layer, encoding="unicode"),
                                   width=RENDER_WIDTH, dpi=96)
        alpha = Image.open(BytesIO(png)).convert("RGBA").getchannel("A")
        image = Image.new("RGBA", alpha.size, (0, 0, 0, 0))
        image.putalpha(alpha)
        destination = OUTPUT / f"refined-{name}.png"
        image.save(destination)
        print(destination)


if __name__ == "__main__":
    main()
