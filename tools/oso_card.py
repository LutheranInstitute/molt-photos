"""Final card, Biblia del Oso woodcut style (Yael, 2026-12-01): oso-marco.png frame, L:// emblem 640 px centred at (540,773),
red rubric tag, LUTHERAN INSTITUTE in EB Garamond, æ://motion_pictures in italic. Usage: oso_card.py '#tag' out.png"""
import sys
from PIL import Image, ImageDraw, ImageFont
IL = "/workspace/work/il-cutout/"; FO = "/workspace/work/oso/fonts/"
tag, out = sys.argv[1], sys.argv[2]
fr = Image.open(IL + "oso-marco.png").convert("RGB")
fr = fr.resize((1080, round(fr.height * 1080 / fr.width)), Image.LANCZOS)
top = 0  # top-anchored crop matches the template pixel-for-pixel
im = fr.crop((0, top, 1080, top + 1920))
em = Image.open(IL + "L-emblema-negro.png").convert("RGBA")
em = em.resize((640, round(em.height * 640 / em.width)), Image.LANCZOS)
im.paste(em, (540 - em.width // 2, 773 - em.height // 2), em)
d = ImageDraw.Draw(im)
fonts = {}
for f in ("f1.ttf", "f2.ttf", "f3.ttf"):
    ft = ImageFont.truetype(FO + f, 40); fonts[ft.getname()[1]] = FO + f
RED, INK = (150, 30, 24), (28, 24, 20)
def fit(path, size, text, maxw):
    while ImageFont.truetype(path, size).getlength(text) > maxw: size -= 2
    return ImageFont.truetype(path, size)
d.text((540, 1702), tag, font=fit(fonts["Bold"], 62, tag, 960), fill=RED, anchor="mm")
d.text((540, 1782), "LUTHERAN INSTITUTE", font=ImageFont.truetype(fonts["Regular"], 58), fill=INK, anchor="mm")
d.text((540, 1850), "æ://motion_pictures", font=ImageFont.truetype(fonts["Italic"], 46), fill=INK, anchor="mm")
im.save(out); print(fonts, im.size)
