"""What is on the walls of the great hall, and the ten metres of cloth the children painted.

python tools/traces/walls.py PIECES   (the folder tools/traces/mine.py wrote to)
Writes public/room/gallery.webp with its places in src/gallery.json, and public/room/cloth.webp.
Chrome writes the letters, because it knows how Persian ones join. Needs Pillow, Chrome and Windows' fonts.
"""
import html
import json
import os
import random
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
CHROME = os.environ.get('CHROME', r'C:\Program Files\Google\Chrome\Application\chrome.exe')
BLUE, RED, GREEN, BROWN, GOLD = '#1c3f8f', '#9c2318', '#1d6a45', '#3a2a20', '#8a5f14'

# Persian, who wrote it, English, Turkish. The words are old; the translations are made for this wall
POEMS = {
    'p_tongues': (['یک نکته بیش نیست غم عشق وین عجب', 'کز هر زبان که می‌شنوم نامکرر است'], 'حافظ', 'Love’s sorrow is one story, and yet how strange:<br>from every tongue I hear it, it is new.', 'Aşkın derdi tek bir söz; ne tuhaf ki<br>hangi dilden duysam, yine yepyeni.', BLUE),
    'p_root': (['هر کسی کو دور ماند از اصل خویش', 'باز جوید روزگار وصل خویش'], 'مولانا', 'Whoever has been parted from their root<br>looks for the days when they were one with it.', 'Kim aslından uzak düşse,<br>kavuştuğu günleri yine arar.', RED),
    'p_adam': (['بنی‌آدم اعضای یکدیگرند', 'که در آفرینش ز یک گوهرند'], 'سعدی', 'All people are limbs of one another,<br>made, at the beginning, of one jewel.', 'İnsanlar birbirinin parçasıdır,<br>yaratılışta hepsi tek cevherdendir.', GREEN),
    'p_cure': (['مرا دردی‌ست دور از تو', 'که نزد توست درمانش'], 'عراقی', 'Far from you I have a pain,<br>and its cure is with you.', 'Senden uzakta bir derdim var,<br>dermanı da senin yanında.', BROWN),
    'p_night': (['تو را من چشم در راهم', 'شباهنگام'], 'نیما یوشیج', 'My eyes are on the road for you<br>when the night comes.', 'Gece inerken<br>gözüm yolda, seni beklerim.', BLUE),
    'p_sleep': (['امشب از خواب خوش گریزانم', 'که خیال تو خوشتر از خواب است'], 'فروغ فرخزاد', 'Tonight I run away from sweet sleep:<br>the thought of you is sweeter.', 'Bu gece tatlı uykudan kaçıyorum,<br>hayalin uykudan daha tatlı.', RED),
    'p_helpless': (['گر چاره تویی', 'بیچاره منم جانا'], 'مولانا', 'If you are the remedy,<br>then I, my dear, am the one without.', 'Çare sensen eğer,<br>çaresiz olan benim, ey can.', GOLD),
    'p_yunus': (['بیایید آشنا شویم، دوست بداریم', 'دنیا برای کسی نمی‌ماند'], 'یونس امره', 'Come, let us know each other, let us love<br>and be loved: the world is left to nobody.', 'Gelin tanış olalım, işi kolay kılalım,<br>sevelim, sevilelim, dünya kimseye kalmaz.', GREEN),
}
PLATES = {
    't_hafez': ('What can I do against the sorrow of loving you? How long shall I cry for you through the night?', 'Aşkının derdine ne çare bulayım? Daha ne kadar geceleri senin için ağlayayım?', 'حافظ'),
    't_saadi': ('Do you know that without your face I have no rest?', 'Haberin var mı, yüzün olmadan huzurum yok?', 'سعدی'),
    't_rumi': ('When I saw you, what could not be came to be.', 'Seni görünce olmaz dediğim oldu.', 'مولانا'),
}
CODE = {
    'c_python': ('mind.py', '#8fd0ff', '''while mitra.awake:
    idea = mind.catch()
    if idea.is_strange:
        paint(idea, colours=7)
    else:
        idea.plant("garden")

print("it was never only a factory")'''),
    'c_js': ('pofi.js', '#ffd257', '''const pofi = await garden.listen();

pofi.on("bark", ({ far }) => {
  heart.rate = 60 + 90 / far;
});

export default () => home(pofi);'''),
    'c_cpp': ('dream.cpp', '#8be39a', '''#include <iostream>
#include <night>

int main() {
  for (auto& star : night::sky())
    std::cout << star.name() << '\\n';
  return 0;  // everybody came home
}'''),
    'c_love': ('love.py', '#ff9d8a', '''def love(you, me):
    """No base case. It never returns."""
    return love(me, you)'''),
}
FA = "'Arabic Typesetting','Noto Sans Arabic',serif"


def shoot(page, size, name):
    """A page as a picture that is see-through where nothing is"""
    with tempfile.TemporaryDirectory() as home:
        src, out = os.path.join(home, 'p.html'), os.path.join(home, 'p.png')
        open(src, 'w', encoding='utf8').write(f'<!doctype html><meta charset=utf8><style>*{{margin:0;box-sizing:border-box}}body{{width:{size[0]}px;height:{size[1]}px;position:relative;overflow:hidden}}</style>{page}')
        subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--default-background-color=00000000', '--virtual-time-budget=1500',
                        f'--user-data-dir={home}/u', f'--window-size={size[0]},{size[1] + 200}', f'--screenshot={out}', 'file:///' + src.replace('\\', '/')], check=True, capture_output=True, timeout=90)
        return Image.open(out).convert('RGBA').crop((0, 0, *size))


def words():
    """All the writing on one page; returns each block by its name"""
    cells, out, y, x, row = [], [], 0, 0, 0
    W, H = 1010, 600

    def cell(name, w, h, body):
        nonlocal x, y, row
        if x + w > 4040 or (row and h != row):
            x, y = 0, y + row
        row = h
        cells.append((name, x, y, w, h))
        out.append(f'<div style="position:absolute;left:{x}px;top:{y}px;width:{w}px;height:{h}px;display:grid;place-content:center;text-align:center">{body}</div>')
        x += w
    for name, (fa, who, en, tr, ink) in POEMS.items():
        big = 118 if max(map(len, fa)) < 27 else 98
        cell(name, W, H, f'<div dir=rtl style="font:700 {big}px/1.02 {FA};color:{ink}">{"<br>".join(fa)}</div><div dir=rtl style="font:700 46px/1.5 {FA};color:{GOLD}">{who}</div>'
             f'<div style="font:italic 700 37px/1.28 Georgia;color:{BROWN};margin-top:10px">{en}</div><div style="font:700 35px/1.28 Georgia;color:{ink};margin-top:16px">{tr}</div>')
    for name, (file, ink, code) in CODE.items():
        cell(name, W, H, f'<pre style="text-align:left;font:700 39px/1.36 Consolas;color:{ink}"><span style="color:#b9b4a6;font-size:30px">{'#' if file.endswith('py') else '//'} {file}</span>\n{html.escape(code)}</pre>')
    for name, (en, tr, who) in PLATES.items():
        cell(name, 1340, 170, f'<div style="width:1300px;height:158px;display:grid;place-content:center;background:#c49a4c;border:5px solid #7a5518;border-radius:8px;color:#241808"><p style="font:italic 700 {28 if len(en) > 60 else 37}px/1.4 Georgia">{en}</p>'
             f'<p style="font:700 {26 if len(en) > 60 else 32}px/1.4 Georgia">{tr} <span style="font:700 40px/1 {FA}">{who}</span></p></div>')
    sheet = shoot(''.join(out), (4040, y + row), 'words')
    return {n: sheet.crop((a, b, a + w, b + h)) for n, a, b, w, h in cells}


def worn(pic, seed):
    """Old paint: the wall shows through it here and there"""
    rng = random.Random(seed)
    small = Image.new('L', (pic.width // 5, pic.height // 5))
    small.putdata([rng.randrange(256) for _ in range(small.width * small.height)])
    n = small.filter(ImageFilter.GaussianBlur(1.1)).resize(pic.size, Image.BICUBIC).point(lambda v: 255 if v > 104 else max(120, 255 - (104 - v) * 7))
    a = pic.getchannel('A')
    pic.putalpha(Image.composite(a, Image.new('L', pic.size), n))
    return pic


def washed(pic, seed, colour, inset=16, strength=236):
    """Somebody whitewashed the wall here first, with a wide brush; for code it is a blackboard"""
    rng = random.Random(seed)
    w, h = pic.size
    edge = Image.new('L', (w, h))
    pen = ImageDraw.Draw(edge)
    for y in range(inset, h - inset, 10):
        pen.rectangle((inset + rng.randrange(26), y, w - inset - rng.randrange(26), y + 10), fill=strength - rng.randrange(16))
    base = Image.new('RGBA', (w, h), colour)
    base.putalpha(edge.filter(ImageFilter.GaussianBlur(2.2)))
    base.alpha_composite(pic)
    return base


def gallery(folder):
    pieces = {n: washed(worn(p, i), i, '#efe6d2') if n[0] == 'p' else washed(p, i, '#1f2826', 20, 250) if n[0] == 'c' else p for i, (n, p) in enumerate(words().items())}
    wide = {'rumi': 1500, 'hafez': 1000, 'saadi': 1000, 'bloom': 900, 'me': 560}
    for file in sorted(os.listdir(folder)):
        name = file[:-4]
        p = Image.open(os.path.join(folder, file)).convert('RGBA')
        k = wide[name] / p.width if name in wide else 430 / max(p.size)
        pieces[name] = p.resize((round(p.width * k), round(p.height * k)), Image.LANCZOS)
        if name == 'bloom':
            pieces[name] = washed(pieces[name], 5, '#efe6d2', 8)
    W, PAD = 4096, 6
    x = y = tall = 0
    places = {}
    for name, p in sorted(pieces.items(), key=lambda q: -q[1].height):
        if x + p.width + 2 * PAD > W:
            x, y, tall = 0, y + tall, 0
        places[name] = (x + PAD, y + PAD)
        x, tall = x + p.width + 2 * PAD, max(tall, p.height + 2 * PAD)
    H = y + tall
    sheet = Image.new('RGBA', (W, H))
    for name, at in places.items():
        p = pieces[name]
        # Its own colour goes on where it is see-through, so no white rim is left
        solid = p.convert('RGBa').resize((max(1, p.width // 16), max(1, p.height // 16)), Image.BOX).convert('RGBA').resize(p.size).convert('RGB')
        under = Image.merge('RGBA', (*solid.split(), Image.new('L', p.size)))
        body = Image.composite(p.convert('RGB'), solid, p.getchannel('A').point(lambda v: 255 if v > 30 else 0))
        body.putalpha(p.getchannel('A'))
        sheet.paste(under, at)
        sheet.paste(body, at)
    file = os.path.join(ROOT, 'public', 'room', 'gallery.webp')
    sheet.save(file, quality=82, method=5, exact=True)
    # left, top, right, bottom from 0 to 1, and how wide it is for its height
    json.dump({n: [round(a / W, 5), round(b / H, 5), round((a + pieces[n].width) / W, 5), round((b + pieces[n].height) / H, 5), round(pieces[n].width / pieces[n].height, 4)] for n, (a, b) in places.items()},
              open(os.path.join(ROOT, 'src', 'gallery.json'), 'w'), indent=1)
    print('gallery', W, H, os.path.getsize(file) // 1024, 'KB')


# ---------------------------------------------------------------- the cloth: 10 m by 1.8 m, 400 units to a metre
def cloth():
    R = random.Random(11)
    out = []
    INK = ['#d8261c', '#f07a1c', '#f2c21a', '#2f9d45', '#2468c8', '#4a36b8', '#a63fc4']
    P = lambda d, c, w=9, fill='none': out.append(f'<path d="{d}" stroke="{c}" stroke-width="{w}" fill="{fill}" stroke-linecap="round" stroke-linejoin="round"/>')
    C = lambda x, y, r, c, w=9, fill='none': out.append(f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r * R.uniform(.88, 1.1):.0f}" stroke="{c}" stroke-width="{w}" fill="{fill}"/>')

    def scrub(x, y, w, h, c, gap=11):  # filled in the way a child does: up and down, and over the edge
        d, a = f'M{x} {y + h}', x
        while a < x + w:
            a += gap
            d += f'L{a + R.uniform(-5, 5):.0f} {y + R.uniform(-9, 9):.0f}L{a + gap * .5:.0f} {y + h + R.uniform(-9, 9):.0f}'
        P(d, c, 10)

    def word(x, y, text, c, size=70, turn=0, font="'Segoe Print'"):
        out.append(f'<text x="{x}" y="{y}" fill="{c}" font-family="{font}" font-weight="700" font-size="{size}" transform="rotate({turn} {x} {y})">{text}</text>')

    def sun(x, y, r):
        scrub(x - r * .7, y - r * .6, r * 1.4, r * 1.2, '#f2c21a')
        C(x, y, r, '#f07a1c')
        for k in range(12):
            a, b = __import__('math').cos(k * .5236), __import__('math').sin(k * .5236)
            P(f'M{x + a * r * 1.2:.0f} {y + b * r * 1.2:.0f}L{x + a * r * R.uniform(1.5, 1.9):.0f} {y + b * r * R.uniform(1.5, 1.9):.0f}', '#f07a1c')
        for s in (-1, 1):
            C(x + s * r * .35, y - r * .15, 5, '#222', 7)
        P(f'M{x - r * .4} {y + r * .25}Q{x} {y + r * .75} {x + r * .4} {y + r * .25}', '#d8261c', 7)

    def flower(x, y, c, h=130):
        P(f'M{x} {y}q12 {h * .5} 0 {h}', '#2f9d45', 10)
        P(f'M{x + 4} {y + h * .6}q45 -45 55 -10q-20 30 -55 10', '#2f9d45', 7, '#7cc56a')
        for k in range(6):
            C(x + 27 * __import__('math').cos(k * 1.047), y + 27 * __import__('math').sin(k * 1.047), 17, c, 7, c + '88')
        C(x, y, 13, '#f07a1c', 6, '#f2c21a')

    def child(x, y, c, k=1.0, hair='#3a2416', skirt=False):
        C(x, y, 34 * k, '#333', 7, '#f6d3b4')
        P(f'M{x - 34 * k} {y - 8}Q{x - 20 * k} {y - 60 * k} {x} {y - 44 * k}Q{x + 26 * k} {y - 58 * k} {x + 34 * k} {y - 6}', hair, 13)
        for s in (-1, 1):
            C(x + s * 12 * k, y - 4, 3, '#222', 6)
            P(f'M{x} {y + 58 * k}L{x + s * 66 * k} {y + (30 if s > 0 else 78) * k}', '#333', 8)
            P(f'M{x + s * 13 * k} {y + 130 * k}L{x + s * 19 * k} {y + 196 * k}l{s * 18} 0', '#333', 8)
        P(f'M{x - 13 * k} {y + 12 * k}q13 13 26 0', '#d8261c', 5)
        w = 46 if skirt else 28
        P(f'M{x - 18 * k} {y + 38 * k}L{x + 18 * k} {y + 38 * k}L{x + w * k} {y + 136 * k}L{x - w * k} {y + 136 * k}Z', c, 8, c + 'aa')

    def house(x, y, w, h, wall, roof):
        scrub(x, y, w, h, wall, 13)
        P(f'M{x} {y}h{w}v{h}h-{w}Z', '#6b3a1c', 9)
        P(f'M{x - 26} {y}L{x + w / 2} {y - h * .62}L{x + w + 26} {y}Z', roof, 11, roof + '99')
        P(f'M{x + w * .4} {y + h}v-{h * .5}h{w * .24}v{h * .5}', '#6b3a1c', 9, '#b5713a')
        for k in (.1, .7):
            P(f'M{x + w * k} {y + h * .2}h{w * .2}v{h * .24}h-{w * .2}ZM{x + w * (k + .1)} {y + h * .2}v{h * .24}M{x + w * k} {y + h * .32}h{w * .2}', '#2468c8', 7, '#bfe0ff')
        P(f'M{x + w * .8} {y - h * .3}c0 -40 40 -40 30 -80s50 -40 30 -90s-60 -10 -40 40', '#8a8a92', 8)

    def tree(x, y):
        scrub(x - 16, y, 34, 190, '#7a4a22', 9)
        for a, b, r in ((-50, -20, 62), (50, -26, 60), (0, -80, 70)):
            C(x + a, y + b, r, '#2f9d45', 10, '#6fbf5fcc')
        for a, b in ((-60, -30), (-16, -96), (36, -60), (60, -10), (-10, -24)):
            C(x + a, y + b, 11, '#a81a12', 6, '#d8261c')

    def dog(x, y, k=1.0):  # Pofi, as anybody would draw them
        P(f'M{x} {y}q-10 -70 70 -70h120q50 0 46 66l-8 70h-32l-6 -52h-104l-8 52h-34Z', '#111', 9, '#1c1a1c')
        P(f'M{x + 232} {y - 34}q56 -62 34 -112', '#111', 22)
        C(x - 14, y - 74, 56, '#111', 8, '#1c1a1c')
        P(f'M{x - 14} {y - 124}l0 60', '#fff', 12)
        C(x - 18, y - 48, 22, '#fff', 5, '#fff')
        C(x - 20, y - 56, 8, '#111', 5, '#111')
        P(f'M{x - 62} {y - 104}q-52 20 -34 92M{x + 34} {y - 104}q48 24 28 90', '#111', 24)
        for s in (-1, 1):
            C(x - 14 + s * 22, y - 84, 5, '#fff', 5, '#7a3a12')
        P(f'M{x - 26} {y - 32}q6 26 18 4', '#d8261c', 8, '#f08090')
        P(f'M{x + 26} {y + 6}q20 44 40 4', '#fff', 14)

    def car(x, y, c):
        P(f'M{x} {y}q-6 -52 50 -56l44 -58q8 -12 24 -12h128q18 0 28 14l44 56q74 2 70 58Z', '#222', 10, c)
        P(f'M{x + 74} {y - 62}l34 -44h52v44ZM{x + 178} {y - 62}v-44h56l32 44Z', '#222', 7, '#cfe8ff')
        for a in (78, 296):
            C(x + a, y + 4, 38, '#222', 12, '#555')
            C(x + a, y + 4, 12, '#ddd', 6, '#ddd')
        C(x + 374, y - 32, 10, '#f07a1c', 6, '#f2c21a')

    def rainbow(x, y, r):
        for k, c in enumerate(INK):
            q = r - k * 17
            P(f'M{x - q} {y}A{q} {q * .92:.0f} 0 0 1 {x + q} {y}', c, 15)

    def fish(x, y, c, k=1):
        P(f'M{x} {y}q{60 * k} {-62 * k} {130 * k} 0l{46 * k} {-38 * k}v{78 * k}l{-46 * k} {-38 * k}q{-70 * k} {60 * k} {-130 * k} 0', c, 9, c + '88')
        C(x + 30 * k, y - 8, 6, '#222', 6, '#fff')
        for a in (60, 85):
            P(f'M{x + a * k} {y - 22 * k}q{14 * k} {22 * k} 0 {44 * k}', c, 6)

    def butterfly(x, y, a, b):
        for s in (-1, 1):
            P(f'M{x} {y}C{x + s * 40} {y - 90} {x + s * 110} {y - 70} {x + s * 78} {y - 8}C{x + s * 100} {y + 60} {x + s * 40} {y + 70} {x} {y + 16}', a, 9, b + '99')
            C(x + s * 56, y - 34, 11, b, 7, a)
            P(f'M{x} {y - 26}q{s * 12} -40 {s * 30} -48', '#222', 6)
        P(f'M{x} {y - 26}v62', '#222', 15)

    def heart(x, y, k, c):
        P(f'M{x} {y + 46 * k}C{x - 88 * k} {y - 14 * k} {x - 40 * k} {y - 66 * k} {x} {y - 20 * k}C{x + 40 * k} {y - 66 * k} {x + 88 * k} {y - 14 * k} {x} {y + 46 * k}Z', c, 9, c + 'aa')

    def hand(x, y, c, turn):
        out.append(f'<g transform="translate({x} {y}) rotate({turn})" fill="{c}cc" stroke="{c}" stroke-width="5"><ellipse cx="0" cy="0" rx="34" ry="38"/>'
                   + ''.join(f'<ellipse cx="{a}" cy="{b}" rx="10" ry="{l}" transform="rotate({t} {a} {b})"/>' for a, b, l, t in ((-26, -54, 27, -14), (-8, -64, 31, -4), (11, -62, 30, 6), (28, -48, 24, 16), (46, -8, 24, 62))) + '</g>')

    def cloud(x, y):
        P(f'M{x} {y}q-40 -4 -30 -40t60 -34q30 -44 76 -10q56 -14 54 32q40 12 16 52Z', '#2468c8', 9, '#d6eaff')

    grass = ''.join(f'M{x} 712l{R.uniform(-9, 9):.0f} {-R.uniform(22, 52):.0f}' for x in range(20, 4080, 15) if not 1690 < x < 2690)
    P(grass, '#2f9d45', 8)
    sun(150, 130, 72); house(290, 330, 270, 250, '#f0a860', '#d8261c'); tree(110, 470); flower(630, 520, '#a63fc4'); flower(700, 560, '#d8261c', 110)
    cloud(620, 170); word(300, 690, 'evim', '#4a36b8', 60, -3)
    child(820, 430, '#d8261c', 1, skirt=True); child(960, 410, '#2468c8', 1.1, '#111'); child(1080, 486, '#f2c21a', .78); word(800, 330, 'anne  baba  ben', '#222', 44, -2)
    rainbow(1010, 270, 200)
    dog(1290, 610); word(1230, 410, 'Pofi!', '#d8261c', 78, -6); heart(1520, 380, .9, '#d8261c'); butterfly(1420, 170, '#a63fc4', '#f07a1c'); flower(1620, 510, '#2468c8', 150); hand(1610, 200, '#2f9d45', 14)
    hand(2770, 190, '#d8261c', -12); hand(2890, 240, '#2468c8', 16); hand(2790, 340, '#f2c21a', 30)
    car(2760, 640, '#f07a1c'); word(2770, 460, 'dön dön', '#2f9d45', 54, 4)
    P('M3040 90l70 60l-60 80l-70 -60Zm0 0l10 140m-70 -60l130 -20M3050 230q40 70 -10 120t30 130', '#4a36b8', 8, '#b9a6ff66'); sun(3260, 120, 58)
    word(3130, 330, 'خورشید', '#f07a1c', 92, 0, "'Segoe UI'")
    P('M3180 560h230l-50 90h-140ZM3290 560v-190l110 160h-110M3280 390l-90 140h90', '#7a4a22', 10, '#f0d0a0'); P('M3120 676q30 -32 60 0t60 0t60 0t60 0t60 0t60 0', '#2468c8', 11)
    fish(3480, 640, '#d8261c'); fish(3560, 480, '#4a36b8', .75); house(3700, 380, 230, 220, '#b9d8f8', '#4a36b8'); tree(4010, 500); cloud(3540, 180); flower(3640, 560, '#f07a1c', 120)
    butterfly(3860, 130, '#2468c8', '#f2c21a'); heart(3990, 250, .7, '#a63fc4'); word(3520, 330, 'سلام', '#2f9d45', 90, -8, "'Segoe UI'")
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="4096" height="738" viewBox="0 0 4096 738">
      <defs><filter id="wax" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="17" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="9" result="g"/><feColorMatrix in="g" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.6 3.05" result="m"/><feComposite in="d" in2="m" operator="in"/></filter></defs>
      <g filter="url(#wax)">{''.join(out)}</g></svg>'''
    drawn = shoot(svg, (4096, 738), 'cloth')
    base = Image.new('RGB', (4096, 738), '#e9e0cc')
    weave = Image.new('L', (512, 93))
    weave.putdata([200 + R.randrange(56) for _ in range(512 * 93)])
    base = Image.composite(base, Image.new('RGB', base.size, '#cfc4ab'), weave.resize(base.size, Image.BICUBIC))
    base.paste(drawn, (0, 0), drawn)
    file = os.path.join(ROOT, 'public', 'room', 'cloth.webp')
    base.save(file, quality=80, method=5)
    print('cloth', os.path.getsize(file) // 1024, 'KB')


if __name__ == '__main__':
    cloth()
    gallery(sys.argv[1])
