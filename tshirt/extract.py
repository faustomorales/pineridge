# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["vtracer==1.0.0", "numpy>=2.2,<3", "opencv-python-headless>=4.11,<5", "pillow>=11,<13", "resvg-py>=0.2,<1"]
# ///
"""Extract three transparent vector variants: uv run tshirt/extract.py.

The crop and exclusion polygon are specific to the supplied sign photo.
Ink colors are output choices, not original paint specifications.
"""
from argparse import ArgumentParser
from pathlib import Path
import xml.etree.ElementTree as ET

import resvg_py
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import vtracer

HERE = Path(__file__).resolve().parent
SOURCE = HERE / "1041C99C-1751-4B4C-B4BB-0C6757A3C715_1_105_c.jpeg"
CROP = (115, 45, 855, 685)
COLORS = ("#195344", "#71332f")
SVG = "http://www.w3.org/2000/svg"


def clean(mask):
    """Drop isolated flecks and close tiny weathering holes, preserving tips."""
    count, labels, stats, _ = cv2.connectedComponentsWithStats(mask.astype("uint8"), 8)
    keep = np.zeros(count, dtype=bool)
    keep[1:] = stats[1:, cv2.CC_STAT_AREA] >= 7
    result = keep[labels]
    count, labels, stats, _ = cv2.connectedComponentsWithStats((~result).astype("uint8"), 8)
    for label in range(1, count):
        if stats[label, cv2.CC_STAT_AREA] <= 3:
            result[labels == label] = True
    return result


def segment(rgb):
    h, w = rgb.shape[:2]
    roi = np.zeros((h, w), dtype="uint8")
    polygon = np.array([(120, 160), (365, 155), (380, 45), (555, 45),
                        (675, 245), (820, 245), (855, 650), (270, 685),
                        (245, 450), (120, 425)]) - CROP[:2]
    cv2.fillPoly(roi, [polygon], 1)
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    hue, saturation, value = cv2.split(hsv)
    green = (hue > 55) & (hue < 105) & (saturation > 65) & (value < 190)
    brown = ((hue < 18) | (hue > 170)) & (saturation > 65) & (value < 190)
    threshold = [clean(mask & (roi > 0)) for mask in (green, brown)]
    lab = cv2.cvtColor(rgb.astype("float32") / 255, cv2.COLOR_RGB2LAB)
    samples = lab[roi > 0].reshape(-1, 3)
    cv2.setRNGSeed(42)
    _, _, centers = cv2.kmeans(samples, 3, None,
                              (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 100, .01),
                              5, cv2.KMEANS_PP_CENTERS)
    labels = np.argmin(((lab[:, :, None, :] - centers) ** 2).sum(axis=3), axis=2)
    cluster_ids = [int(np.argmin(((centers - np.median(lab[m], axis=0)) ** 2).sum(axis=1)))
                   for m in threshold]
    if len(set(cluster_ids)) != 2:
        raise RuntimeError("Color clusters merged; adjust crop or thresholds.")
    clustered = [clean((labels == i) & (roi > 0)) for i in cluster_ids]
    return {"threshold": threshold, "clustered": clustered, "contours": threshold}


def trace(masks, method, output):
    root = ET.Element(f"{{{SVG}}}svg", {"viewBox": "0 0 740 640",
                              "width": "10in", "height": f"{10 * 640 / 740:.6f}in"})
    ET.SubElement(root, "title").text = "Pine branch and three pinecones"
    ET.SubElement(root, "desc").text = f"Two transparent ink layers; {method} extraction from a sign photograph."
    for name, color, mask in zip(("needles", "cones-and-branches"), COLORS, masks):
        group = ET.SubElement(root, "g", {"id": name, "fill": color})
        if method == "contours":
            contours, _ = cv2.findContours(mask.astype("uint8"), cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
            paths = []
            for contour in contours:
                points = cv2.approxPolyDP(contour, .55, True).reshape(-1, 2)
                if len(points) >= 3:
                    paths.append("M" + " L".join(f"{x},{y}" for x, y in points) + " Z")
            ET.SubElement(group, "path", {"d": " ".join(paths), "fill-rule": "evenodd"})
        else:
            # Trace at 3x resolution to keep small cone scales from becoming
            # angular when the spline fitter snaps to source-pixel boundaries.
            enlarged = cv2.resize(mask.astype("uint8") * 255, None, fx=3, fy=3,
                                  interpolation=cv2.INTER_CUBIC)
            mask = cv2.GaussianBlur(enlarged, (0, 0), 1.6) >= 128
            group.set("transform", "scale(0.3333333333)")
            rgba = np.full((*mask.shape, 4), 255, dtype="uint8")
            rgba[mask, :3] = 0
            config = vtracer.Config.bw()
            config.filter_speckle = 0
            config.mode = "spline"
            config.length_threshold = 8
            raw = config.convert_pixels(rgba.tobytes(), mask.shape[1], mask.shape[0])
            for path in ET.fromstring(raw):
                if path.tag.rsplit("}", 1)[-1] == "path":
                    path.attrib.pop("fill", None)
                    group.append(path)
    ET.register_namespace("", SVG)
    ET.ElementTree(root).write(output, encoding="utf-8", xml_declaration=True)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, default=SOURCE)
    parser.add_argument("--output-dir", type=Path, default=HERE / "output")
    args = parser.parse_args()
    args.output_dir.mkdir(parents=True, exist_ok=True)
    original = Image.open(args.input).convert("RGB")
    if original.size != (1024, 768):
        parser.error("This crop expects the original 1024 × 768 photograph.")
    cropped = original.crop(CROP)
    variants = segment(np.asarray(cropped))
    panels = [("Source photograph", cropped)]
    for method, masks in variants.items():
        destination = args.output_dir / f"pinecone-{method}.svg"
        trace(masks, method, destination)
        (args.output_dir / f"pinecone-{method}.png").write_bytes(
            resvg_py.svg_to_bytes(svg_path=str(destination), width=1480, height=1280, dpi=96))
        rendered = Image.open(args.output_dir / f"pinecone-{method}.png").convert("RGBA")
        preview = Image.new("RGB", rendered.size, "#f7f7f7")
        preview.paste(rendered, mask=rendered.getchannel("A"))
        panels.append((method.title() + " vector trace", preview.resize((740, 640))))
        print(destination)
    board = Image.new("RGB", (1480, 1360), "#e8e5df")
    draw = ImageDraw.Draw(board)
    font = ImageFont.load_default(size=24)
    for i, (label, panel) in enumerate(panels):
        x, y = (i % 2) * 740, (i // 2) * 680
        draw.text((x + 20, y + 8), label, fill="#222222", font=font)
        board.paste(panel, (x, y + 40))
    board.save(args.output_dir / "comparison.jpg", quality=95)


if __name__ == "__main__":
    main()
