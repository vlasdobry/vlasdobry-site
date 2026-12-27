"""Generate separate Web4Hotel (square) or personal site (wide) covers with Inter.
Optional editorial tool, not a build dependency. Requires Python and Pillow.
Example:
  python scripts/generate-web4hotel-cover.py --theme dark --line "Ваш отель готов" --line "к заселению" --line "по QR-коду?" --subtitle "Что проверить на стойке" --output content/blog/slug/web4hotel-cover.jpg
  Supply --font-dir with Inter_400Regular.ttf and Inter_700Bold.ttf if unavailable.
"""
import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

SIZE = 1600
PALETTES = {"dark": ("#121212", "#f4f3ef", "#d4d4d8", "#77777c"),
            "light": ("#eae9e5", "#121212", "#404046", "#aaa9a5")}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--theme", choices=PALETTES, required=True)
    parser.add_argument("--target", choices=("vk", "site"), default="vk",
                        help="VK uses W4H. square; personal website uses VD. wide")
    parser.add_argument("--line", action="append", required=True, help="Repeat 2–3 times for title lines")
    parser.add_argument("--subtitle", required=True)
    parser.add_argument("--audience", default="ОТЕЛЬЕРАМ")
    parser.add_argument("--font-dir", type=Path, default=Path("/usr/share/fonts/truetype/artifacts/inter"))
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--preview", type=Path)
    args = parser.parse_args()
    if not 2 <= len(args.line) <= 3 or any(not v.strip() for v in args.line):
        parser.error("Use 2–3 nonempty title lines")
    if not args.subtitle.strip() or not args.audience.strip():
        parser.error("Subtitle and audience must not be empty")
    def font(n, bold=True):
        return ImageFont.truetype(str(args.font_dir / ("Inter_700Bold.ttf" if bold else "Inter_400Regular.ttf")), n)
    bg, fg, sub, rule = PALETTES[args.theme]
    width, height = (2400, 1260) if args.target == "site" else (SIZE, SIZE)
    image = Image.new("RGB", (width, height), bg)
    d = ImageDraw.Draw(image)
    x, east = 120, width - 120
    def text(x, y, value, n, color, bold=True, anchor="ls"):
        d.text((x, y), value, font=font(n, bold), fill=color, anchor=anchor)
    # A single common baseline preserves descenders and accents (Й).
    label_width = sum(d.textlength(c, font=font(60)) + 5 for c in args.audience)
    if label_width > 1000:
        parser.error("Audience label too long")
    pos = x
    for char in args.audience:
        text(pos, 172, char, 60, sub)
        pos += d.textlength(char, font=font(60)) + 5
    text(east, 172, "VD." if args.target == "site" else "W4H.", 74, fg, anchor="rs")
    d.line((x, 237, east, 237), fill=rule, width=3)
    n = 180 if args.target == "site" else 172
    while max(d.textlength(line, font=font(n)) for line in args.line) > east - x:
        n -= 1
        if n < (150 if args.target == "site" else 135):
            parser.error("Title too long for mobile; shorten or rebreak it")
    # Keep critical copy in the central area for horizontal thumbnails.
    first_y = (440 if len(args.line) == 3 else 500) if args.target == "site" else (500 if len(args.line) == 3 else 610)
    for index, line in enumerate(args.line):
        text(x, first_y + index * (n + 30), line, n, fg)
    ns = 94 if args.target == "site" else 68
    while d.textlength(args.subtitle, font=font(ns, False)) > east - x:
        ns -= 1
        if ns < (90 if args.target == "site" else 60):
            parser.error("Subtitle too long for mobile; shorten it")
    text(x, 1080 if args.target == "site" else 1170, args.subtitle, ns, sub, False)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    image.save(args.output, quality=94, optimize=True)
    if args.preview:
        image.resize((375, round(375*height/width)), Image.Resampling.LANCZOS).save(args.preview)
    print(f"{args.output}: {width}x{height}; 375px preview headline {n*375/width:.1f}px, subtitle {ns*375/width:.1f}px")

if __name__ == "__main__":
    main()
