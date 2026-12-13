#!/usr/bin/env python3
"""Make small 'lo-fi' web photos for janbaars.com.

The site blurs the photos and adds moving grain, so they do not need to be sharp.
This script shrinks them to 640 px wide (about 20 to 40 KB each), strips EXIF data
(including GPS location) and saves them as progressive JPEGs in assets/img/.

Usage:
    pip install pillow
    python3 tools/lofi.py ~/Pictures/yes-girl-stage.jpg --name yes-girl
    python3 tools/lofi.py photo1.jpg photo2.jpg          # keeps the original names

The --name option only works with a single photo. Existing files are overwritten,
so to replace the hero photo use --name hero.
"""
import argparse
import pathlib
import sys

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("Pillow is missing: run  pip install pillow")

OUT = pathlib.Path(__file__).resolve().parent.parent / "assets" / "img"


def convert(src: pathlib.Path, name: str, width: int, quality: int) -> pathlib.Path:
    im = Image.open(src)
    im = ImageOps.exif_transpose(im).convert("RGB")  # respect rotation, drop alpha
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    dst = OUT / f"{name}.jpg"
    im.save(dst, "JPEG", quality=quality, optimize=True, progressive=True)  # no EXIF is written
    return dst


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("photos", nargs="+", type=pathlib.Path)
    ap.add_argument("--name", help="output name without .jpg (single photo only), e.g. hero")
    ap.add_argument("--width", type=int, default=640)
    ap.add_argument("--quality", type=int, default=60)
    args = ap.parse_args()

    if args.name and len(args.photos) > 1:
        sys.exit("--name only works with one photo")
    OUT.mkdir(parents=True, exist_ok=True)
    for p in args.photos:
        if not p.is_file():
            print(f"skip (not found): {p}")
            continue
        dst = convert(p, args.name or p.stem.lower().replace(" ", "-"), args.width, args.quality)
        print(f"{p.name} -> {dst.relative_to(OUT.parent.parent)} ({dst.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
