"""Genere l'icone Aura dans toutes les tailles Android.

Source prioritaire : scripts/icon_source.jpg (image generee).
Sinon : https://aura-buzz.fly.dev/icon-black-hole.jpg
Sinon : dessin simple.
"""
import os

from PIL import Image, ImageDraw

BASE = "android/app/src/main/res"
ICON_URL = "https://aura-buzz.fly.dev/icon-black-hole.jpg"


def load_source(size=1024):
    for path in ["scripts/icon_source.jpg", "public/icon-black-hole.jpg"]:
        if os.path.exists(path) and os.path.getsize(path) > 5000:
            try:
                return Image.open(path).convert("RGB").resize((size, size), Image.LANCZOS)
            except Exception:
                pass
    try:
        import io, urllib.request
        data = urllib.request.urlopen(ICON_URL, timeout=30).read()
        return Image.open(io.BytesIO(data)).convert("RGB").resize((size, size), Image.LANCZOS)
    except Exception as e:
        print("Telechargement icone KO:", e)
    im = Image.new("RGB", (size, size), (0, 0, 0))
    cx = cy = size // 2
    draw = ImageDraw.Draw(im)
    r = int(size * 0.14)
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(8, 4, 20), outline=(150, 100, 255), width=6)
    return im


def round_mask(size):
    m = Image.new("L", (size, size), 0)
    ImageDraw.Draw(m).ellipse((0, 0, size - 1, size - 1), fill=255)
    return m


def save(img, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path)


def main():
    src = load_source()
    sizes = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
    fg = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}
    for name, px in sizes.items():
        d = os.path.join(BASE, "mipmap-" + name)
        save(src.resize((px, px), Image.LANCZOS), os.path.join(d, "ic_launcher.png"))
        rnd = Image.new("RGBA", (px, px), (0, 0, 0, 0))
        rnd.paste(src.resize((px, px), Image.LANCZOS).convert("RGBA"), (0, 0), round_mask(px))
        save(rnd, os.path.join(d, "ic_launcher_round.png"))
    for name, px in fg.items():
        d = os.path.join(BASE, "mipmap-" + name)
        canvas = Image.new("RGB", (px, px), (0, 0, 0))
        inner = src.resize((int(px * 0.66), int(px * 0.66)), Image.LANCZOS)
        off = (px - inner.size[0]) // 2
        canvas.paste(inner, (off, off))
        save(canvas, os.path.join(d, "ic_launcher_foreground.png"))
    src.save("public/icon-black-hole.jpg", quality=88)
    print("Icones OK")


if __name__ == "__main__":
    main()
