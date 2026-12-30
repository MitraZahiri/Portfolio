"""Cuts Mitra's own paintings out of the photographs of them.

python tools/traces/mine.py PHOTOS OUT   (PHOTOS: the folder with the photographs, which is not in the repository)
Writes one PNG for each painting to OUT. The painted stones and some of the sheets also take the places of the
painted ones in public/room/traces.webp, so no model has to be made again. Needs NumPy and Pillow.
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
PHOTOS, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
FACES = '12'
# photograph, how far it is turned to stand upright, and the outline of the stone
STONES = {
    'horse': ('14', 0, [(150, 270), (185, 230), (240, 210), (300, 213), (390, 235), (440, 243), (488, 272), (513, 320), (525, 400), (530, 520), (529, 640), (524, 740), (498, 794), (446, 846), (386, 900), (320, 937), (250, 938), (198, 902), (168, 850), (158, 780), (153, 640), (143, 480), (134, 370), (137, 305)]),
    'ship': ('8', 0, [(185, 430), (230, 415), (320, 414), (333, 440), (343, 480), (383, 560), (416, 640), (450, 740), (476, 850), (502, 930), (521, 1010), (519, 1052), (490, 1076), (430, 1075), (380, 1065), (285, 1086), (240, 1062), (190, 1007), (138, 958), (112, 890), (78, 800), (65, 740), (71, 640), (83, 560), (103, 507), (142, 465)]),
    'foals': ('4', 90, [(205, 65), (260, 55), (293, 78), (317, 130), (342, 210), (374, 293), (406, 420), (429, 500), (431, 590), (411, 678), (376, 755), (325, 853), (280, 940), (248, 981), (190, 986), (122, 961), (58, 903), (38, 850), (23, 680), (13, 460), (17, 412), (48, 342), (78, 262), (113, 192), (163, 113)]),
    'alley': ('6', 0, [(355, 516), (472, 400), (532, 356), (598, 372), (666, 391), (692, 420), (700, 470), (687, 760), (669, 1000), (652, 1118), (617, 1181), (568, 1211), (480, 1228), (330, 1236), (192, 1238), (113, 1201), (82, 1148), (76, 1040), (80, 740), (98, 662), (152, 614), (257, 562)]),
    'balcony': ('10', 0, [(162, 193), (230, 169), (330, 144), (490, 129), (543, 149), (575, 192), (597, 270), (637, 400), (669, 520), (697, 640), (710, 720), (704, 790), (686, 878), (647, 951), (600, 976), (540, 976), (420, 956), (240, 921), (102, 886), (43, 856), (21, 808), (24, 740), (58, 652), (88, 570), (96, 440), (115, 310), (128, 242)]),
    'face1': (FACES, 0, [(198, 480), (224, 437), (263, 386), (314, 340), (370, 324), (425, 340), (468, 372), (489, 406), (483, 441), (457, 485), (418, 527), (360, 551), (300, 560), (242, 541), (208, 512)]),
    'face2': (FACES, 0, [(473, 500), (491, 472), (515, 448), (560, 441), (598, 446), (622, 472), (655, 470), (680, 484), (693, 530), (686, 600), (671, 652), (628, 684), (580, 693), (532, 671), (493, 622), (472, 560)]),
    'face3': (FACES, 0, [(28, 540), (43, 508), (82, 490), (130, 490), (188, 511), (232, 548), (262, 602), (273, 660), (264, 718), (233, 748), (180, 758), (127, 741), (93, 698), (63, 638), (33, 590)]),
    'face4': (FACES, 0, [(269, 710), (279, 662), (308, 613), (351, 586), (400, 579), (453, 596), (491, 638), (501, 690), (491, 748), (462, 801), (409, 834), (351, 834), (303, 802), (276, 758)]),
    'face5': (FACES, 0, [(469, 870), (484, 822), (523, 773), (571, 746), (620, 740), (678, 756), (716, 797), (727, 850), (711, 903), (662, 951), (598, 1001), (546, 1011), (513, 991), (484, 938)]),
    'face6': (FACES, 0, [(99, 880), (113, 828), (152, 789), (210, 782), (278, 804), (322, 848), (345, 905), (388, 968), (413, 1030), (406, 1077), (368, 1111), (309, 1136), (240, 1153), (192, 1136), (153, 1078), (123, 998), (104, 930)]),
}
# what is written over the photographs: where it is, and what tells it from the painting
NOTES = {'6': ((118, 560, 240, 670), lambda p: p.min(2) > 0.58), '10': ((590, 892, 660, 920), lambda p: p[..., 1] > p[..., 0] + 0.02)}


def photo(name):
    return np.asarray(Image.open(os.path.join(PHOTOS, f'{name}.jpeg')).convert('RGB'), np.float32) / 255


def grown(mask, by):
    return np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(2 * by + 1))) > 127


def heal(img, box, test):
    """The writing is taken out, and the stone around it grows over the place"""
    x0, y0, x1, y1 = box
    part = img[y0:y1, x0:x1].copy()
    hole = grown(test(part), 4)
    known = ~hole
    rng = np.random.default_rng(3)
    while not known.all():
        total, count = np.zeros_like(part), np.zeros(known.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            k = np.roll(known, (dy, dx), (0, 1))
            total += np.roll(part, (dy, dx), (0, 1)) * k[..., None]
            count += k
        new = ~known & (count > 0)
        part[new] = total[new] / count[new, None] + rng.normal(0, 0.012, (new.sum(), 1))
        known |= new
    img[y0:y1, x0:x1] = part


def smooth(points, n=12):
    p = np.array(points, float)
    out = []
    for i in range(len(p)):
        a, b, c, d = (p[(i + k) % len(p)] for k in (-1, 0, 1, 2))
        for t in np.arange(n) / n:
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return out


def stone(name):
    file, turn, outline = STONES[name]
    img = photo(file)
    if file in NOTES:
        heal(img, *NOTES[file])
    h, w = img.shape[:2]
    mask = Image.new('L', (w * 3, h * 3))
    ImageDraw.Draw(mask).polygon([(x * 3, y * 3) for x, y in smooth(outline)], fill=255)
    a = mask.resize((w, h), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1))
    pic = Image.fromarray((img * 255).clip(0, 255).astype(np.uint8)).convert('RGBA')
    pic.putalpha(a)
    pic = pic.crop(a.getbbox())
    if turn:
        pic = pic.rotate(turn, expand=True)
    return pic


def lay(name, corners, size, soft=0):
    """A sheet that was photographed at an angle, seen straight from above. corners: upper left, upper right, lower right, lower left.
    Where the photograph ends, the paper goes on."""
    img = photo(name)
    h, w = img.shape[:2]
    W, H = size
    a, b = [], []
    for (x, y), (u, v) in zip(((0, 0), (W, 0), (W, H), (0, H)), corners):
        a += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        b += [u, v]
    k = np.linalg.solve(np.array(a, float), np.array(b, float))
    yy, xx = np.mgrid[0:H, 0:W] + 0.5
    d = k[6] * xx + k[7] * yy + 1
    u, v = (k[0] * xx + k[1] * yy + k[2]) / d, (k[3] * xx + k[4] * yy + k[5]) / d
    x, y = np.clip(u, 0, w - 1.001), np.clip(v, 0, h - 1.001)
    i, j = x.astype(int), y.astype(int)
    f, g = (x - i)[..., None], (y - j)[..., None]
    out = (img[j, i] * (1 - f) + img[j, i + 1] * f) * (1 - g) + (img[j + 1, i] * (1 - f) + img[j + 1, i + 1] * f) * g
    if soft:
        rim = np.minimum(np.minimum(u, w - u), np.minimum(v, h - v))
        t = np.clip(rim / soft, 0, 1)[..., None]
        out = out * t + np.median(out.reshape(-1, 3), 0) * (1 - t)
    return Image.fromarray((out * 255).clip(0, 255).astype(np.uint8))


def rumi():
    img = photo('36')
    # The border is the same on both sides, so the one side mends the other
    x0, x1, y0, y1 = 196, 330, 440, 632
    img[y0:y1, x0:x1] = img[y0:y1, 1209 - x1:1209 - x0][:, ::-1]
    return Image.fromarray((img[146:1764, 228:982] * 255).astype(np.uint8)).rotate(90, expand=True)


def bloom():
    """Only the flower, without the paper"""
    img = np.asarray(Image.open(os.path.join(PHOTOS, '31.jpeg')).convert('RGB').rotate(90, expand=True), np.float32) / 255
    k = img.shape[1] / 1300
    line = [(486, 440), (560, 400), (596, 352), (640, 385), (690, 352), (704, 310), (716, 288), (742, 316), (788, 348), (822, 372), (846, 320), (880, 312), (918, 345), (980, 318), (1040, 232), (1052, 232), (1086, 290), (1062, 375), (1066, 480), (1097, 650), (1050, 690), (760, 612), (690, 615), (540, 575), (478, 515)]
    mask = Image.new('L', (img.shape[1], img.shape[0]))
    ImageDraw.Draw(mask).polygon([(x * k, y * k) for x, y in line], fill=255)
    paper = np.asarray(Image.fromarray((img * 255).astype(np.uint8)).resize((60, 34)).filter(ImageFilter.MaxFilter(9)).resize(img.shape[1::-1], Image.BICUBIC), np.float32) / 255
    a = np.clip((np.abs(paper - img).max(2) - 0.13) / 0.12, 0, 1) * (np.asarray(mask, np.float32) / 255)
    pic = Image.fromarray((np.dstack([np.clip((img - paper * (1 - a[..., None])) / np.maximum(a, 0.05)[..., None], 0, 1), a]) * 255).astype(np.uint8), 'RGBA')
    return pic.crop(mask.getbbox())


pieces = {name: stone(name) for name in STONES}
pieces['hafez'] = lay('18', ((73, 347), (1110, 722), (828, 1484), (-187, 1123)), (1240, 912)).crop((24, 24, 1216, 888))
u, v = np.array((0.588, 0.809)), np.array((-0.809, 0.588))
pieces['saadi'] = lay('17', [tuple(u * a + v * b) for a, b in ((250, -150), (1290, -150), (1290, 590), (250, 590))], (1240, 882), 70)
pieces['rumi'] = rumi()
pieces['bloom'] = bloom()
pieces['me'] = Image.open(os.path.join(PHOTOS, 'WhatsApp Image 2026-12-30 at 22.05.56.jpeg')).convert('RGB').crop((0, 330, 750, 1230))
for name, p in pieces.items():
    p.save(os.path.join(OUT, f'{name}.png'))

# ---------------------------------------------------------------- into the picture the first rooms use
file = os.path.join(ROOT, 'public', 'room', 'traces.webp')
sheet = Image.open(file).convert('RGBA')
places = json.load(open(os.path.join(ROOT, 'src', 'traces.json')))


def put(where, pic, fill):
    x0, y0, x1, y1 = (round(p * n) for p, n in zip(places[where], sheet.size * 2))
    w, h = x1 - x0, y1 - y0
    if fill:  # the whole of it on a sheet that keeps its torn edge
        pic = pic.convert('RGB')
        k = (w - 36) / pic.width
        small = pic.resize((w - 36, round(pic.height * k)), Image.LANCZOS)
        pic = Image.new('RGBA', (w, h), (*fill, 255))
        pic.paste(small, (18, (h - small.height) // 2))
        pic.putalpha(sheet.crop((x0, y0, x1, y1)).getchannel('A'))
    else:
        k = min((w - 8) / pic.width, (h - 8) / pic.height)
        small = pic.resize((round(pic.width * k), round(pic.height * k)), Image.LANCZOS)
        a = np.asarray(small, np.float32)
        # What is see-through has the colour of the stone, so no rim is left
        pic = Image.new('RGBA', (w, h), (*np.average(a[..., :3].reshape(-1, 3), 0, a[..., 3].ravel()).astype(int), 0))
        pic.paste(small, ((w - small.width) // 2, (h - small.height) // 2))
    sheet.paste(pic, (x0, y0))


for where, name in {'s_dog': 'horse', 's_moon': 'ship', 's_fish': 'foals', 's_bird': 'face1', 's_flower': 'alley', 's_house': 'balcony', 's_snail': 'face4', 's_eye': 'face6'}.items():
    put(where, pieces[name], False)
put('swatches', pieces['hafez'], (226, 222, 214))
put('poppies', pieces['saadi'], (58, 52, 54))
put('moon', pieces['rumi'], (228, 222, 208))
sheet.save(file, quality=84, method=6, exact=True)
print(sheet.size, os.path.getsize(file) // 1024, 'KB')
