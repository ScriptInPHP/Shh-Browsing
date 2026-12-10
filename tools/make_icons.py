"""Draw the toolbar icons (green speech bubble = chat on, gray with red slash = chat off)."""
import os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), '..', 'extension', 'icons')

def make(on, size):
    S = 512
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    col = (30, 126, 52, 255) if on else (110, 110, 110, 255)
    d.rounded_rectangle((40, 60, 472, 360), radius=90, fill=col)
    d.polygon([(130, 340), (110, 460), (250, 350)], fill=col)
    for x in (156, 256, 356):
        d.ellipse((x - 34, 176, x + 34, 244), fill=(255, 255, 255, 255))
    if not on:
        d.line((70, 470, 450, 50), fill=(255, 255, 255, 255), width=90)
        d.line((70, 470, 450, 50), fill=(200, 30, 30, 255), width=56)
    im.resize((size, size), Image.LANCZOS).save(os.path.join(OUT, f"{'on' if on else 'off'}{size}.png"))

os.makedirs(OUT, exist_ok=True)
for on in (True, False):
    for s in (16, 32, 48, 128):
        make(on, s)
print('icons written')
