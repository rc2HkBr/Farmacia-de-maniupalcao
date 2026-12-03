#!/usr/bin/env python3
"""Gera logo, favicon, OG e banners da Pharma Flora a partir do Instagram."""
from pathlib import Path
import base64
import io

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[3]
SOURCE = Path(__file__).resolve().parent / "source"
BRAND = ROOT / "clients" / "pharmaflora" / "public" / "brand"
BANNERS = ROOT / "clients" / "pharmaflora" / "public" / "assets" / "banners"
COLATTO_HERO = ROOT / "clients" / "colatto" / "public" / "assets" / "banners" / "hero-desktop.webp"

FONT = Path("/usr/share/fonts/truetype/space-grotesk")
SANS_BOLD = FONT / "SpaceGrotesk-Bold.ttf"
SANS_MEDIUM = FONT / "SpaceGrotesk-Medium.ttf"
SANS_REGULAR = FONT / "SpaceGrotesk-Regular.ttf"

GREEN = (32, 53, 43)
SAGE = (111, 165, 140)
SALMON = (238, 138, 106)
CREAM = (251, 247, 242)


def transparent_logo(size: int) -> Image.Image:
    source = Image.open(SOURCE / "instagram-logo.jpg").convert("RGBA")
    pixels = source.load()
    for y in range(source.height):
        for x in range(source.width):
            r, g, b, _ = pixels[x, y]
            if r > 245 and g > 245 and b > 245:
                pixels[x, y] = (r, g, b, 0)
    return source.resize((size, size), Image.LANCZOS)


def build_logo() -> Image.Image:
    logo = transparent_logo(512)
    BRAND.mkdir(parents=True, exist_ok=True)
    logo.save(BRAND / "logo-mark.png")

    white = Image.new("RGBA", (512, 512), (255, 255, 255, 255))
    white.alpha_composite(logo)
    white.resize((180, 180), Image.LANCZOS).convert("RGB").save(BRAND / "apple-touch-icon.png")

    buffer = io.BytesIO()
    logo.resize((128, 128), Image.LANCZOS).save(buffer, "PNG")
    encoded = base64.b64encode(buffer.getvalue()).decode("ascii")
    (BRAND / "favicon.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">'
        f'<image width="128" height="128" href="data:image/png;base64,{encoded}"/>'
        "</svg>\n"
    )
    return logo


def award_crop() -> Image.Image:
    image = Image.open(SOURCE / "instagram-award.jpg").convert("RGB")
    return image.crop((0, 0, image.width, 272))


def build_og(logo: Image.Image) -> None:
    canvas = Image.new("RGB", (1200, 630), CREAM)
    draw = ImageDraw.Draw(canvas)

    logo_big = logo.resize((210, 210), Image.LANCZOS)
    canvas.paste(logo_big, (70, 78), logo_big)

    title = ImageFont.truetype(str(SANS_BOLD), 58)
    small = ImageFont.truetype(str(SANS_MEDIUM), 20)
    accent = ImageFont.truetype(str(SANS_BOLD), 26)

    draw.text((70, 305), "Farmácia", font=small, fill=SAGE)
    draw.text((70, 334), "Pharma Flora", font=title, fill=GREEN)
    draw.text((70, 408), "Manipulação e Drogaria · Unaí-MG", font=small, fill=GREEN)
    draw.text((70, 454), "25 anos de tradição", font=accent, fill=SALMON)
    draw.rounded_rectangle((70, 502, 420, 552), radius=25, fill=GREEN)
    draw.text((94, 516), "Mérito Empresarial 2026", font=small, fill=CREAM)

    photo = award_crop()
    photo = photo.resize((560, 459), Image.LANCZOS)
    mask = Image.new("L", photo.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, photo.width, photo.height), radius=18, fill=255)
    canvas.paste(photo, (590, 86), mask)
    canvas.save(BRAND / "og-image.jpg", quality=92)


def build_hero_mobile(logo: Image.Image) -> None:
    canvas = Image.new("RGB", (1080, 1350), CREAM)
    draw = ImageDraw.Draw(canvas)

    photo = award_crop()
    photo = photo.resize((1000, 819), Image.LANCZOS)
    mask = Image.new("L", photo.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, photo.width, photo.height), radius=22, fill=255)
    canvas.paste(photo, (40, 60), mask)

    logo_big = logo.resize((150, 150), Image.LANCZOS)
    canvas.paste(logo_big, (46, 930), logo_big)

    title = ImageFont.truetype(str(SANS_BOLD), 54)
    body = ImageFont.truetype(str(SANS_MEDIUM), 25)
    small = ImageFont.truetype(str(SANS_REGULAR), 20)

    draw.text((220, 950), "Pharma Flora", font=title, fill=GREEN)
    draw.text((220, 1015), "25 anos de tradição", font=body, fill=SALMON)
    draw.text((220, 1055), "Manipulação e Drogaria · Unaí-MG", font=small, fill=GREEN)
    draw.rounded_rectangle((46, 1160, 590, 1220), radius=30, fill=GREEN)
    draw.text((78, 1177), "Mérito Empresarial 2026", font=small, fill=CREAM)

    canvas.resize((1080, 1350), Image.LANCZOS).save(BANNERS / "hero-mobile.webp", "WEBP", quality=90)


def build_hero_desktop() -> None:
    # Foto real do prêmio no lado direito; esquerda em creme para a coluna de texto.
    photo = award_crop().resize((1318, 1080), Image.LANCZOS)
    canvas = Image.new("RGB", (1920, 1080), CREAM)
    canvas.paste(photo, (602, 0))

    # Suaviza a emenda esquerda da foto com o fundo creme.
    strip = canvas.crop((602, 0, 802, 1080))
    cream = Image.new("RGB", (200, 1080), CREAM)
    mask = Image.linear_gradient("L").rotate(90).resize((200, 1080))
    canvas.paste(Image.composite(strip, cream, mask), (602, 0))
    canvas.save(BANNERS / "hero-desktop.webp", "WEBP", quality=90)


def main() -> None:
    BRAND.mkdir(parents=True, exist_ok=True)
    BANNERS.mkdir(parents=True, exist_ok=True)
    logo = build_logo()
    build_og(logo)
    build_hero_mobile(logo)
    build_hero_desktop()
    print("identidade Pharma Flora gerada")


if __name__ == "__main__":
    main()
