#!/usr/bin/env python3
"""Refresca o vídeo de bastidores: intro, marca d'água, cor e outro."""
from pathlib import Path
import shutil
import subprocess

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[3]
VIDEO = ROOT / "clients" / "pharmaflora" / "public" / "assets" / "video"
SOURCE = VIDEO / "bastidores.mp4"
WORK = Path("/tmp/opencode/pharma-video")
LOGO = ROOT / "clients" / "pharmaflora" / "public" / "brand" / "logo-mark.png"
FONT = Path("/usr/share/fonts/truetype/dejavu")
SERIF = FONT / "DejaVuSerif.ttf"
SERIF_BOLD = FONT / "DejaVuSerif-Bold.ttf"
SANS = Path("/usr/share/fonts/truetype/space-grotesk/SpaceGrotesk-Regular.ttf")
SANS_BOLD = Path("/usr/share/fonts/truetype/space-grotesk/SpaceGrotesk-Bold.ttf")

CREAM = (251, 247, 241)
GREEN = (31, 59, 46)
SALMON = (238, 138, 106)
MUTED = (94, 107, 98)


def run(args: list[str]) -> None:
    subprocess.run(args, check=True)


def centered(draw, text, font, y, fill, width=720):
    bbox = draw.textbbox((0, 0), text, font=font)
    draw.text(((width - (bbox[2] - bbox[0])) / 2, y), text, font=font, fill=fill)


def intro() -> Path:
    image = Image.new("RGB", (720, 1280), CREAM)
    draw = ImageDraw.Draw(image)
    logo = Image.open(LOGO).convert("RGBA").resize((160, 160), Image.LANCZOS)
    image.paste(logo, (280, 170), logo)

    eyebrow = ImageFont.truetype(str(SANS_BOLD), 18)
    title = ImageFont.truetype(str(SERIF_BOLD), 62)
    body = ImageFont.truetype(str(SANS), 22)

    centered(draw, "BASTIDORES", eyebrow, 390, SALMON)
    centered(draw, "Pesagem", title, 470, GREEN)
    centered(draw, "monitorada", title, 545, GREEN)
    draw.rectangle((300, 655, 420, 658), fill=SALMON)
    centered(draw, "Cuidado em cada etapa", body, 695, MUTED)
    path = WORK / "intro.png"
    image.save(path)
    return path


def outro() -> Path:
    image = Image.new("RGB", (720, 1280), GREEN)
    draw = ImageDraw.Draw(image)
    logo = Image.open(LOGO).convert("RGBA").resize((150, 150), Image.LANCZOS)
    image.paste(logo, (285, 230), logo)

    brand = ImageFont.truetype(str(SERIF_BOLD), 58)
    years = ImageFont.truetype(str(SANS_BOLD), 26)
    body = ImageFont.truetype(str(SANS), 19)

    centered(draw, "Pharma Flora", brand, 460, CREAM)
    centered(draw, "25 anos de tradição", years, 545, SALMON)
    draw.rectangle((300, 610, 420, 613), fill=SALMON)
    centered(draw, "Manipulação e drogaria · Unaí-MG", body, 645, CREAM)
    path = WORK / "outro.png"
    image.save(path)
    return path


def watermark() -> Path:
    image = Image.new("RGBA", (248, 64), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((0, 0, 247, 63), radius=10, fill=(31, 59, 46, 222))
    logo = Image.open(LOGO).convert("RGBA").resize((44, 44), Image.LANCZOS)
    image.alpha_composite(logo, (12, 10))
    font = ImageFont.truetype(str(SANS_BOLD), 15)
    draw.text((68, 14), "PHARMA FLORA", font=font, fill=(251, 247, 241, 255))
    draw.text((68, 34), "Unaí-MG", font=ImageFont.truetype(str(SANS), 11), fill=(238, 138, 106, 255))
    path = WORK / "watermark.png"
    image.save(path)
    return path


def still_video(image: Path, output: Path) -> None:
    run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-loop",
            "1",
            "-t",
            "2",
            "-i",
            str(image),
            "-vf",
            "fade=t=in:st=0:d=0.4,fade=t=out:st=1.6:d=0.4,format=yuv420p",
            "-r",
            "30",
            "-c:v",
            "libx264",
            "-crf",
            "20",
            "-preset",
            "medium",
            str(output),
        ]
    )


def main() -> None:
    if not SOURCE.exists():
        raise SystemExit(f"Vídeo não encontrado: {SOURCE}")
    WORK.mkdir(parents=True, exist_ok=True)

    intro_path = intro()
    outro_path = outro()
    mark = watermark()
    intro_video = WORK / "intro.mp4"
    outro_video = WORK / "outro.mp4"
    still_video(intro_path, intro_video)
    still_video(outro_path, outro_video)

    main_video = WORK / "main.mp4"
    run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(SOURCE),
            "-i",
            str(mark),
            "-filter_complex",
            "[0:v]eq=brightness=0.015:contrast=1.04:saturation=1.06[base];[base][1:v]overlay=24:24",
            "-an",
            "-c:v",
            "libx264",
            "-crf",
            "22",
            "-preset",
            "medium",
            "-pix_fmt",
            "yuv420p",
            "-r",
            "30",
            str(main_video),
        ]
    )

    list_file = WORK / "concat.txt"
    list_file.write_text(
        "\n".join(f"file '{path}'" for path in (intro_video, main_video, outro_video)) + "\n"
    )
    edited = WORK / "edited.mp4"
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
            str(list_file),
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
            str(edited),
        ]
    )
    shutil.copyfile(edited, SOURCE)

    run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-ss",
            "3",
            "-i",
            str(SOURCE),
            "-frames:v",
            "1",
            "-q:v",
            "3",
            str(VIDEO / "bastidores.jpg"),
        ]
    )
    print("vídeo de bastidores atualizado")


if __name__ == "__main__":
    main()
