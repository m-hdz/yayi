"""Genera los iconos PWA y la portada OG de Lienzo Botanico.

Uso: python scripts/make_icons.py
Requiere Pillow y fontTools (para leer el woff2 de Pixelify Sans).
"""

from __future__ import annotations

import io
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
ICONS = ROOT / "public" / "icons"
TMP = Path(__import__("tempfile").gettempdir()) / "lienzo-fonts"
ICONS.mkdir(parents=True, exist_ok=True)
TMP.mkdir(parents=True, exist_ok=True)

CREAM = (245, 236, 217)
PINK = (240, 166, 186)
PINK_LIGHT = (255, 211, 222)
PINK_DEEP = (216, 126, 152)
GOLD = (231, 201, 141)
GOLD_DEEP = (196, 161, 100)
BG = (8, 22, 15)

BLOOM_PALETTES = {
    "pink": {"light": (255, 211, 222), "base": (240, 166, 186), "shade": (205, 116, 143)},
    "cream": {"light": (255, 247, 227), "base": (244, 227, 193), "shade": (212, 185, 143)},
    "lavender": {"light": (228, 212, 248), "base": (198, 173, 229), "shade": (158, 129, 194)},
    "coral": {"light": (255, 200, 178), "base": (232, 140, 125), "shade": (192, 100, 92)},
    "gold": {"light": (250, 233, 187), "base": (231, 201, 141), "shade": (188, 152, 87)},
}


def font_path(weight: str = "600") -> Path:
    target = TMP / f"pixelify-{weight}.ttf"
    if not target.exists():
        woff2 = ROOT / "node_modules" / "@fontsource" / "pixelify-sans" / "files" / (
            f"pixelify-sans-latin-{weight}-normal.woff2"
        )
        font = TTFont(str(woff2))
        font.flavor = None
        font.save(str(target))
    return target


def load_font(size: int, weight: str = "600") -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(font_path(weight)), size=size)


# ---------------------------------------------------------------------------
# Bloom sprite (logical pixel grid rendered as square blocks)
# ---------------------------------------------------------------------------

def mix(a: tuple[int, int, int], b: tuple[int, int, int], t: float) -> tuple[int, int, int]:
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))  # type: ignore[return-value]


def draw_bloom(
    draw: ImageDraw.ImageDraw,
    cx: int,
    cy: int,
    cell: int,
    radius: int,
    palette: dict[str, tuple[int, int, int]],
    petals: int = 6,
    sparkle: bool = False,
) -> None:
    span = radius + 3
    petal_radius = radius * 0.52
    petal_distance = radius * 0.62

    def block(gx: float, gy: float, color: tuple[int, int, int]) -> None:
        x = cx + gx * cell
        y = cy + gy * cell
        draw.rectangle([x, y, x + cell - 1, y + cell - 1], fill=color)

    for gy in range(-span, span + 1):
        for gx in range(-span, span + 1):
            px = gx + 0.5
            py = gy + 0.5
            dist_center = math.hypot(px, py)
            inside = dist_center <= radius * 0.34
            nearest_petal = -1
            if not inside:
                for k in range(petals):
                    angle = (2 * math.pi * k) / petals - math.pi / 2
                    pxc = math.cos(angle) * petal_distance
                    pyc = math.sin(angle) * petal_distance
                    if math.hypot(px - pxc, py - pyc) <= petal_radius:
                        inside = True
                        nearest_petal = k
                        break
            if not inside:
                continue
            tone = (px + py) / max(radius, 1)
            if tone < -0.45:
                color = palette["light"]
            elif tone > 0.42:
                color = palette["shade"]
            else:
                color = palette["base"]
            if nearest_petal % 2 == 1:
                color = mix(color, palette["shade"], 0.2)
            elif nearest_petal >= 0:
                color = mix(color, palette["light"], 0.12)
            if sparkle and (gx * 3 + gy) % 11 == 0 and tone < -0.2:
                color = (255, 255, 255)
            block(gx, gy, color)

    # Golden heart
    for gy in range(-2, 3):
        for gx in range(-2, 3):
            if abs(gx) + abs(gy) <= 2:
                if gx <= 0 and gy <= 0:
                    color = (250, 233, 187)
                elif gx >= 1 or gy >= 1:
                    color = GOLD_DEEP
                else:
                    color = GOLD
                block(gx, gy, color)


def draw_leaf(draw: ImageDraw.ImageDraw, cx: int, cy: int, cell: int, flip: int = 1) -> None:
    for i, (w, h) in enumerate([(2, 1), (3, 2), (2, 2), (1, 1)]):
        x = cx + flip * i * cell
        y = cy + i * cell
        draw.rectangle([x, y, x + w * cell - 1, y + h * cell - 1], fill=(63, 138, 88))
        highlight_h = max(1, h - 1) * cell
        draw.rectangle([x, y, x + w * cell - 1, y + highlight_h - 1], fill=(88, 168, 111))


# ---------------------------------------------------------------------------
# App icon (32x32 logical pixels, upscaled with nearest neighbour)
# ---------------------------------------------------------------------------

def make_icon_base() -> Image.Image:
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    draw.rectangle([0, 0, 31, 31], fill=BG)
    # Soft top glow, pixel by pixel.
    for y in range(32):
        for x in range(32):
            dx = x - 16
            dy = y - 11
            d = math.hypot(dx, dy)
            if d < 15:
                glow = (18, 44, 31)
                if (x + y * 3) % 5 == 0:
                    img.putpixel((x, y), glow)
    # Inner frame
    draw.rounded_rectangle([1, 1, 30, 30], radius=6, outline=(27, 71, 50), width=1)
    # Stars
    for sx, sy, color in [
        (5, 6, (231, 201, 141)),
        (26, 5, (245, 236, 217)),
        (7, 25, (240, 166, 186)),
        (25, 23, (231, 201, 141)),
        (24, 11, (245, 236, 217)),
    ]:
        img.putpixel((sx, sy), color)
        if color == (245, 236, 217):
            img.putpixel((sx - 1, sy), (120, 118, 108))
            img.putpixel((sx + 1, sy), (120, 118, 108))
    # Stem + leaves
    draw.rectangle([15, 18, 16, 27], fill=(47, 107, 69))
    draw.rectangle([15, 18, 15, 27], fill=(63, 138, 88))
    draw_leaf(draw, 11, 22, 1, flip=1)
    draw_leaf(draw, 20, 20, 1, flip=-1)
    # Bloom
    draw_bloom(draw, 16, 13, 1, 8, BLOOM_PALETTES["pink"], petals=6, sparkle=False)
    return img


def save_icon(img: Image.Image, size: int, name: str) -> None:
    if size != img.width:
        img = img.resize((size, size), Image.Resampling.NEAREST)
    img.save(ICONS / name)


# ---------------------------------------------------------------------------
# OG cover 1200x630
# ---------------------------------------------------------------------------

def make_cover() -> Image.Image:
    W, H = 1200, 630
    random.seed(27)
    img = Image.new("RGB", (W, H), (5, 12, 9))
    draw = ImageDraw.Draw(img)

    # Night gradient.
    top = (18, 34, 27)
    bottom = (3, 8, 6)
    for y in range(H):
        t = y / (H - 1)
        color = tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
        draw.line([(0, y), (W, y)], fill=color)

    # Nebula glows.
    glow = Image.new("RGB", (W, H), (0, 0, 0))
    gdraw = ImageDraw.Draw(glow)
    gdraw.ellipse([700, -180, 1350, 470], fill=(19, 30, 40))
    gdraw.ellipse([-260, 260, 460, 760], fill=(24, 20, 30))
    glow = glow.filter(ImageFilter.GaussianBlur(120))
    img = Image.blend(img, Image.blend(img, glow, 0.35), 0.55)
    draw = ImageDraw.Draw(img)

    # Moon.
    moon_x, moon_y, moon_r = 1082, 118, 52
    draw.ellipse(
        [moon_x - moon_r, moon_y - moon_r, moon_x + moon_r, moon_y + moon_r],
        fill=(242, 221, 176),
    )
    draw.ellipse(
        [moon_x - moon_r + 26, moon_y - moon_r - 12, moon_x + moon_r + 26, moon_y + moon_r - 12],
        fill=(14, 24, 19),
    )
    halo = Image.new("RGB", (W, H), (0, 0, 0))
    hdraw = ImageDraw.Draw(halo)
    hdraw.ellipse(
        [moon_x - 150, moon_y - 150, moon_x + 150, moon_y + 150], fill=(90, 78, 50)
    )
    halo = halo.filter(ImageFilter.GaussianBlur(70))
    img = Image.blend(img, Image.blend(img, halo, 0.3), 0.4)
    draw = ImageDraw.Draw(img)

    # Pixel stars.
    for _ in range(150):
        x = random.randrange(12, W - 12)
        y = random.randrange(10, H - 20)
        if 690 < x < 1120 and 130 < y < 560:
            continue
        if x < 620 and 140 < y < 470:
            continue
        size = random.choice([2, 2, 2, 3, 4])
        bright = random.random()
        if bright > 0.78:
            color = (255, 243, 218)
        elif bright > 0.4:
            color = (170, 184, 172)
        else:
            color = (86, 104, 92)
        draw.rectangle([x, y, x + size - 1, y + size - 1], fill=color)
        if size >= 4 and bright > 0.6:
            draw.rectangle([x - 4, y + 1, x - 1, y + 2], fill=color)
            draw.rectangle([x + size, y + 1, x + size + 3, y + 2], fill=color)
            draw.rectangle([x + 1, y - 4, x + 2, y - 1], fill=color)
            draw.rectangle([x + 1, y + size, x + 2, y + size + 3], fill=color)

    # ------------------------------------------------------------------
    # Bouquet (right side)
    # ------------------------------------------------------------------
    bx = 880
    block = 6
    wrap_top = 336
    wrap_bottom = 596

    # Stems behind the wrap.
    stems = [(-84, 4, 18), (-38, 2, 26), (10, 3, 24), (60, 1, 30), (100, -2, 22)]
    for dx, lean, height in stems:
        x = bx + dx
        draw.line([(x, 240), (x + lean * 4, 300), (bx + dx // 3, 390)], fill=(47, 107, 69), width=8)
        draw.line([(x + 2, 240), (x + lean * 4 + 2, 300), (bx + dx // 3 + 2, 390)], fill=(63, 138, 88), width=2)

    # Leaves poking out behind the blooms.
    for lx, ly, flip in [
        (740, 300, 1), (1006, 300, -1), (766, 380, 1), (984, 388, -1),
        (812, 214, 1), (958, 214, -1),
    ]:
        for i in range(3):
            w = 26 - i * 6
            draw.rectangle([lx + flip * i * 24, ly + i * 18, lx + flip * i * 24 + w, ly + i * 18 + 12], fill=(47, 107, 69))
            draw.rectangle([lx + flip * i * 24, ly + i * 18, lx + flip * i * 24 + w, ly + i * 18 + 6], fill=(88, 168, 111))

    # Paper wrap: stepped trapezoid.
    step = 6
    y = wrap_top
    while y < wrap_bottom:
        t = (y - wrap_top) / (wrap_bottom - wrap_top)
        half = int(96 + t * 96)
        left = bx - half
        right = bx + half
        shade = (27, 71, 50) if ((y - wrap_top) // 18) % 2 == 0 else (22, 58, 41)
        draw.rectangle([left, y, right, y + step - 1], fill=shade)
        # Fold highlights.
        draw.rectangle([left + 12, y, left + 26, y + step - 1], fill=(34, 82, 58))
        draw.rectangle([right - 28, y, right - 14, y + step - 1], fill=(34, 82, 58))
        draw.rectangle([bx - 10, y, bx + 6, y + step - 1], fill=(31, 76, 54))
        y += step

    # Tissue paper zigzag at the top of the wrap.
    for i in range(22):
        x = bx - 100 + i * 9.2
        h = 14 + (i % 3) * 8
        draw.polygon(
            [(x, wrap_top + 6), (x + 4, wrap_top + 6 - h), (x + 9, wrap_top + 6)],
            fill=(216, 126, 152) if i % 4 == 0 else (244, 227, 193),
        )

    # Ribbon band.
    band_y = 470
    half = int(96 + ((band_y - wrap_top) / (wrap_bottom - wrap_top)) * 96)
    draw.rectangle([bx - half - 4, band_y, bx + half + 4, band_y + 22], fill=PINK_DEEP)
    draw.rectangle([bx - half - 4, band_y, bx + half + 4, band_y + 8], fill=PINK)
    draw.rectangle([bx - half - 4, band_y + 20, bx + half + 4, band_y + 22], fill=(168, 88, 110))

    # Bow.
    draw.polygon(
        [(bx - 4, band_y + 14), (bx - 86, band_y - 18), (bx - 74, band_y + 26), (bx - 16, band_y + 22)],
        fill=PINK,
    )
    draw.polygon(
        [(bx + 4, band_y + 14), (bx + 86, band_y - 18), (bx + 74, band_y + 26), (bx + 16, band_y + 22)],
        fill=PINK,
    )
    draw.polygon(
        [(bx - 30, band_y + 20), (bx - 66, band_y + 66), (bx - 44, band_y + 62), (bx - 8, band_y + 30)],
        fill=(216, 126, 152),
    )
    draw.polygon(
        [(bx + 26, band_y + 20), (bx + 58, band_y + 72), (bx + 38, band_y + 66), (bx + 4, band_y + 30)],
        fill=(216, 126, 152),
    )
    draw.ellipse([bx - 22, band_y - 2, bx + 22, band_y + 40], fill=PINK_LIGHT)
    draw.ellipse([bx - 12, band_y + 6, bx + 12, band_y + 32], fill=PINK_DEEP)

    # Blooms, back to front.
    blooms = [
        (764, 242, 96, "lavender", 6),
        (1000, 232, 92, "cream", 6),
        (700, 300, 76, "gold", 5),
        (1056, 314, 74, "coral", 6),
        (812, 196, 90, "coral", 5),
        (950, 186, 104, "pink", 6),
        (868, 268, 118, "pink", 6),
        (760, 356, 82, "cream", 5),
        (986, 372, 84, "lavender", 6),
        (866, 380, 96, "gold", 6),
    ]
    # Positions are (centre x, centre y, diameter px, palette, petals)
    for cx, cy, diameter, palette, petals in blooms:
        cell = 5
        radius = diameter // (2 * cell)
        draw_bloom(draw, cx, cy, cell, radius, BLOOM_PALETTES[palette], petals=petals)

    # ------------------------------------------------------------------
    # Typography
    # ------------------------------------------------------------------
    draw.rectangle([64, 76, 72, 84], fill=PINK)
    draw.rectangle([76, 76, 84, 84], fill=GOLD)

    title_font = load_font(110, "600")
    tag_font = load_font(19, "500")
    body_font = load_font(26, "400")
    small_font = load_font(16, "500")

    def spaced(draw_obj, origin, text, font, fill, tracking=6):
        x, y = origin
        for char in text:
            draw_obj.text((x, y), char, font=font, fill=fill)
            width = font.getlength(char)
            x += width + tracking
        return x

    draw.text((66, 110), "LIENZO", font=title_font, fill=CREAM)
    draw.text((66, 210), "BOTÁNICO", font=title_font, fill=PINK)

    spaced(draw, (70, 352), "UNA FLORISTERÍA QUE SOLO ABRE DE NOCHE", tag_font, GOLD, 4)

    draw.text((70, 396), "Elige tus flores, envuelve un ramo", font=body_font, fill=(211, 205, 188))
    draw.text((70, 432), "y escríbele algo a quien quieras.", font=body_font, fill=(211, 205, 188))

    # Little badge.
    badge_w, badge_h = 254, 46
    draw.rounded_rectangle([68, 508, 68 + badge_w, 508 + badge_h], radius=12, fill=(13, 33, 23), outline=(45, 96, 70), width=2)
    draw.rectangle([86, 524, 96, 534], fill=PINK)
    draw.rectangle([102, 524, 112, 534], fill=GOLD)
    spaced(draw, (126, 518), "HECHO DE PÍXELES", small_font, CREAM, 3)

    # Frame corners.
    corner = (231, 201, 141)
    for x, y, dx, dy in [
        (26, 26, 1, 1), (W - 27, 26, -1, 1), (26, H - 27, 1, -1), (W - 27, H - 27, -1, -1)
    ]:
        xs = sorted([x, x + dx * 30])
        ys = sorted([y, y + dy * 3])
        draw.rectangle([xs[0], ys[0], xs[1], ys[1]], fill=corner)
        xs = sorted([x, x + dx * 3])
        ys = sorted([y, y + dy * 30])
        draw.rectangle([xs[0], ys[0], xs[1], ys[1]], fill=corner)

    return img


def main() -> None:
    base = make_icon_base()
    save_icon(base, 32, "favicon-32.png")
    save_icon(base, 180, "apple-touch-icon.png")
    save_icon(base, 192, "icon-192.png")
    save_icon(base, 512, "icon-512.png")
    save_icon(base, 512, "maskable-512.png")
    cover = make_cover()
    cover.save(ICONS / "og-cover.png", optimize=True)
    print("Iconos generados en", ICONS)


if __name__ == "__main__":
    main()
