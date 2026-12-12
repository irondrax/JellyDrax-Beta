"""Erzeugt die Android-Symbole (Launcher, adaptiv ab Android 8, TV-Banner) aus src/JellyDrax/Assets/app.ico.

Aufruf: python3 android/tools/make_icons.py   (benötigt Pillow)
"""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ICO = os.path.join(ROOT, "src", "JellyDrax", "Assets", "app.ico")
RES = os.path.join(ROOT, "android", "src", "main", "res")

DENSITIES = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}


def load_icon():
    im = Image.open(ICO)
    im.size = (256, 256)
    return im.convert("RGBA")


def split_layers(icon):
    """Qualle (hell) als Vordergrund, Farbverlauf (ohne runde Ecken) als Hintergrund."""
    w, h = icon.size
    fg = Image.new("RGBA", icon.size)
    src, dst = icon.load(), fg.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = src[x, y]
            light = min(r, g, b)
            # Verlauf: min. Kanal < ~110, Qualle: > ~200 -> weicher Übergang dazwischen
            t = max(0.0, min(1.0, (light - 110) / 50.0))
            dst[x, y] = (r, g, b, int(a * t))
    # Hintergrund: Verlauf aus den Farben der vier inneren Ecken (die Qualle selbst bleibt außen vor)
    def avg(cx, cy):
        px = [src[x, y][:3] for x in range(cx - 6, cx + 7) for y in range(cy - 6, cy + 7)]
        return [sum(c[i] for c in px) / len(px) for i in range(3)]
    tl, tr, bl, br = avg(36, 36), avg(w - 37, 36), avg(36, h - 37), avg(w - 37, h - 37)
    size = 432
    bg = Image.new("RGB", (size, size))
    out = bg.load()
    for y in range(size):
        v = y / (size - 1)
        for x in range(size):
            u = x / (size - 1)
            out[x, y] = tuple(int(round((tl[i] * (1 - u) + tr[i] * u) * (1 - v) + (bl[i] * (1 - u) + br[i] * u) * v)) for i in range(3))
    return fg, bg


def save(img, folder, name):
    d = os.path.join(RES, folder)
    os.makedirs(d, exist_ok=True)
    img.save(os.path.join(d, name), optimize=True)


def main():
    icon = load_icon()
    fg, bg = split_layers(icon)
    for dens, f in DENSITIES.items():
        # klassisches Symbol (bis Android 7.1)
        save(icon.resize((round(48 * f),) * 2, Image.LANCZOS), "mipmap-" + dens, "ic_launcher.png")
        # adaptives Symbol: Ebenen 108 dp, sichtbarer Bereich 72 dp, sichere Zone 66 dp
        layer = round(108 * f)
        save(bg.resize((layer, layer), Image.LANCZOS), "mipmap-" + dens, "ic_launcher_background.png")
        canvas = Image.new("RGBA", (layer, layer))
        bbox = fg.getbbox()
        jelly = fg.crop(bbox)
        target = round(60 * f)
        scale = target / max(jelly.size)
        jelly = jelly.resize((max(1, round(jelly.size[0] * scale)), max(1, round(jelly.size[1] * scale))), Image.LANCZOS)
        canvas.paste(jelly, ((layer - jelly.size[0]) // 2, (layer - jelly.size[1]) // 2), jelly)
        save(canvas, "mipmap-" + dens, "ic_launcher_foreground.png")
    # TV-Banner 320x180 (xhdpi)
    banner = bg.resize((320, 320), Image.LANCZOS).crop((0, 70, 320, 250)).convert("RGBA")
    small = icon.resize((150, 150), Image.LANCZOS)
    banner.paste(small, ((320 - 150) // 2, 15), small)
    save(banner, "drawable-xhdpi", "tv_banner.png")


if __name__ == "__main__":
    main()
