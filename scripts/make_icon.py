"""Génère l'icône Aura (trou noir simple) dans toutes les tailles Android.

Dessin autonome : fond noir pur, sphère noire, 3 anneaux inclinés
violet / bleu / rouge, petites étoiles. Aucun fichier source requis.
Lancé par le workflow GitHub avant la fabrication de l'APK.
"""
import os

from PIL import Image, ImageDraw

BASE = "android/app/src/main/res"


def source(size=512):
    im = Image.new("RGB", (size, size), (0, 0, 0))
    cx = cy = size // 2

    def ring(w_frac, color, width):
        w = int(size * w_frac)
        h = int(w * 0.36)
        layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        ImageDraw.Draw(layer).ellipse(
            [cx - w // 2, cy - h // 2, cx + w // 2, cy + h // 2],
            outline=color + (255,),
            width=width,
        )
        return layer.rotate(18, resample=Image.BICUBIC, center=(cx, cy))

    for w_frac, color, width in [
        (0.84, (124, 58, 237), 11),
        (0.70, (37, 99, 235), 11),
        (0.56, (220, 38, 38), 11),
    ]:
        layer = ring(w_frac, color, width)
        im.paste(layer, (0, 0), layer)

    draw = ImageDraw.Draw(im)
    r = int(size * 0.13)
    draw.ellipse(
        [cx - r, cy - r, cx + r, cy + r],
        fill=(8, 4, 20),
        outline=(139, 92, 246),
        width=4,
    )
    stars = [
        (0.20, 0.22, (37, 99, 235), 0.016),
        (0.82, 0.74, (124, 58, 237), 0.016),
        (0.78, 0.24, (220, 38, 38), 0.013),
        (0.24, 0.80, (220, 38, 38), 0.011),
    ]
    for fx, fy, color, fr in stars:
        x, y, rr = int(size * fx), int(size * fy), int(size * fr)
        draw.ellipse([x - rr, y - rr, x + rr, y + rr], fill=color)
    return im


def round_mask(size):
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
    return mask


def full_icon(src, px):
    return src.resize((px, px), Image.LANCZOS)


def fg_icon(src, px):
    canvas = Image.new("RGB", (px, px), (0, 0, 0))
    inner_px = int(px * 0.66)
    inner = src.resize((inner_px, inner_px), Image.LANCZOS)
    off = (px - inner_px) // 2
    canvas.paste(inner, (off, off))
    return canvas


def save(img, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path)


def main():
    src = source()
    sizes = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
    fg_sizes = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}
    for name, px in sizes.items():
        folder = os.path.join(BASE, "mipmap-" + name)
        save(full_icon(src, px), os.path.join(folder, "ic_launcher.png"))
        rounded = Image.new("RGBA", (px, px), (0, 0, 0, 0))
        rounded.paste(full_icon(src, px).convert("RGBA"), (0, 0), round_mask(px))
        save(rounded, os.path.join(folder, "ic_launcher_round.png"))
    for name, px in fg_sizes.items():
        folder = os.path.join(BASE, "mipmap-" + name)
        save(fg_icon(src, px), os.path.join(folder, "ic_launcher_foreground.png"))
        rounded = Image.new("RGBA", (px, px), (0, 0, 0, 0))
        rounded.paste(fg_icon(src, px).convert("RGBA"), (0, 0), round_mask(px))
        save(rounded, os.path.join(folder, "ic_launcher_foreground_round.png"))
    src.save("public/icon-black-hole.jpg", quality=88)
    print("Icones generees.")


if __name__ == "__main__":
    main()
