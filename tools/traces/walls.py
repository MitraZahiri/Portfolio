"""What is on the walls of the great hall, and the two lengths of cloth on the lines.

python tools/traces/walls.py PIECES   (the folder tools/traces/mine.py wrote to)
Writes public/room/gallery.webp with its places in src/gallery.json, and public/room/cloth.webp and memory.webp.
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
    'mine': ('Real works by the real Mitra', 'Gerçek Mitra’nın gerçek işleri', 'کارِ دستِ میترا'),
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
    wide = {'rumi': 1500, 'hafez': 1000, 'saadi': 1000, 'bloom': 900}
    for file in sorted(os.listdir(folder)):
        name = file[:-4]
        if name not in wide:  # the painted stones are in the garden, and in src/oled as code
            continue
        p = Image.open(os.path.join(folder, file)).convert('RGBA')
        k = wide[name] / p.width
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


# ---------------------------------------------------------------- the cloths: 10 m by 1.8 m, 409.6 dots to a metre
def cloth():
    """Two lengths of linen with illumination from the first room. cloth.webp has one free piece, for whoever is there now;
    memory.webp has four, where the game puts what was drawn before (the same places are in src/cloth.js)"""
    R = random.Random(11)
    W, H, M = 4096, 738, 409.6
    art = Image.open(os.path.join(ROOT, 'public', 'room', 'traces.webp')).convert('RGBA')
    places = json.load(open(os.path.join(ROOT, 'src', 'traces.json')))
    piece = lambda name: art.crop(tuple(round(v * n) for v, n in zip(places[name], art.size * 2)))
    weave = Image.new('L', (1024, 185))
    weave.putdata([190 + R.randrange(66) for _ in range(1024 * 185)])
    linen = Image.composite(Image.new('RGB', (W, H), '#efe6d3'), Image.new('RGB', (W, H), '#d3c8b0'), weave.resize((W, H), Image.BICUBIC))

    def band(to, x0, x1, y, high):
        b = piece('band')
        n = max(1, round((x1 - x0) / (high * 3.06)))
        for i in range(n):
            a, c = round(x0 + (x1 - x0) * i / n), round(x0 + (x1 - x0) * (i + 1) / n)
            p = b.resize((c - a, high), Image.LANCZOS)
            to.paste(p, (a, y), p)

    def sun(to, name, x, y, size):
        p = piece(name).resize((size, size), Image.LANCZOS)
        to.paste(p, (round(x - size / 2), round(y - size / 2)), p)

    def frame(to, box):
        ImageDraw.Draw(to).rectangle(box, outline='#b98a34', width=7)
        ImageDraw.Draw(to).rectangle([box[0] + 12, box[1] + 12, box[2] - 12, box[3] - 12], outline='#1f3f94', width=3)

    one, four = linen.copy(), linen.copy()
    a, b = round(4.2 * M), round(6.6 * M)
    for x0, x1 in ((0, a), (b, W)):
        for y in (0, H - 118):
            band(one, x0, x1, y, 118)
        for k in range(3):
            sun(one, 'shamsa1' if k == 1 else 'shamsa2', x0 + (x1 - x0) * (k + 0.5) / 3, H / 2, 450 if k == 1 else 330)
    frame(one, [a, 3, b, H - 4])
    for y in (0, H - 62):
        band(four, 0, W, y, 62)
    for k in range(4):
        x, w, h = (1.25 + 2.5 * k) * M, 1.92 * M, 1.44 * M
        frame(four, [round(x - w / 2), round((H - h) / 2), round(x + w / 2), round((H + h) / 2)])
    for k in range(5):
        sun(four, 'shamsa1', k * 2.5 * M, H / 2, 210)
    for name, p in (('cloth', one), ('memory', four)):
        file = os.path.join(ROOT, 'public', 'room', f'{name}.webp')
        p.save(file, quality=80, method=5)
        print(name, os.path.getsize(file) // 1024, 'KB')


if __name__ == '__main__':
    cloth()
    gallery(sys.argv[1])
