#!/usr/bin/env python3
"""ينشئ نغمات التنبيه (100% و200% و300%) داخل assets/sounds.

كل النغمات مُصنَّعة رياضيًا (بدون أي ملفات صوت محمية بحقوق نشر).
التضخيم: تمرير الإشارة على تابع تشبّع ناعم tanh ثم ضبط الذروة، وهذا يرفع
مستوى الصوت المسموع فعليًا، لكنه لا يتجاوز أقصى مستوى يسمح به الجهاز.

التشغيل:  python3 tools/generate_sounds.py
"""
import math
import os
import struct
import wave

RATE = 44100
OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "sounds")


def env_adsr(t, dur, attack=0.008, decay_tau=0.9):
    a = min(1.0, t / attack) if attack > 0 else 1.0
    return a * math.exp(-t / decay_tau)


def tone_bell(dur=2.2):
    partials = [(1.0, 1.0, 0.95), (2.01, 0.45, 0.7), (2.99, 0.22, 0.5), (4.18, 0.1, 0.35)]
    base = 622.0
    out = []
    n = int(RATE * dur)
    for i in range(n):
        t = i / RATE
        s = 0.0
        for mult, amp, tau in partials:
            s += amp * math.sin(2 * math.pi * base * mult * t) * math.exp(-t / tau)
        s *= min(1.0, t / 0.006)
        out.append(s)
    return out


def tone_chime(dur=1.7):
    notes = [(0.0, 523.25), (0.30, 659.25), (0.60, 783.99)]
    out = [0.0] * int(RATE * dur)
    for start, freq in notes:
        i0 = int(start * RATE)
        length = int(0.9 * RATE)
        for j in range(length):
            if i0 + j >= len(out):
                break
            t = j / RATE
            s = (
                math.sin(2 * math.pi * freq * t)
                + 0.22 * math.sin(2 * math.pi * freq * 2 * t)
                + 0.08 * math.sin(2 * math.pi * freq * 3 * t)
            )
            out[i0 + j] += s * math.exp(-t / 0.38) * min(1.0, t / 0.006)
    return out


def tone_beep(dur=1.0):
    out = [0.0] * int(RATE * dur)
    for start in (0.0, 0.26, 0.52):
        i0 = int(start * RATE)
        length = int(0.15 * RATE)
        for j in range(length):
            if i0 + j >= len(out):
                break
            t = j / RATE
            s = math.sin(2 * math.pi * 880.0 * t) + 0.18 * math.sin(2 * math.pi * 1760.0 * t)
            fade = min(1.0, t / 0.004) * min(1.0, (0.15 - t) / 0.02)
            out[i0 + j] += s * max(0.0, fade)
    return out


def tone_naghma(dur=2.0):
    notes = [(0.0, 392.0), (0.22, 523.25), (0.44, 659.25), (0.66, 783.99)]
    out = [0.0] * int(RATE * dur)
    for start, freq in notes:
        i0 = int(start * RATE)
        length = int(1.2 * RATE)
        for j in range(length):
            if i0 + j >= len(out):
                break
            t = j / RATE
            s = (
                math.sin(2 * math.pi * freq * t)
                + 0.35 * math.sin(2 * math.pi * freq * 2 * t)
                + 0.12 * math.sin(2 * math.pi * freq * 3 * t)
            )
            out[i0 + j] += s * math.exp(-t / 0.42) * min(1.0, t / 0.005)
    return out


TONES = {
    "bell": tone_bell,
    "chime": tone_chime,
    "beep": tone_beep,
    "naghma": tone_naghma,
}

# مقدار التشبّع لكل درجة تضخيم. 1.0 = بدون تغيير.
DRIVES = {100: 1.0, 200: 2.0, 300: 3.4}


def normalize(samples, peak=0.85):
    top = max(abs(s) for s in samples) or 1.0
    return [s * peak / top for s in samples]


def amplify(samples, drive):
    if drive == 1.0:
        return samples
    norm = math.tanh(drive)
    return [math.tanh(drive * s) / norm for s in samples]


def rms_db(samples):
    if not samples:
        return -120.0
    acc = sum(s * s for s in samples) / len(samples)
    return 10 * math.log10(max(acc, 1e-12))


def write_wav(path, samples):
    frames = b"".join(struct.pack("<h", max(-32767, min(32767, int(round(s * 32767))))) for s in samples)
    with wave.open(path, "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(RATE)
        f.writeframes(frames)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    for name, fn in TONES.items():
        base = normalize(fn())
        base_rms = rms_db(base)
        for boost, drive in DRIVES.items():
            samples = amplify(base, drive)
            path = os.path.join(OUT_DIR, f"{name}_{boost}.wav")
            write_wav(path, samples)
            gain = rms_db(samples) - base_rms
            print(f"{name}_{boost}.wav  rms_gain={gain:+.1f} dB  bytes={os.path.getsize(path)}")


if __name__ == "__main__":
    main()
