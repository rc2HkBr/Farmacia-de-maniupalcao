#!/usr/bin/env python3
"""Troca produtos de vidro por embalagens plásticas na Pharma Flora."""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / "clients" / "colatto" / "public" / "assets" / "products"
TARGET = ROOT / "clients" / "pharmaflora" / "public" / "assets" / "products"

# alvo: (origem plástica, espelhar?, zoom)
PLASTIC = {
    "serum-vitamina-c": ("vitamina-d3-k2", True, 1.0),
    "tonico-minoxidil": ("imunidade-zinco", False, 1.06),
    "relax-passiflora": ("pre-treino-natural", True, 1.0),
    "homeopatia-ansiedade": ("metabolismo-ativo", True, 1.0),
    "melatonina-magnesio": ("termogenico-verde", True, 1.0),
    "gel-creme-hialuronico": ("creatina-beta-alanina", False, 1.06),
    "floral-rescue": ("vitamina-d3-k2", True, 1.08),
}

SIZES = (("card", (600, 800)), ("full", (1200, 1600)), ("thumb", (300, 400)))


def variant(source: str, mirror: bool, zoom: float) -> Image.Image:
    image = Image.open(SOURCE / f"{source}-full.webp").convert("RGB")
    if mirror:
        image = image.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    if zoom > 1:
        width, height = image.size
        inset_x = int(width * (zoom - 1) / 2)
        inset_y = int(height * (zoom - 1) / 2)
        image = image.crop((inset_x, inset_y, width - inset_x, height - inset_y))
        image = image.resize((1200, 1600), Image.LANCZOS)
    return image


def main() -> None:
    for target, (source, mirror, zoom) in PLASTIC.items():
        image = variant(source, mirror, zoom)
        for suffix, size in SIZES:
            resized = image if size == (1200, 1600) else image.resize(size, Image.LANCZOS)
            resized.save(
                TARGET / f"{target}-{suffix}.webp",
                "WEBP",
                quality=90 if suffix == "full" else 88,
                method=6,
            )
        print(f"{target} <- {source}")


if __name__ == "__main__":
    main()
