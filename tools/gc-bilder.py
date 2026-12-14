# Game Center-bilder (1.1, 2026-12-14): en 1024×1024 PNG per prestation i spelets VHS-stil – mörk bakgrund, rosa och
# cyan, en kassett med två spolar, svepande linjer och REC-prick. Samma upplägg som Jupiters tools/gc-bilder.py.
#   python tools/gc-bilder.py      → app/store/gc/bilder/<id>.png  (id = samling.js ACHIEVEMENTS, app/store/gc/en-US.json)
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

UT = os.path.join(os.path.dirname(__file__), '..', 'app', 'store', 'gc', 'bilder')
os.makedirs(UT, exist_ok=True)
F = 'C:/Windows/Fonts/ariblk.ttf'          # --tv i spelet (Arial Black)
F2 = 'C:/Windows/Fonts/courbd.ttf'         # --osd (Courier New)
BG = (11, 10, 18)
PINK, CYAN, PURPLE, AMBER, RED, GREEN = (255, 79, 176), (63, 240, 255), (138, 92, 255), (255, 179, 71), (255, 42, 42), (143, 240, 164)

# id: (stor text på etiketten, liten text under, färg)
BILDER = {
    'faces_1_4': ('1–4', 'FACES ON FILE', CYAN),
    'dead_on_sync': ('00F', 'TIMECODE', CYAN),
    'six_then_five': ('6›5', 'HEADCOUNT', PINK),
    'no_rough_cuts': ('5–8', 'NO SKIPS', PINK),
    'found_again': ('+1', 'REMEMBERED', GREEN),
    'premiere': ('24H', 'ON THE AIR', RED),
    'kept_six': ('6/6', 'ON TAPE', GREEN),
    'half_season': ('1–8', 'RESTORED', PURPLE),
    'label_maker': ('8/8', 'TAPE LABELS', AMBER),
    'paper_trail': ('DOC', 'CANISTERS', AMBER),
    'whole_board': ('12', '/RINGSIDE/', PURPLE),
    'file_seven': ('7/6', '▒▒▒▒▒▒', RED),
}


def mork(c, k):
    return tuple(int(x * k) for x in c)


def bild(stor, liten, farg):
    S = 1024
    im = Image.new('RGB', (S, S), BG)
    glod = Image.new('RGB', (S, S), (0, 0, 0))
    g = ImageDraw.Draw(glod)
    d = ImageDraw.Draw(im)
    # lila sken uppifrån (som spelets bakgrund)
    for r in range(520, 0, -8):
        k = (1 - r / 520) * 0.35
        d.ellipse((S / 2 - r * 1.4, -r * 0.7, S / 2 + r * 1.4, r * 0.9), fill=tuple(int(BG[i] + (30 - BG[i] if i == 0 else (21 - BG[i] if i == 1 else 48 - BG[i])) * k) for i in range(3)))
    # kassetten
    d.rounded_rectangle((88, 210, S - 88, 830), radius=40, fill=(29, 25, 41), outline=(44, 38, 57), width=8)
    # etiketten överst på kassetten (rosa→lila kant)
    d.rounded_rectangle((140, 250, S - 140, 560), radius=18, fill=(239, 230, 207))
    d.rectangle((140, 250, S - 140, 300), fill=PINK)
    d.rectangle((S // 2, 250, S - 140, 300), fill=PURPLE)
    f0 = ImageFont.truetype(F2, 34)
    d.text((170, 257), 'MERIDIAN', font=f0, fill=(255, 255, 255))
    w0 = d.textlength('BRIGHTWAVE', font=f0)
    d.text((S - 170 - w0, 257), 'BRIGHTWAVE', font=f0, fill=(255, 255, 255))
    # stor text på etiketten (bläck)
    fs = 200 if len(stor) <= 3 else 160
    f1 = ImageFont.truetype(F, fs)
    w = d.textlength(stor, font=f1)
    bb = d.textbbox((0, 0), stor, font=f1)
    d.text(((S - w) / 2, 430 - (bb[1] + bb[3]) / 2), stor, font=f1, fill=(34, 32, 46))
    # fönstret med två spolar (glöder i färgen)
    d.rounded_rectangle((250, 600, S - 250, 760), radius=24, fill=(8, 7, 12), outline=(60, 52, 76), width=6)
    for cx in (360, S - 360):
        g.ellipse((cx - 62, 618, cx + 62, 742), outline=farg, width=14)
        g.ellipse((cx - 18, 662, cx + 18, 698), fill=farg)
        for a in range(6):
            v = np.deg2rad(a * 60)
            g.line((cx + 22 * np.cos(v), 680 + 22 * np.sin(v), cx + 50 * np.cos(v), 680 + 50 * np.sin(v)), fill=farg, width=8)
    # liten text under kassetten (OSD)
    f2 = ImageFont.truetype(F2, 64)
    w2 = g.textlength(liten, font=f2)
    g.text(((S - w2) / 2, 870), liten, font=f2, fill=farg)
    # REC och tidkod överst
    g.ellipse((110, 104, 150, 144), fill=RED)
    f3 = ImageFont.truetype(F2, 46)
    g.text((168, 98), 'REC', font=f3, fill=(244, 241, 232))
    g.text((S - 110 - g.textlength('SP', font=f3), 98), 'SP', font=f3, fill=CYAN)
    # glöd: suddig kopia + skarp ovanpå
    im = Image.fromarray(np.maximum(np.array(im), np.array(Image.blend(Image.new('RGB', (S, S)), glod.filter(ImageFilter.GaussianBlur(16)), 0.9))))
    im = Image.fromarray(np.maximum(np.array(im), np.array(glod)))
    # VHS: rosa/cyan färgförskjutning i kanterna, svepande linjer, ett spårningsband
    a = np.array(im).astype(np.int16)
    a[:, 6:, 0] = np.maximum(a[:, 6:, 0], (a[:, :-6, 0] * 0.35).astype(np.int16))
    a[:, :-6, 2] = np.maximum(a[:, :-6, 2], (a[:, 6:, 2] * 0.35).astype(np.int16))
    a[::4] = (a[::4] * 0.55).astype(np.int16)
    band = slice(560, 584)
    a[band] = np.roll(a[band], 14, axis=1)
    a[band] = np.minimum(255, a[band] + 28)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGB')


for k, (s, l, c) in BILDER.items():
    p = os.path.join(UT, k + '.png')
    bild(s, l, c).save(p, optimize=True)
    print('->', os.path.relpath(p))
