#!/usr/bin/env python3
"""Edita o reel da Colatto em 4 blocos de preparo, sem a fala original."""
from pathlib import Path
import subprocess
import textwrap

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[3]
SOURCE = Path("/tmp/opencode/reel-full.mp4")
WORK = Path("/tmp/opencode/prep")
OUT = ROOT / "clients" / "colatto" / "public" / "assets" / "video"

FONT_DIR = Path("/usr/share/fonts/truetype/space-grotesk")
FONT_BOLD = FONT_DIR / "SpaceGrotesk-Bold.ttf"
FONT_MEDIUM = FONT_DIR / "SpaceGrotesk-Medium.ttf"
FONT_REGULAR = FONT_DIR / "SpaceGrotesk-Regular.ttf"

INK = (10, 11, 12, 255)
MINT = (168, 221, 211, 255)
WHITE = (255, 255, 255, 255)
MUTED = (201, 207, 210, 255)

STEPS = [
    {
        "id": "pedido",
        "number": "01",
        "title": "Seu pedido chega até nós",
        "text": "Você envia a receita pelo site ou WhatsApp. O farmacêutico confere a prescrição, monta o orçamento e acompanha cada etapa.",
        "segments": [(5.0, 6.8), (18.0, 19.5)],
    },
    {
        "id": "manipulacao",
        "number": "02",
        "title": "Manipulação sob medida",
        "text": "Os ativos são pesados e conferidos em ambiente controlado. A fórmula é manipulada conforme a prescrição, com equipamentos calibrados.",
        "segments": [(28, 48)],
    },
    {
        "id": "qualidade",
        "number": "03",
        "title": "Controle de qualidade",
        "text": "As cápsulas passam por conferência de peso, encapsulamento, selagem e rotulagem. Lote e validade vão no rótulo.",
        "segments": [(48, 72)],
    },
    {
        "id": "entrega",
        "number": "04",
        "title": "Pronto para você",
        "text": "O pedido é conferido, embalado e entregue por motoboy em Unaí ou retirado na farmácia. Você acompanha tudo pelo WhatsApp.",
        "segments": [(72, 78), (103, 107.5)],
    },
]


def run(args: list[str]) -> None:
    subprocess.run(args, check=True)


def make_overlay(step: dict) -> Path:
    image = Image.new("RGBA", (720, 1280), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)

    for y in range(0, 180):
        alpha = int(150 * (1 - y / 180))
        draw.line([(0, y), (720, y)], fill=(10, 11, 12, alpha))
    for y in range(760, 900):
        alpha = int(230 * ((y - 760) / 140))
        draw.line([(0, y), (720, y)], fill=(10, 11, 12, alpha))
    draw.rectangle((0, 900, 720, 1280), fill=INK)
    draw.rectangle((0, 900, 720, 903), fill=MINT)

    brand = ImageFont.truetype(str(FONT_BOLD), 24)
    brand_sub = ImageFont.truetype(str(FONT_MEDIUM), 11)
    counter = ImageFont.truetype(str(FONT_MEDIUM), 14)
    number = ImageFont.truetype(str(FONT_BOLD), 54)
    title = ImageFont.truetype(str(FONT_BOLD), 31)
    body = ImageFont.truetype(str(FONT_REGULAR), 20)
    footer = ImageFont.truetype(str(FONT_MEDIUM), 12)

    draw.text((38, 34), "COLATTO", font=brand, fill=WHITE)
    draw.text((38, 66), "FARMÁCIA DE MANIPULAÇÃO", font=brand_sub, fill=MINT)
    draw.text((600, 38), f'{step["number"]} / 04', font=counter, fill=MUTED)

    draw.text((38, 926), step["number"], font=number, fill=MINT)
    draw.text((125, 938), step["title"], font=title, fill=WHITE)

    lines = textwrap.wrap(step["text"], width=44)
    y = 1002
    for line in lines[:4]:
        draw.text((40, y), line, font=body, fill=MUTED)
        y += 28

    draw.text((40, 1238), "Farmácia Colatto · Unaí-MG", font=footer, fill=MUTED)

    path = WORK / f'overlay-{step["id"]}.png'
    image.save(path)
    return path


def extract(segment: tuple[int, int], destination: Path) -> None:
    start, end = segment
    duration = end - start
    run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-ss",
            str(start),
            "-i",
            str(SOURCE),
            "-t",
            str(duration),
            "-an",
            "-c:v",
            "libx264",
            "-crf",
            "20",
            "-preset",
            "medium",
            "-pix_fmt",
            "yuv420p",
            str(destination),
        ]
    )


def build_step(step: dict) -> None:
    parts = []
    for index, segment in enumerate(step["segments"], start=1):
        part = WORK / f'{step["id"]}-part-{index}.mp4'
        extract(segment, part)
        parts.append(part)

    if len(parts) == 1:
        source = parts[0]
    else:
        concat_file = WORK / f'{step["id"]}-concat.txt'
        concat_file.write_text("\n".join(f"file '{part}'" for part in parts) + "\n")
        source = WORK / f'{step["id"]}-raw.mp4'
        run(
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(concat_file),
                "-c",
                "copy",
                str(source),
            ]
        )

    overlay = make_overlay(step)
    output = OUT / f'preparo-{step["number"]}-{step["id"]}.mp4'
    OUT.mkdir(parents=True, exist_ok=True)
    run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(source),
            "-i",
            str(overlay),
            "-filter_complex",
            "[0:v][1:v]overlay=0:0,fade=t=in:st=0:d=0.35",
            "-an",
            "-c:v",
            "libx264",
            "-crf",
            "22",
            "-preset",
            "medium",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            str(output),
        ]
    )

    poster = OUT / f'preparo-{step["number"]}-{step["id"]}.jpg'
    run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-ss",
            "1",
            "-i",
            str(output),
            "-frames:v",
            "1",
            "-q:v",
            "3",
            str(poster),
        ]
    )
    print(f'{output.name} + {poster.name}')


def main() -> None:
    if not SOURCE.exists():
        raise SystemExit(f"Vídeo original não encontrado: {SOURCE}")
    WORK.mkdir(parents=True, exist_ok=True)
    for step in STEPS:
        build_step(step)


if __name__ == "__main__":
    main()
