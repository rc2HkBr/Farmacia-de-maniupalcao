#!/usr/bin/env python3
"""Recorta e exporta as fotos geradas para os tamanhos usados pela loja."""
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent
RAW = ROOT / "raw"
OUT = ROOT / "site" / "assets"

BANNERS = {
    "hero-desktop": ("banners/hero-desktop.webp", (1920, 1080)),
    "hero-mobile": ("banners/hero-mobile.webp", (1080, 1350)),
}

PRODUCT_SIZES = (
    ("card", (600, 800)),
    ("full", (1200, 1600)),
    ("thumb", (300, 400)),
)


def save_webp(source: Path, destination: Path, size: tuple[int, int]) -> None:
    image = Image.open(source).convert("RGB")
    fitted = ImageOps.fit(image, size, method=Image.LANCZOS, centering=(0.5, 0.5))
    destination.parent.mkdir(parents=True, exist_ok=True)
    fitted.save(destination, "WEBP", quality=88, method=6)
    print(f"{source.name} -> {destination.relative_to(ROOT)} ({size[0]}x{size[1]})")


def main() -> None:
    if not RAW.exists():
        raise SystemExit(f"Pasta de originais não encontrada: {RAW}")

    sources = sorted(
        path for path in RAW.iterdir() if path.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}
    )
    if not sources:
        raise SystemExit(f"Nenhuma imagem em {RAW}")

    for source in sources:
        slug = source.stem
        if slug in BANNERS:
            relative, size = BANNERS[slug]
            save_webp(source, OUT / relative, size)
            continue

        for suffix, size in PRODUCT_SIZES:
            save_webp(source, OUT / "products" / f"{slug}-{suffix}.webp", size)


if __name__ == "__main__":
    main()
