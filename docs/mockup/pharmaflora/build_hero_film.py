#!/usr/bin/env python3
"""Monta o filme do hero com começo, meio e fim.

Usa os vídeos reais de preparo (com áudio) e cria cartelas de abertura e
fechamento. Saída 4:5, 720x900, pronta para o quadro do hero.
"""
from pathlib import Path
import shutil
import subprocess

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[3]
VIDEO = ROOT / "clients" / "pharmaflora" / "public" / "assets" / "video"
WORK = Path("/tmp/opencode/pharma-hero-film")
LOGO = ROOT / "clients" / "pharmaflora" / "public" / "brand" / "logo-mark.png"
FONT_DIR = Path("/usr/share/fonts/truetype/space-grotesk")
FONT_BOLD = FONT_DIR / "SpaceGrotesk-Bold.ttf"
FONT_MEDIUM = FONT_DIR / "SpaceGrotesk-Medium.ttf"
FONT_REGULAR = FONT_DIR / "SpaceGrotesk-Regular.ttf"

CREAM = (251, 247, 241)
GREEN = (32, 53, 43)
SALMON = (238, 138, 106)
MUTED = (94, 107, 98)

SEGMENTS = [
    ("preparo-01-receita.mp4", 1.5),
    ("preparo-02-pesagem.mp4", 5.0),
    ("preparo-03-qualidade.mp4", 5.0),
    ("preparo-04-entrega.mp4", 5.0),
]


def run(args: list[str]) -> None:
    subprocess.run(args, check=True)


def centered(draw, text, font, y, fill, width=720):
    bbox = draw.textbbox((0, 0), text, font=font)
    draw.text(((width - (bbox[2] - bbox[0])) / 2, y), text, font=font, fill=fill)


def card(kind: str, output: Path) -> Path:
    image = Image.new("RGB", (720, 900), CREAM if kind == "intro" else GREEN)
    draw = ImageDraw.Draw(image)
    dark = kind == "outro"
    logo = Image.open(LOGO).convert("RGBA").resize((140, 140), Image.LANCZOS)
    image.paste(logo, (290, 150), logo)

    eyebrow = ImageFont.truetype(str(FONT_BOLD), 17)
    title = ImageFont.truetype(str(FONT_BOLD), 48)
    body = ImageFont.truetype(str(FONT_REGULAR), 20)

    if kind == "intro":
        centered(draw, "POR DENTRO DA PHARMA FLORA", eyebrow, 345, SALMON)
        centered(draw, "Do laboratório", title, 395, GREEN)
        centered(draw, "para você", title, 452, GREEN)
        draw.rectangle((300, 535, 420, 538), fill=SALMON)
        centered(draw, "Manipulação e drogaria · Unaí-MG", body, 575, MUTED)
    else:
        centered(draw, "Pharma Flora", title, 365, CREAM)
        centered(draw, "Sua fórmula, do jeito certo.", body, 445, SALMON)
        draw.rectangle((300, 500, 420, 503), fill=SALMON)
        centered(draw, "25 anos cuidando de Unaí", body, 540, CREAM)
    image.save(output)
    return output


def still_video(image: Path, output: Path, seconds: float) -> None:
    run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-loop", "1", "-t", str(seconds), "-i", str(image),
            "-f", "lavfi", "-t", str(seconds), "-i", "anullsrc=r=48000:cl=stereo",
            "-vf", f"fade=t=in:st=0:d=0.3,fade=t=out:st={seconds - 0.3}:d=0.3,format=yuv420p",
            "-r", "30", "-c:v", "libx264", "-crf", "20", "-preset", "medium",
            "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2",
            "-shortest", str(output),
        ]
    )


def segment(source: Path, seconds: float, output: Path) -> None:
    run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-ss", "0", "-t", str(seconds), "-i", str(source),
            "-vf",
            "scale=720:900:force_original_aspect_ratio=increase,"
            "crop=720:900,setsar=1,"
            f"fade=t=in:st=0:d=0.25,fade=t=out:st={seconds - 0.25}:d=0.25,format=yuv420p",
            "-af", f"afade=t=in:st=0:d=0.2,afade=t=out:st={seconds - 0.2}:d=0.2",
            "-r", "30", "-c:v", "libx264", "-crf", "22", "-preset", "medium",
            "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2",
            "-shortest", str(output),
        ]
    )


def main() -> None:
    WORK.mkdir(parents=True, exist_ok=True)
    intro = card("intro", WORK / "intro.png")
    outro = card("outro", WORK / "outro.png")
    intro_video = WORK / "intro.mp4"
    outro_video = WORK / "outro.mp4"
    still_video(intro, intro_video, 1.6)
    still_video(outro, outro_video, 2.2)

    parts = [intro_video]
    for index, (name, seconds) in enumerate(SEGMENTS, start=1):
        out = WORK / f"scene-{index}.mp4"
        segment(VIDEO / name, seconds, out)
        parts.append(out)
    parts.append(outro_video)

    list_file = WORK / "concat.txt"
    list_file.write_text("\n".join(f"file '{part}'" for part in parts) + "\n")
    final = WORK / "hero-film.mp4"
    run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-f", "concat", "-safe", "0", "-i", str(list_file),
            "-c:v", "libx264", "-crf", "23", "-preset", "medium",
            "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k",
            "-ar", "48000", "-ac", "2", "-movflags", "+faststart",
            str(final),
        ]
    )
    shutil.copyfile(final, VIDEO / "hero-film.mp4")
    run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-ss", "3", "-i", str(VIDEO / "hero-film.mp4"),
            "-frames:v", "1", "-q:v", "3", str(VIDEO / "hero-film.jpg"),
        ]
    )
    print("hero film gerado")


if __name__ == "__main__":
    main()
