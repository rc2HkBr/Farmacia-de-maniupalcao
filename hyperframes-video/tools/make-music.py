"""Trilha instrumental ORIGINAL e provisória (sintetizada aqui, sem samples).

Pad suave com acordes Cmaj7 - Am7 - Fmaj7 - G6 e notas de sino espaçadas.
Gera assets/audio/trilha-<seg>s.wav para 60, 30 e 15 segundos.
Só usa a biblioteca padrão do Python; o ffmpeg aplica reverb e fades depois.

Uso: python3 tools/make-music.py
"""
import array
import math
import os
import subprocess
import wave

SR = 44100
BEAT = 60 / 76  # 76 bpm
CHORD_BEATS = 8
CHORDS = [  # frequências em Hz
    [130.81, 196.00, 246.94, 329.63],  # Cmaj7 (C3 G3 B3 E4)
    [110.00, 164.81, 196.00, 261.63],  # Am7
    [87.31, 174.61, 220.00, 329.63],   # Fmaj7
    [98.00, 146.83, 246.94, 329.63],   # G6
]
BELLS = [659.25, 587.33, 523.25, 493.88, 523.25, 587.33, 392.00, 440.00]


def render(seconds, out_path):
    n = int(seconds * SR)
    buf = [0.0] * n
    chord_len = CHORD_BEATS * BEAT
    xf = 1.6  # crossfade entre acordes
    t_chord = 0.0
    idx = 0
    while t_chord < seconds:
        notes = CHORDS[idx % len(CHORDS)]
        start = max(0, int((t_chord - xf / 2) * SR))
        end = min(n, int((t_chord + chord_len + xf / 2) * SR))
        length = end - start
        for k, f in enumerate(notes):
            amp = 0.075 if k == 0 else 0.05
            det = 1.0 + (0.0018 * (k - 1.5))
            for i in range(length):
                t = i / SR
                env = min(1.0, t / xf, (length / SR - t) / xf)
                env = max(0.0, env)
                trem = 0.85 + 0.15 * math.sin(2 * math.pi * 0.18 * (start / SR + t) + k)
                ph = 2 * math.pi * f * det * (start / SR + t)
                s = math.sin(ph) + 0.18 * math.sin(2 * ph) + 0.06 * math.sin(3 * ph)
                buf[start + i] += amp * env * trem * s
        # sino suave a cada 2 tempos, a partir do segundo acorde
        if idx >= 1:
            for b in range(0, CHORD_BEATS, 2):
                tb = t_chord + b * BEAT
                if tb >= seconds - 1.5:
                    break
                f = BELLS[(idx * 4 + b // 2) % len(BELLS)]
                s0 = int(tb * SR)
                dur = int(2.2 * SR)
                for i in range(min(dur, n - s0)):
                    t = i / SR
                    env = (1 - math.exp(-t * 60)) * math.exp(-t * 2.4)
                    buf[s0 + i] += 0.045 * env * (math.sin(2 * math.pi * f * t) + 0.25 * math.sin(2 * math.pi * 2 * f * t))
        t_chord += chord_len
        idx += 1

    peak = max(abs(x) for x in buf) or 1.0
    pcm = array.array('h', (int(32767 * 0.8 * x / peak) for x in buf))
    raw = out_path + '.raw.wav'
    with wave.open(raw, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    fade_out = 2.5 if seconds > 20 else 1.5
    subprocess.run([
        'ffmpeg', '-y', '-loglevel', 'error', '-i', raw,
        '-af', (
            'lowpass=f=5200,aecho=0.8:0.6:120|260:0.25|0.18,'
            f'afade=t=in:d=1.5,afade=t=out:st={seconds - fade_out}:d={fade_out},'
            'pan=stereo|c0=c0|c1=c0,loudnorm=I=-24:TP=-3:LRA=7'
        ),
        '-ar', '48000', '-t', str(seconds), out_path,
    ], check=True)
    os.remove(raw)
    print(out_path)


if __name__ == '__main__':
    os.makedirs('assets/audio', exist_ok=True)
    for sec in (60, 30, 15):
        render(sec, f'assets/audio/trilha-{sec}s.wav')
