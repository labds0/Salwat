#!/usr/bin/env python3
"""ينشئ أيقونات التطبيق وشاشة البداية وأيقونة الإشعارات.

الرسم بسيط: قبة جامع ومنارتان وهلال، بلون واحد على خلفية خضراء.
التشغيل: python3 tools/generate_icons.py
"""
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "assets")

GREEN = (15, 92, 70, 255)
CREAM = (247, 243, 231, 255)
GOLD = (201, 162, 39, 255)
S = 4  # معامل التكبير لتنعيم الحواف


def crescent(draw, cx, cy, r, color, offset=(0.28, -0.18), shrink=0.78):
    """هلال: دائرتان، الكبيرة ملونة والصغيرة بلون الخلفية فوقها."""
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color)
    r2 = r * shrink
    ox = cx + offset[0] * r
    oy = cy + offset[1] * r
    draw.ellipse([ox - r2, oy - r2, ox + r2, oy + r2], fill=GREEN)


def mosque(size, glyph_color, with_door=False, scale=1.0):
    """يرسم الجامع على خلفية شفافة."""
    canvas = Image.new("RGBA", (size * S, size * S), (0, 0, 0, 0))
    draw = ImageDraw.Draw(canvas)
    w = h = size * S
    cx = w / 2

    def sx(value):
        """يحوّل إحداثيات نسبية إلى بكسل مع مراعاة الحجم."""
        return (w / 2) + (value - 0.5) * w * scale

    def sy(value):
        return (h / 2) + (value - 0.5) * h * scale

    base_top, base_bottom = sy(0.66), sy(0.83)
    draw.rectangle([sx(0.24), base_top, sx(0.76), base_bottom], fill=glyph_color)

    # القبة
    draw.ellipse([sx(0.30), sy(0.44), sx(0.70), sy(0.72)], fill=glyph_color)
    draw.rectangle([sx(0.30), sy(0.58), sx(0.70), sy(0.68)], fill=glyph_color)

    # المنارتان
    for x in (0.20, 0.80):
        draw.rectangle([sx(x - 0.035), sy(0.46), sx(x + 0.035), base_bottom], fill=glyph_color)
        draw.ellipse([sx(x - 0.045), sy(0.40), sx(x + 0.045), sy(0.50)], fill=glyph_color)

    # الهلال فوق القبة
    r = 0.085 * w * scale
    crescent(draw, cx, sy(0.34), r, glyph_color)

    if with_door:
        # باب مقوّس: يُرسم بلون الخلفية الأخضر داخل القاعدة
        draw.rectangle([sx(0.455), sy(0.72), sx(0.545), base_bottom], fill=GREEN)
        draw.ellipse([sx(0.455), sy(0.68), sx(0.545), sy(0.76)], fill=GREEN)

    return canvas.resize((size, size), Image.LANCZOS)


def icon_full(size=1024):
    canvas = Image.new("RGBA", (size, size), GREEN)
    draw = ImageDraw.Draw(canvas)
    # حلقة ذهبية رقيقة
    pad = size * 0.055
    draw.ellipse([pad, pad, size - pad, size - pad], outline=GOLD, width=max(2, size // 110))
    glyph = mosque(size, CREAM, with_door=True, scale=0.72)
    canvas.alpha_composite(glyph)
    return canvas.convert("RGB")


def adaptive_foreground(size=1024):
    return mosque(size, CREAM, with_door=False, scale=0.56)


def adaptive_background(size=1024):
    return Image.new("RGBA", (size, size), GREEN)


def monochrome(size=1024):
    return mosque(size, (255, 255, 255, 255), with_door=False, scale=0.56)


def notification_icon(size=96):
    return mosque(size, (255, 255, 255, 255), with_door=False, scale=0.9)


def main():
    icon_full(1024).save(os.path.join(ASSETS, "icon.png"))
    adaptive_foreground().save(os.path.join(ASSETS, "android-icon-foreground.png"))
    adaptive_background().save(os.path.join(ASSETS, "android-icon-background.png"))
    monochrome().save(os.path.join(ASSETS, "android-icon-monochrome.png"))
    mosque(1024, CREAM, with_door=True, scale=0.62).save(os.path.join(ASSETS, "splash-icon.png"))
    notification_icon().save(os.path.join(ASSETS, "notification-icon.png"))
    icon_full(192).resize((48, 48), Image.LANCZOS).save(os.path.join(ASSETS, "favicon.png"))
    print("done")


if __name__ == "__main__":
    main()
