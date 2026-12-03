#!/usr/bin/env python3
"""Recolore tampas para verde-menta usando máscara por cor/brilho."""
from pathlib import Path

from PIL import Image, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[3]
PRODUCTS = ROOT / "clients" / "colatto" / "public" / "assets" / "products"

# (x0, y0, x1, y1, modo)
CAPS = {
    "floral-rescue": (0.25, 0.04, 0.75, 0.24, "dark"),
    "imunidade-zinco": (0.15, 0.10, 0.62, 0.34, "light"),
    "melatonina-magnesio": (0.28, 0.25, 0.68, 0.46, "dark"),
    "metabolismo-ativo": (0.30, 0.10, 0.68, 0.32, "light"),
    "shampoo-antiqueda": (0.40, 0.20, 0.60, 0.45, "dark"),
    "termogenico-verde": (0.22, 0.10, 0.64, 0.34, "light"),
    "vitamina-d3-k2": (0.30, 0.10, 0.68, 0.32, "light"),
}

SIZES = (("card", (600, 800)), ("full", (1200, 1600)), ("thumb", (300, 400)))


def build_mask(crop: Image.Image, mode: str) -> Image.Image:
    mask = Image.new("L", crop.size, 0)
    mask_pixels = mask.load()
    pixels = crop.load()
    for y in range(crop.height):
        for x in range(crop.width):
            r, g, b = pixels[x, y]
            maximum = max(r, g, b)
            minimum = min(r, g, b)
            saturation = (maximum - minimum) / maximum if maximum else 0
            luminance = (r + g + b) / 3
            if mode == "light":
                visible = saturation < 0.10 and luminance > 170
            else:
                visible = luminance < 180
            if visible:
                mask_pixels[x, y] = 255
    return mask.filter(ImageFilter.GaussianBlur(1.8))


def recolor(image: Image.Image, box: tuple[float, float, float, float], mode: str) -> Image.Image:
    width, height = image.size
    x0, y0, x1, y1 = (int(box[0] * width), int(box[1] * height), int(box[2] * width), int(box[3] * height))
    crop = image.crop((x0, y0, x1, y1))
    mask = build_mask(crop, mode)
    gray = ImageOps.grayscale(crop)
    mint = ImageOps.colorize(gray, black=(72, 143, 132), white=(205, 240, 233))
    out = image.copy()
    out.paste(mint, (x0, y0), mask)
    return out


def main() -> None:
    for slug, (x0, y0, x1, y1, mode) in CAPS.items():
        path = PRODUCTS / f"{slug}-full.webp"
        if not path.exists():
            print(f"sem imagem: {slug}")
            continue
        image = Image.open(path).convert("RGB")
        image = recolor(image, (x0, y0, x1, y1), mode)
        for suffix, size in SIZES:
            resized = image if size == (1200, 1600) else image.resize(size, Image.LANCZOS)
            resized.save(
                PRODUCTS / f"{slug}-{suffix}.webp",
                "WEBP",
                quality=90 if suffix == "full" else 88,
                method=6,
            )
        print(f"tampa: {slug}")


if __name__ == "__main__":
    main()
