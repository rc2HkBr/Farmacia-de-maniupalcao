#!/usr/bin/env python3
"""Baixa as fotos escolhidas do Unsplash e gera os assets da Colatto."""
from pathlib import Path
from urllib.request import Request, urlopen

from PIL import Image, ImageEnhance, ImageOps

ROOT = Path(__file__).resolve().parents[3]
RAW = Path(__file__).resolve().parent / "raw"
OUT = ROOT / "clients" / "colatto" / "public" / "assets"

PRODUCT_SOURCES = {
    "metabolismo-ativo": "https://images.unsplash.com/photo-1664786908068-e435ba6edb89",
    "termogenico-verde": "https://images.unsplash.com/photo-1664216294573-b28282de564b",
    "serum-vitamina-c": "https://images.unsplash.com/photo-1608571423539-e951b9b3871e",
    "gel-creme-hialuronico": "https://images.unsplash.com/photo-1691480208637-6ed63aac6694",
    "shampoo-antiqueda": "https://images.unsplash.com/photo-1597931752949-98c74b5b159f",
    "tonico-minoxidil": "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108",
    "vitamina-d3-k2": "https://images.unsplash.com/photo-1664216294580-079bc527ae49",
    "imunidade-zinco": "https://images.unsplash.com/photo-1664216294580-66c4a8a66bbf",
    "creatina-beta-alanina": "https://images.unsplash.com/photo-1633171036157-78d53387fdc0",
    "pre-treino-natural": "https://images.unsplash.com/photo-1664786908142-ec352d0a6edf",
    "melatonina-magnesio": "https://images.unsplash.com/photo-1633171029787-3a1022cfc922",
    "relax-passiflora": "https://images.unsplash.com/photo-1608571424594-d7eeeec500b4",
    "floral-rescue": "https://images.unsplash.com/photo-1763667926453-6a992d38ac43",
    "homeopatia-ansiedade": "https://images.unsplash.com/photo-1594813591867-02e797aa4581",
}

HERO_DESKTOP_SOURCE = "https://images.unsplash.com/photo-1664216294573-b28282de564b"
HERO_MOBILE_SOURCE = "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108"

PRODUCT_SIZES = (("card", (600, 800)), ("full", (1200, 1600)), ("thumb", (300, 400)))


def download(url: str, destination: Path) -> Path:
    if destination.exists() and destination.stat().st_size > 10_000:
        return destination
    destination.parent.mkdir(parents=True, exist_ok=True)
    request = Request(f"{url}?w=2000&q=90&fm=jpg", headers={"User-Agent": "Mozilla/5.0"})
    with urlopen(request, timeout=120) as response:
        destination.write_bytes(response.read())
    return destination


def grade(image: Image.Image) -> Image.Image:
    image = ImageEnhance.Color(image).enhance(1.03)
    image = ImageEnhance.Contrast(image).enhance(1.02)
    return image


def save_webp(image: Image.Image, destination: Path, quality: int = 90) -> None:
    destination.parent.mkdir(parents=True, exist_ok=True)
    image.save(destination, "WEBP", quality=quality, method=6)


def build_product(slug: str, url: str) -> None:
    source = download(url, RAW / f"unsplash-{slug}.jpg")
    image = grade(Image.open(source).convert("RGB"))
    full = ImageOps.fit(image, (1200, 1600), method=Image.LANCZOS, centering=(0.5, 0.5))
    for suffix, size in PRODUCT_SIZES:
        resized = full if size == (1200, 1600) else full.resize(size, Image.LANCZOS)
        save_webp(resized, OUT / "products" / f"{slug}-{suffix}.webp", 90 if suffix == "full" else 88)
    print(f"produto: {slug}")


def build_heroes() -> None:
    desktop_source = download(HERO_DESKTOP_SOURCE, RAW / "unsplash-hero-desktop.jpg")
    desktop = grade(Image.open(desktop_source).convert("RGB"))
    desktop = ImageOps.fit(desktop, (1080, 1080), method=Image.LANCZOS)
    background = desktop.crop((0, 0, 90, 90)).resize((1, 1), Image.LANCZOS).getpixel((0, 0))
    canvas = Image.new("RGB", (1920, 1080), background)
    x = 1920 - 1080
    canvas.paste(desktop, (x, 0))
    # Suaviza a emenda entre o fundo chapado e a foto.
    left = canvas.crop((x, 0, x + 220, 1080))
    right = desktop.crop((0, 0, 220, 1080))
    mask = Image.linear_gradient("L").rotate(90).resize((220, 1080))
    canvas.paste(Image.composite(right, left, mask), (x, 0))
    save_webp(canvas, OUT / "banners" / "hero-desktop.webp", 90)
    print("hero desktop")

    mobile_source = download(HERO_MOBILE_SOURCE, RAW / "unsplash-hero-mobile.jpg")
    mobile = grade(Image.open(mobile_source).convert("RGB"))
    mobile = ImageOps.fit(mobile, (1080, 1350), method=Image.LANCZOS, centering=(0.5, 0.5))
    save_webp(mobile, OUT / "banners" / "hero-mobile.webp", 90)
    print("hero mobile")


def write_credits() -> None:
    lines = [
        "# Fotos do mockup — Unsplash",
        "",
        "Licença: https://unsplash.com/license (uso gratuito, sem atribuição obrigatória).",
        "As imagens foram recortadas e convertidas para WebP.",
        "",
    ]
    for slug, url in PRODUCT_SOURCES.items():
        lines.append(f"- `{slug}`: {url}")
    lines.append(f"- `hero-desktop`: {HERO_DESKTOP_SOURCE}")
    lines.append(f"- `hero-mobile`: {HERO_MOBILE_SOURCE}")
    (Path(__file__).resolve().parent / "credits.md").write_text("\n".join(lines) + "\n")


def main() -> None:
    for slug, url in PRODUCT_SOURCES.items():
        build_product(slug, url)
    build_heroes()
    write_credits()
    print(f"assets em {OUT}")


if __name__ == "__main__":
    main()
