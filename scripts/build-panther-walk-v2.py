"""Build the transparent panther walk atlases from the six retouched sprite sheets.

Run with a Python environment that has Pillow installed. Source sheets live outside
public/ so the site only deploys the compressed atlases and poster.
"""

from __future__ import annotations

import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "artwork/panther/video-walk-v2"
OUTPUT = ROOT / "public/panther/video-walk-v2"
SHEETS = [SOURCE / f"frames-{start:02d}-{start + 3:02d}.png" for start in range(1, 25, 4)]
CELL = (887, 443)
SUBJECT = (80, 60, 780, 315)
VARIANTS = (384, 640, 1024)


def retouched_frames() -> list[Image.Image]:
    frames: list[Image.Image] = []
    for path in SHEETS:
        sheet = Image.open(path).convert("RGBA")
        if sheet.size != (1774, 887):
            raise ValueError(f"Unexpected size for {path.name}: {sheet.size}")
        for index in range(4):
            x = index % 2 * CELL[0]
            y = index // 2 * 444
            frame = sheet.crop((x, y, x + CELL[0], y + CELL[1]))
            # The edit model varied its framing slightly between batches. Align
            # the cutout, rather than letting the entire animal jump on scroll.
            alpha = frame.getchannel("A")
            bounds = alpha.point(lambda value: 255 if value > 20 else 0).getbbox()
            if bounds is None:
                raise ValueError(f"Empty frame {path.name}, index {index}")
            cutout = frame.crop(bounds).resize(SUBJECT[2:], Image.Resampling.LANCZOS)
            # Colored edge pixels are remnants of the grass in the recording.
            pixels = cutout.load()
            for py in range(cutout.height):
                for px in range(cutout.width):
                    red, green, blue, opacity = pixels[px, py]
                    if 0 < opacity < 230:
                        gray = round(0.299 * red + 0.587 * green + 0.114 * blue)
                        pixels[px, py] = (gray, gray, gray, opacity)
            canvas = Image.new("RGBA", CELL, (0, 0, 0, 0))
            canvas.alpha_composite(cutout, SUBJECT[:2])
            frames.append(canvas)
    if len(frames) != 24:
        raise ValueError(f"Expected 24 frames, got {len(frames)}")
    return frames


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    frames = retouched_frames()
    poster = frames[0].resize((1024, 512), Image.Resampling.LANCZOS)
    poster.save(OUTPUT / "poster.webp", "WEBP", quality=94, method=6)
    for width in VARIANTS:
        height = width // 2
        atlas = Image.new("RGBA", (width * 4, height * 6), (0, 0, 0, 0))
        for index, frame in enumerate(frames):
            atlas.alpha_composite(
                frame.resize((width, height), Image.Resampling.LANCZOS),
                ((index % 4) * width, (index // 4) * height),
            )
        atlas.save(OUTPUT / f"atlas-{width}.webp", "WEBP", quality=92, method=6)
    manifest = {
        "version": 1,
        "frameCount": len(frames),
        "columns": 4,
        "rows": 6,
        "travelInFrameWidths": 0.5384615384615385,
        "variants": [
            {
                "width": width,
                "height": width // 2,
                "pages": [f"/panther/video-walk-v2/atlas-{width}.webp"],
            }
            for width in VARIANTS
        ],
    }
    (OUTPUT / "sequence.json").write_text(json.dumps(manifest, indent=2) + "\n")


if __name__ == "__main__":
    main()
