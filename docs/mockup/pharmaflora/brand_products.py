#!/usr/bin/env python3
"""Aplica a marca Pharma Flora nas fotos de produto e padroniza a Creatina.

As fotos existem em três tamanhos (card 600x800, full 1200x1600 e thumb
300x400). O selo é posicionado nas mesmas coordenadas relativas em todos os
tamanhos:
- cria um selo vertical com a cruz/folhas + "Pharma Flora";
- aplica o selo no corpo de cada embalagem, com rotação nas fotos inclinadas;
- troca a foto antiga da Creatina Gummy (pote bege com outra marca) por uma
  embalagem branca no mesmo padrão das demais.
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[3]
PRODUCTS = ROOT / "clients" / "pharmaflora" / "public" / "assets" / "products"
LOGO = ROOT / "clients" / "pharmaflora" / "public" / "brand" / "logo-mark.png"
FONT_BOLD = Path("/usr/share/fonts/truetype/space-grotesk/SpaceGrotesk-Bold.ttf")

GREEN = (32, 53, 43, 255)
SALMON = (238, 138, 106, 255)
VARIANTS = ("card", "full", "thumb")


def lockup() -> Image.Image:
    canvas = Image.new("RGBA", (260, 156), (0, 0, 0, 0))
    mark = Image.open(LOGO).convert("RGBA").resize((82, 82), Image.LANCZOS)
    canvas.alpha_composite(mark, (89, 0))

    draw = ImageDraw.Draw(canvas)
    font = ImageFont.truetype(str(FONT_BOLD), 30)
    left = "Pharma "
    right = "Flora"
    left_w = draw.textlength(left, font=font)
    right_w = draw.textlength(right, font=font)
    start = (260 - (left_w + right_w)) / 2
    draw.text((start, 92), left, font=font, fill=GREEN)
    draw.text((start + left_w, 92), right, font=font, fill=SALMON)
    return canvas


def place(base: Image.Image, seal: Image.Image, cx: float, cy: float, width: float, angle: float) -> None:
    scale = width / seal.width
    art = seal.resize((round(width), round(seal.height * scale)), Image.LANCZOS)
    if angle:
        art = art.rotate(angle, expand=True, resample=Image.BICUBIC)

    alpha = art.getchannel("A").point(lambda value: int(value * 0.9))
    art.putalpha(alpha)

    shadow = Image.new("RGBA", art.size, (0, 0, 0, 0))
    shadow.putalpha(art.getchannel("A").point(lambda value: int(value * 0.18)))
    shadow = shadow.filter(ImageFilter.GaussianBlur(2))

    left = round(cx - art.width / 2)
    top = round(cy - art.height / 2)
    base.alpha_composite(shadow, (left + 2, top + 3))
    base.alpha_composite(art, (left, top))


# Coordenadas no tamanho card (600x800): cx, cy, largura do selo, rotação
PLACEMENT = {
    "floral-rescue": (300, 470, 180, 0),
    "gel-creme-hialuronico": (300, 485, 108, 0),
    "homeopatia-ansiedade": (300, 455, 162, 0),
    "imunidade-zinco": (362, 424, 164, -30),
    "melatonina-magnesio": (238, 472, 160, -30),
    "metabolismo-ativo": (300, 462, 164, 0),
    "pre-treino-natural": (342, 442, 160, -30),
    "relax-passiflora": (350, 442, 160, -30),
    "serum-vitamina-c": (300, 470, 152, 0),
    "shampoo-antiqueda": (300, 476, 118, 0),
    "termogenico-verde": (336, 442, 160, -30),
    "tonico-minoxidil": (342, 442, 160, -30),
    "vitamina-d3-k2": (300, 476, 152, 0),
}


def branded(base: Image.Image, seal: Image.Image, cx: float, cy: float, width: float, angle: float) -> Image.Image:
    image = base.copy()
    ratio = image.width / 600
    place(image, seal, cx * ratio, cy * ratio, width * ratio, angle)
    return image


def main() -> None:
    seal = lockup()
    originals = {
        path.name: Image.open(path).convert("RGBA")
        for path in PRODUCTS.glob("*-card.webp")
    }
    originals.update(
        {
            path.name: Image.open(path).convert("RGBA")
            for path in PRODUCTS.glob("*-full.webp")
        }
    )
    originals.update(
        {
            path.name: Image.open(path).convert("RGBA")
            for path in PRODUCTS.glob("*-thumb.webp")
        }
    )

    # Creatina: usa a embalagem branca do sérum, com um leve zoom para não
    # ficar idêntica, e recebe o selo da marca.
    for variant in VARIANTS:
        base = originals[f"serum-vitamina-c-{variant}.webp"].copy()
        zoom = 1.06
        resized = base.resize(
            (round(base.width * zoom), round(base.height * zoom)), Image.LANCZOS
        )
        offset_x = (resized.width - base.width) // 2
        offset_y = (resized.height - base.height) // 2
        base = resized.crop(
            (offset_x, offset_y, offset_x + base.width, offset_y + base.height)
        )
        creatina = branded(base, seal, 300, 476, 152, 0)
        creatina.convert("RGB").save(
            PRODUCTS / f"creatina-beta-alanina-{variant}.webp",
            quality=92,
            method=6,
        )

    for product, (cx, cy, width, angle) in PLACEMENT.items():
        for variant in VARIANTS:
            name = f"{product}-{variant}.webp"
            image = branded(originals[name], seal, cx, cy, width, angle)
            image.convert("RGB").save(PRODUCTS / name, quality=92, method=6)

    print("produtos padronizados e com a marca aplicada em card/full/thumb")


if __name__ == "__main__":
    main()
