#!/usr/bin/env python3
"""Monta os 4 blocos de preparo da Pharma Flora no estilo da Colatto.

Sem fala: a história é contada pelo texto no painel inferior, com cortes de
B-roll do processo real. Saída 720x1280, pronta para o site.
"""
from pathlib import Path
import subprocess
import textwrap

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[3]
SOURCE = {
    "processo": Path("/tmp/opencode/pharma-reel.mp4"),
    "qualidade": Path("/tmp/opencode/quality-reel.mp4"),
}
AUDIO = {
    "processo": Path("/tmp/opencode/bastidores-audio.m4a"),
    "qualidade": Path("/tmp/opencode/quality-audio.m4a"),
}
WORK = Path("/tmp/opencode/pharma-preparo")
OUT = ROOT / "clients" / "pharmaflora" / "public" / "assets" / "video"

FONT_DIR = Path("/usr/share/fonts/truetype/space-grotesk")
FONT_BOLD = FONT_DIR / "SpaceGrotesk-Bold.ttf"
FONT_MEDIUM = FONT_DIR / "SpaceGrotesk-Medium.ttf"
FONT_REGULAR = FONT_DIR / "SpaceGrotesk-Regular.ttf"

GREEN = (32, 53, 43, 255)
SALMON = (238, 138, 106, 255)
CREAM = (251, 247, 241, 255)
MUTED = (201, 188, 173, 255)

STEPS = [
    {
        "id": "receita",
        "number": "01",
        "title": "Seu pedido chega até nós",
        "text": "Você envia a receita pelo site ou WhatsApp. A farmacêutica confere a prescrição, monta o orçamento e acompanha cada etapa.",
        "segments": [("processo", 0, 8)],
    },
    {
        "id": "pesagem",
        "number": "02",
        "title": "Pesagem e manipulação",
        "text": "Cada ativo é pesado e conferido em ambiente controlado. A fórmula é manipulada conforme a prescrição, com registro de lote.",
        "segments": [("processo", 22, 34)],
    },
    {
        "id": "qualidade",
        "number": "03",
        "title": "Controle de qualidade",
        "text": "As cápsulas passam por conferência de dose, encapsulamento e identificação. Lote e validade acompanham o seu pedido.",
        "segments": [("qualidade", 15, 35)],
    },
    {
        "id": "entrega",
        "number": "04",
        "title": "Pronto para você",
        "text": "O pedido é conferido, embalado e entregue por motoboy em Unaí ou retirado na farmácia. Você acompanha tudo pelo WhatsApp.",
        "segments": [("processo", 34, 52)],
    },
]


def run(args: list[str]) -> None:
    subprocess.run(args, check=True)


def make_overlay(step: dict) -> Path:
    """Selo mínimo no topo; o vídeo fica limpo para ser visto por inteiro."""
    image = Image.new("RGBA", (720, 1280), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)

    # Marca no canto superior esquerdo
    draw.rounded_rectangle((24, 24, 306, 92), radius=24, fill=(32, 53, 43, 210))
    logo = Image.open(ROOT / "clients" / "pharmaflora" / "public" / "brand" / "logo-mark.png")
    logo = logo.convert("RGBA").resize((38, 38), Image.LANCZOS)
    image.alpha_composite(logo, (38, 38))
    draw.text(
        (86, 38),
        "Pharma Flora",
        font=ImageFont.truetype(str(FONT_BOLD), 18),
        fill=CREAM,
    )
    draw.text(
        (86, 62),
        "MANIPULAÇÃO E DROGARIA",
        font=ImageFont.truetype(str(FONT_MEDIUM), 8),
        fill=SALMON,
    )

    # Contador discreto no canto superior direito
    draw.rounded_rectangle((598, 30, 696, 76), radius=23, fill=(32, 53, 43, 150))
    draw.text(
        (616, 45),
        f'{step["number"]} / 04',
        font=ImageFont.truetype(str(FONT_MEDIUM), 13),
        fill=CREAM,
    )

    path = WORK / f'overlay-{step["id"]}.png'
    image.save(path)
    return path


def extract(source_key: str, start: float, end: float, destination: Path) -> None:
    duration = end - start
    run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-ss", str(start), "-t", str(duration), "-i", str(SOURCE[source_key]),
            "-ss", str(start), "-t", str(duration), "-i", str(AUDIO[source_key]),
            "-map", "0:v", "-map", "1:a",
            "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,setsar=1",
            "-c:v", "libx264", "-crf", "20", "-preset", "medium",
            "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2",
            "-shortest", str(destination),
        ]
    )


def build_step(step: dict) -> None:
    parts = []
    for index, (source_key, start, end) in enumerate(step["segments"], start=1):
        part = WORK / f'{step["id"]}-part-{index}.mp4'
        extract(source_key, start, end, part)
        parts.append(part)

    concat_file = WORK / f'{step["id"]}-concat.txt'
    concat_file.write_text("\n".join(f"file '{part}'" for part in parts) + "\n")
    source = WORK / f'{step["id"]}-raw.mp4'
    run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-f", "concat", "-safe", "0", "-i", str(concat_file),
            "-c", "copy", str(source),
        ]
    )

    overlay = make_overlay(step)
    output = OUT / f'preparo-{step["number"]}-{step["id"]}.mp4'
    OUT.mkdir(parents=True, exist_ok=True)
    run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-i", str(source), "-i", str(overlay),
            "-filter_complex", "[0:v][1:v]overlay=0:0,fade=t=in:st=0:d=0.35[out]",
            "-map", "[out]", "-map", "0:a",
            "-c:v", "libx264", "-crf", "22", "-preset", "medium",
            "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2",
            "-movflags", "+faststart", str(output),
        ]
    )

    poster = OUT / f'preparo-{step["number"]}-{step["id"]}.jpg'
    run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-ss", "1", "-i", str(output), "-frames:v", "1",
            "-q:v", "3", str(poster),
        ]
    )
    print(f'{output.name} + {poster.name}')


def main() -> None:
    for key, path in SOURCE.items():
        if not path.exists():
            raise SystemExit(f"Vídeo original não encontrado: {path}")
    WORK.mkdir(parents=True, exist_ok=True)
    for step in STEPS:
        build_step(step)


if __name__ == "__main__":
    main()
