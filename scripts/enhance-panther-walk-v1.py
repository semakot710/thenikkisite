"""Rebuild the site walk from the original recording at twice the old resolution.

The 24 existing mattes determine every outline, paw position, frame and timing.
The recording supplies only sharper pixels inside those same outlines. Bright
stalks crossing the animal are inpainted; no generative pose is used.

Requires Pillow, NumPy, OpenCV, and ffmpeg. Run with
  python scripts/enhance-panther-walk-v1.py --video /path/to/recording.mov
or reuse previously extracted 1320x660 PNG crops with --frames-dir.
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
OLD_ATLAS = ROOT / "public/panther/video-walk-v1/atlas-640.webp"
OUTPUT = ROOT / "public/panther/video-walk-v1-enhanced"
# Exact positions in the supplied 60 fps screen recording, matched to the
# corresponding original 24-frame cutout. Repeated video frames are normal.
SOURCE_FRAMES = (2, 6, 12, 17, 22, 26, 33, 36, 42, 46, 52, 57,
                 62, 66, 70, 76, 83, 86, 91, 93, 101, 106, 111, 116)
FRAME_COUNT = len(SOURCE_FRAMES)
MASTER_WIDTH = 1280
VARIANTS = (384, 640, 1024, 2048)


def old_frame(atlas: Image.Image, index: int) -> Image.Image:
    x, y = index % 4 * 640, index // 4 * 320
    return atlas.crop((x, y, x + 640, y + 320))


def extract_frames(video: Path, folder: Path, ffmpeg: str) -> None:
    selection = "+".join(f"eq(n\\,{index})" for index in SOURCE_FRAMES)
    subprocess.run([
        ffmpeg, "-hide_banner", "-loglevel", "error", "-i", str(video),
        "-vf", f"select={selection},crop=1320:660:0:1298",
        "-fps_mode", "passthrough", str(folder / "frame-%02d.png"), "-y",
    ], check=True)


def enhance(original: Image.Image, recording: Image.Image) -> Image.Image:
    size = (MASTER_WIDTH, MASTER_WIDTH // 2)
    source = recording.resize(size, Image.Resampling.LANCZOS)
    # The matte is scaled as-is. In particular we never extend a paw or move
    # any joint beyond the photographed cutout's original silhouette.
    alpha = original.getchannel("A").resize(size, Image.Resampling.BICUBIC)
    rgb = np.asarray(source, dtype=np.uint8)
    a = np.asarray(alpha)
    work = rgb.copy()
    work[a < 8] = (18, 18, 18)

    # Pale grass is much brighter and warmer than the panther. Extend the mask
    # by two pixels to remove compression halos beside each stalk.
    grass = ((rgb[:, :, 0] > 50) & (rgb[:, :, 1] > 38) & (a > 8)).astype(np.uint8)
    grass = cv2.dilate(grass, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    repaired = cv2.inpaint(work, grass * 255, 9, cv2.INPAINT_TELEA)

    # Neutral charcoal removes the brown cast left on grass-obscured feet.
    # The recorded luminance and local detail still define the shading.
    value = repaired.astype(np.float32) @ np.array((0.31, 0.48, 0.21), dtype=np.float32)
    value = np.minimum(value * 1.24 + 2.5, 67)
    paw_rows = np.arange(size[1])[:, None] > 385
    value = np.where(paw_rows, np.minimum(value, 41), value)
    neutral = np.stack((value * 0.92, value * 0.95, value), axis=2).clip(0, 255).astype(np.uint8)
    sharpened = Image.fromarray(neutral, "RGB").filter(
        ImageFilter.UnsharpMask(radius=1.2, percent=90, threshold=2)
    )
    result = sharpened.convert("RGBA")
    result.putalpha(alpha)
    if result.getchannel("A").tobytes() != alpha.tobytes():
        raise AssertionError("Panther matte changed")
    return result


def build(frames: Path) -> None:
    atlas = Image.open(OLD_ATLAS).convert("RGBA")
    if atlas.size != (2560, 1920):
        raise ValueError("Unexpected original atlas dimensions")
    OUTPUT.mkdir(parents=True, exist_ok=True)
    pages = {width: [] for width in VARIANTS}

    for start in range(0, FRAME_COUNT, 4):
        enhanced = []
        for index in range(start, start + 4):
            recorded = Image.open(frames / f"frame-{index + 1:02d}.png").convert("RGB")
            if recorded.size != (1320, 660):
                raise ValueError(f"Unexpected recording crop size at frame {index + 1}")
            enhanced.append(enhance(old_frame(atlas, index), recorded))
        if start == 0:
            enhanced[0].resize((1024, 512), Image.Resampling.LANCZOS).save(
                OUTPUT / "poster.webp", "WEBP", quality=96, method=6
            )
        for width in VARIANTS:
            height = width // 2
            page = Image.new("RGBA", (width * 2, height * 2))
            for offset, image in enumerate(enhanced):
                resized = image.resize((width, height), Image.Resampling.LANCZOS)
                page.alpha_composite(resized, (offset % 2 * width, offset // 2 * height))
            name = f"atlas-{width}-{start // 4 + 1:02d}.webp"
            page.save(OUTPUT / name, "WEBP", quality=95, method=6)
            pages[width].append(f"/panther/video-walk-v1-enhanced/{name}")
        print(f"Enhanced frames {start + 1:02d}-{start + 4:02d}", flush=True)

    manifest = {
        "version": 1,
        "frameCount": FRAME_COUNT,
        "columns": 2,
        "rows": 2,
        "travelInFrameWidths": 0.5384615384615385,
        "variants": [
            {"width": width, "height": width // 2, "pages": pages[width]}
            for width in VARIANTS
        ],
    }
    (OUTPUT / "sequence.json").write_text(json.dumps(manifest, indent=2) + "\n")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    inputs = parser.add_mutually_exclusive_group(required=True)
    inputs.add_argument("--video", type=Path)
    inputs.add_argument("--frames-dir", type=Path)
    parser.add_argument("--ffmpeg", default=shutil.which("ffmpeg"))
    args = parser.parse_args()
    if args.frames_dir:
        build(args.frames_dir)
    else:
        if not args.ffmpeg:
            parser.error("ffmpeg is required when using --video")
        with tempfile.TemporaryDirectory(prefix="nikki-panther-") as temp:
            folder = Path(temp)
            extract_frames(args.video, folder, args.ffmpeg)
            build(folder)


if __name__ == "__main__":
    main()
