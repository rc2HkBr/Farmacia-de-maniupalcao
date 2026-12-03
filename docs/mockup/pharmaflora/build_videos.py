#!/usr/bin/env python3
"""Monta os vídeos da Pharma Flora a partir dos reels reais da farmácia.

Entradas em /tmp/opencode:
  pharma-reel.mp4 + bastidores-audio.m4a   (processo de produção)
  quality-reel.mp4 + quality-audio.m4a     (controle de qualidade)
  premio.mp4 + premio-audio.m4a            (Mérito Empresarial / donos)

Saídas em clients/pharmaflora/public/assets/video:
  bastidores.mp4 (pesagem), envase.mp4, qualidade.mp4,
  premio.mp4, quemfaz.mp4 + posters .jpg
e a foto da história em assets/story/premio.jpg.
"""
from pathlib import Path
import shutil
import subprocess

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[3]
VIDEO = ROOT / "clients" / "pharmaflora" / "public" / "assets" / "video"
STORY = ROOT / "clients" / "pharmaflora" / "public" / "assets" / "story"
WORK = Path("/tmp/opencode/pharma-video/final")
LOGO = ROOT / "clients" / "pharmaflora" / "public" / "brand" / "logo-mark.png"
FONT = Path("/usr/share/fonts/truetype/dejavu")
SERIF_BOLD = FONT / "DejaVuSerif-Bold.ttf"
SANS = Path("/usr/share/fonts/truetype/space-grotesk/SpaceGrotesk-Regular.ttf")
SANS_BOLD = Path("/usr/share/fonts/truetype/space-grotesk/SpaceGrotesk-Bold.ttf")

CREAM = (251, 247, 241)
GREEN = (31, 59, 46)
SALMON = (238, 138, 106)
MUTED = (94, 107, 98)
PALE = (244, 235, 221)

SOURCES = {
    "processo": (Path("/tmp/opencode/pharma-reel.mp4"), Path("/tmp/opencode/bastidores-audio.m4a")),
    "qualidade": (Path("/tmp/opencode/quality-reel.mp4"), Path("/tmp/opencode/quality-audio.m4a")),
    "premio": (Path("/tmp/opencode/premio.mp4"), Path("/tmp/opencode/premio-audio.m4a")),
}


def run(args: list[str]) -> None:
    subprocess.run(args, check=True)


def centered(draw, text, font, y, fill, width=720):
    bbox = draw.textbbox((0, 0), text, font=font)
    draw.text(((width - (bbox[2] - bbox[0])) / 2, y), text, font=font, fill=fill)


def still(lines, kicker, subtitle, output, dark=False):
    bg = GREEN if dark else CREAM
    fg = PALE if dark else GREEN
    image = Image.new("RGB", (720, 1280), bg)
    draw = ImageDraw.Draw(image)
    logo = Image.open(LOGO).convert("RGBA").resize((156, 156), Image.LANCZOS)
    image.paste(logo, (282, 168), logo)

    eyebrow = ImageFont.truetype(str(SANS_BOLD), 18)
    title = ImageFont.truetype(str(SERIF_BOLD), 58)
    body = ImageFont.truetype(str(SANS), 21)

    centered(draw, kicker, eyebrow, 388, SALMON)
    baseline = 466 if len(lines) > 1 else 494
    for index, line in enumerate(lines):
        centered(draw, line, title, baseline + index * 74, fg)
    rule_y = baseline + len(lines) * 74 + 46
    draw.rectangle((300, rule_y, 420, rule_y + 3), fill=SALMON)
    centered(draw, subtitle, body, rule_y + 36, PALE if dark else MUTED)
    image.save(output)
    return output


def outro(output):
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
    image.save(output)
    return output


def badge(label: str, output: Path) -> Path:
    """Selo da marca + etapa no canto superior esquerdo."""
    image = Image.new("RGBA", (326, 78), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((0, 0, 325, 77), radius=12, fill=(31, 59, 46, 228))
    logo = Image.open(LOGO).convert("RGBA").resize((44, 44), Image.LANCZOS)
    image.alpha_composite(logo, (14, 17))
    draw.text((70, 16), "PHARMA FLORA", font=ImageFont.truetype(str(SANS_BOLD), 15), fill=(251, 247, 241, 255))
    draw.text((70, 38), label, font=ImageFont.truetype(str(SANS_BOLD), 12), fill=(238, 138, 106, 255))
    image.save(output)
    return output


def still_video(image: Path, output: Path, seconds: float) -> None:
    run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-loop", "1", "-t", str(seconds), "-i", str(image),
            "-f", "lavfi", "-t", str(seconds), "-i", "anullsrc=r=48000:cl=stereo",
            "-vf", f"fade=t=in:st=0:d=0.4,fade=t=out:st={seconds - 0.35}:d=0.35,format=yuv420p",
            "-r", "30", "-c:v", "libx264", "-crf", "20", "-preset", "medium",
            "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2",
            "-shortest", str(output),
        ]
    )


def body_video(source: Path, audio: Path, start: float, duration: float, mark: Path, output: Path, zoom: str = "in") -> None:
    zoom_expr = (
        "min(1.10,1.0+0.00035*on)"
        if zoom == "in"
        else "max(1.0,1.10-0.00035*on)"
    )
    run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-ss", str(start), "-t", str(duration), "-i", str(source),
            "-ss", str(start), "-t", str(duration), "-i", str(audio),
            "-i", str(mark),
            "-filter_complex",
            "[0:v]scale=800:1422,"
            f"zoompan=z='{zoom_expr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=720x1280:fps=30,"
            "eq=brightness=0.012:contrast=1.05:saturation=1.06,"
            "unsharp=5:5:0.3:5:5:0,vignette=PI/5,setsar=1[base];"
            f"[base][2:v]overlay=20:20,fade=t=in:st=0:d=0.25,"
            f"fade=t=out:st={duration - 0.25}:d=0.25[out]",
            "-map", "[out]", "-map", "1:a",
            "-af", "highpass=f=85,lowpass=f=12000,dynaudnorm=f=200:g=5,volume=1.03",
            "-c:v", "libx264", "-crf", "23", "-preset", "medium",
            "-pix_fmt", "yuv420p", "-r", "30",
            "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2",
            "-shortest", str(output),
        ]
    )


def concat(parts: list[Path], output: Path) -> None:
    list_file = WORK / "concat.txt"
    list_file.write_text("\n".join(f"file '{p}'" for p in parts) + "\n")
    run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-f", "concat", "-safe", "0", "-i", str(list_file),
            "-c:v", "libx264", "-crf", "23", "-preset", "medium",
            "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k",
            "-ar", "48000", "-ac", "2", "-movflags", "+faststart",
            str(output),
        ]
    )


def poster(video: Path, at: float, output: Path) -> None:
    run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-ss", str(at), "-i", str(video), "-frames:v", "1",
            "-q:v", "3", str(output),
        ]
    )


def build(name: str, source_key: str, start: float, duration: float, *,
          lines: list[str], kicker: str, subtitle: str, dark: bool,
          badge_label: str, poster_at: float, zoom: str = "in") -> None:
    source, audio = SOURCES[source_key]
    intro = still(lines, kicker, subtitle, WORK / f"{name}-intro.png", dark=dark)
    end = outro(WORK / f"{name}-outro.png")
    intro_video = WORK / f"{name}-intro.mp4"
    end_video = WORK / f"{name}-outro.mp4"
    still_video(intro, intro_video, 1.7)
    still_video(end, end_video, 2.0)

    body = WORK / f"{name}-body.mp4"
    body_video(source, audio, start, duration, badge(badge_label, WORK / f"{name}-badge.png"), body, zoom=zoom)

    final = WORK / f"{name}.mp4"
    concat([intro_video, body, end_video], final)
    shutil.copyfile(final, VIDEO / f"{name}.mp4")
    poster(VIDEO / f"{name}.mp4", poster_at, VIDEO / f"{name}.jpg")


def story_photo() -> None:
    STORY.mkdir(parents=True, exist_ok=True)
    run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-ss", "0", "-i", str(SOURCES["premio"][0]), "-frames:v", "1",
            "-vf", "crop=1080:1350:0:150,scale=900:1125,"
                   "eq=brightness=0.02:contrast=1.03:saturation=1.02",
            "-q:v", "2", str(STORY / "premio.jpg"),
        ]
    )


def main() -> None:
    for source, audio in SOURCES.values():
        if not source.exists():
            raise SystemExit(f"Fonte não encontrada: {source}")
        if not audio.exists():
            raise SystemExit(f"Áudio não encontrado: {audio}")
    WORK.mkdir(parents=True, exist_ok=True)
    VIDEO.mkdir(parents=True, exist_ok=True)

    # Produção — capítulos com a voz da farmacêutica.
    build(
        "bastidores", "processo", 8, 20,
        lines=["Pesagem", "e conferência"],
        kicker="ETAPA 01",
        subtitle="Cada grama importa",
        dark=False,
        badge_label="ETAPA 01 · PESAGEM",
        poster_at=11.8,
        zoom="in",
    )
    build(
        "conferencia", "processo", 32, 20,
        lines=["Conferência", "e identificação"],
        kicker="ETAPA 02",
        subtitle="Cada etapa registrada",
        dark=False,
        badge_label="ETAPA 02 · CONFERÊNCIA",
        poster_at=2.2,
        zoom="out",
    )
    build(
        "qualidade", "qualidade", 15, 30,
        lines=["Controle de", "qualidade"],
        kicker="ETAPA 03",
        subtitle="Cada detalhe importa",
        dark=False,
        badge_label="ETAPA 03 · QUALIDADE",
        poster_at=13.8,
        zoom="in",
    )

    # Sobre nós — donos e equipe.
    build(
        "premio", "premio", 0, 32,
        lines=["Mérito", "Empresarial"],
        kicker="2026",
        subtitle="25 anos de história",
        dark=True,
        badge_label="2026 · MÉRITO EMPRESARIAL",
        poster_at=31.8,
        zoom="in",
    )
    build(
        "quemfaz", "processo", 0, 14,
        lines=["Quem faz a", "Pharma Flora"],
        kicker="NOSSA EQUIPE",
        subtitle="Gente de Unaí, para Unaí",
        dark=False,
        badge_label="NOSSA EQUIPE",
        poster_at=2.4,
        zoom="out",
    )

    story_photo()
    print("vídeos da Pharma Flora gerados")


if __name__ == "__main__":
    main()
