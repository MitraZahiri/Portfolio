"""Draws the worn surfaces of the factory as seamless tiles.

Every tile is three pictures:
  name.webp    colour
  name_n.webp  bumps (normal map)
  name_m.webp  red = where paint can be tinted, green = roughness, blue = metal

Run: python tools/blender/textures.py
"""
import os
import numpy as np
from PIL import Image, ImageDraw

N = 1024
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'room')
Y, X = np.mgrid[0:N, 0:N] / N


def noise(seed, beta=2.0, lo=1, hi=N, stretch=(1, 1)):
    """Noise made from waves that all fit the tile, so it never shows a seam. 0..1"""
    rng = np.random.default_rng(seed)
    fy = np.fft.fftfreq(N)[:, None] * N * stretch[1]
    fx = np.fft.fftfreq(N)[None, :] * N * stretch[0]
    f = np.hypot(fx, fy)
    f[0, 0] = 1
    amp = f ** (-beta / 2) * (f >= lo) * (f <= hi)
    amp[0, 0] = 0
    n = np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * amp).real
    n = (n - n.mean()) / n.std()
    return np.clip(n * 0.2 + 0.5, 0, 1)


def step(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def rgb(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255


def mix(a, b, m):
    a, b = np.broadcast_to(a, (N, N, 3)), np.broadcast_to(b, (N, N, 3))
    return a + (b - a) * m[..., None]


def blur(v, r):
    f = np.hypot(np.fft.fftfreq(N)[:, None], np.fft.fftfreq(N)[None, :])
    return np.fft.ifft2(np.fft.fft2(v) * np.exp(-2 * (np.pi * f * r) ** 2)).real


def sample(v, dx, dy):
    """v read a few pixels away, going round the edges"""
    iy = (np.arange(N)[:, None] + np.round(dy).astype(int)) % N
    ix = (np.arange(N)[None, :] + np.round(dx).astype(int)) % N
    return v[iy, ix]


def save(name, colour, height, strength, paint, rough, metal):
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * strength
    dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * strength
    n = np.dstack([-dx, dy, np.ones_like(dx)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    full = lambda v: np.broadcast_to(v, (N, N))
    mask = np.dstack([full(paint), full(rough), full(metal)])
    for suffix, img, q in (('', colour, 74), ('_n', n * 0.5 + 0.5, 58), ('_m', mask, 50)):
        Image.fromarray((np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)).save(
            os.path.join(OUT, f'{name}{suffix}.webp'), quality=q, method=6)


def bricks(tones=('#8c4632', '#6a2f25', '#a8694a')):
    cols, rows = 8, 20
    wob = 9
    wx = (noise(1, 2.2, 3, 60) - 0.5) * wob * 2 / N
    wy = (noise(2, 2.2, 3, 60) - 0.5) * wob * 1.6 / N
    v = (Y + wy) * rows
    row = np.floor(v).astype(int) % rows
    u = (X + wx) * cols + (row % 2) * 0.5
    col = np.floor(u).astype(int) % cols
    fu, fv = u % 1, v % 1
    edge = np.minimum(np.minimum(fu, 1 - fu) * (N / cols), np.minimum(fv, 1 - fv) * (N / rows))
    rng = np.random.default_rng(5)
    pick = lambda lo, hi: rng.uniform(lo, hi, (rows, cols))[row, col]
    crumble = noise(3, 1.5, 6)
    body = step(2.5, 7.5, edge + (crumble - 0.5) * 9)
    gone = pick(0, 1) < 0.05  # a few bricks have lost their face
    fine = noise(4, 1.0, 20)
    height = body * (0.75 + pick(-0.12, 0.12)) + fine * 0.22 + noise(6, 2, 4, 90) * 0.25
    height = np.where(gone, height - body * 0.4 + crumble * 0.35, height)
    tone = pick(0.7, 1.2)[..., None]
    red = mix(rgb(tones[0]), rgb(tones[1]), pick(0, 1))
    red = mix(red, rgb(tones[2]), step(0.72, 0.95, pick(0, 1)))
    red = red * tone * (0.72 + fine[..., None] * 0.55)
    mortar = mix(rgb('#8f877b'), rgb('#6b645b'), noise(7, 1.5, 5))
    colour = mix(mortar, red, body)
    soot = step(0.5, 0.85, noise(8, 2.6, 1, 40))
    colour = colour * (1 - 0.32 * soot[..., None])
    salt = step(0.62, 0.85, noise(9, 2.0, 2, 200)) * 0.35
    colour = mix(colour, rgb('#c9c2b6'), salt)
    return colour, height, body, edge


def make_brick():
    colour, height, _, _ = bricks()
    save('brick', colour, height, 5.5, 0, 0.86 + noise(10, 1, 9) * 0.12, 0)
    colour, _, _, _ = bricks(('#c9683a', '#a84a2c', '#d98a4c'))  # the walls outside, in warmer clay
    save('redbrick', colour, height, 5.5, 0, 0.86 + noise(10, 1, 9) * 0.12, 0)
    colour, height, _, _ = bricks()
    # The same wall with old oil paint on it, peeling
    cling = noise(11, 2.1, 2, 300) * 0.8 + noise(12, 1.2, 20) * 0.2
    paint = step(0.40, 0.425, cling)
    rim = step(0.385, 0.42, cling) - step(0.425, 0.47, cling)
    dirt = noise(13, 2.2, 1, 80)
    drips = step(0.55, 0.9, noise(14, 1.7, 1, 300, (1, 14)))
    coat = mix(rgb('#f2efe8'), rgb('#bfb6a6'), step(0.45, 0.8, dirt)) * (0.86 + noise(15, 1, 12)[..., None] * 0.2)
    coat = mix(coat, rgb('#7a6248'), drips * 0.45)
    out = mix(colour, coat, paint)
    out = mix(out, rgb('#e8e2d6'), np.clip(rim, 0, 1) * 0.6)
    h = blur(height, 2.2) * paint + height * (1 - paint) + paint * 0.32
    save('paintwall', out, h, 5, paint, 0.48 + 0.4 * (1 - paint) + dirt * 0.12, 0)


def make_concrete():
    big, mid, fine = noise(20, 2.6, 1, 30), noise(21, 1.8, 4, 200), noise(22, 0.8, 40)
    pits = step(0.70, 0.80, noise(23, 0.9, 30, 260))
    # Cracks run where a slow noise crosses its middle, broken up by another
    crack = np.zeros((N, N))
    for s in (24, 25):
        field = noise(s, 3.4, 1, 26) + (noise(s + 40, 1.6, 20, 200) - 0.5) * 0.012
        gy, gx = np.gradient(field)
        d = np.abs(field - 0.5) / (np.hypot(gx, gy) + 1e-5)
        crack = np.maximum(crack, (1 - step(0.3, 1.5, d)) * step(0.55, 0.62, noise(s + 5, 2.4, 1, 8)))
    colour = mix(rgb('#8d867b'), rgb('#6a645b'), step(0.3, 0.75, big))
    colour = mix(colour, rgb('#989186'), step(0.5, 0.95, mid) * 0.4)
    colour = colour * (0.82 + fine[..., None] * 0.34)
    oil = step(0.62, 0.86, noise(31, 3.2, 1, 60))
    colour = mix(colour, rgb('#26221e'), oil * 0.5)
    colour = colour * (1 - 0.7 * crack[..., None]) * (1 - 0.35 * pits[..., None])
    height = mid * 0.35 + fine * 0.14 - pits * 0.28 - crack * 0.7
    rough = 0.82 - oil * 0.42 + fine * 0.1 - step(0.5, 0.8, big) * 0.1
    save('concrete', colour, height, 5, 0, rough, 0)


def make_metals():
    grain = noise(40, 0.8, 40)
    rustn = noise(41, 1.7, 2, 400)
    rust = mix(rgb('#4a2413'), rgb('#96522a'), noise(42, 1.3, 6))
    rust = mix(rust, rgb('#b9793f'), step(0.6, 0.85, noise(43, 1.1, 20)) * 0.6)
    # paint over primer over rusting steel
    cling = noise(44, 1.75, 2, 420) * 0.86 + grain * 0.14
    paint = step(0.335, 0.35, cling)
    primer = step(0.30, 0.318, cling) - paint
    bare = 1 - step(0.23, 0.29, cling)
    coat = rgb('#f4f1ea') * (0.84 + noise(45, 2, 2, 90)[..., None] * 0.3)
    streak = step(0.6, 0.95, noise(46, 1.6, 1, 260, (1, 16)))
    halo = (step(0.30, 0.34, blur(cling, 5)) - step(0.36, 0.46, blur(cling, 9)))
    coat = mix(coat, rgb('#8a5228'), np.clip(streak * 0.5 + np.clip(halo, 0, 1) * 0.55, 0, 1))
    scr = step(0.78, 0.86, noise(47, 0.7, 30, 500, (18, 1)))
    coat = mix(coat, rgb('#8d8a84'), scr * 0.4)
    colour = mix(rust, coat, paint)
    colour = mix(colour, rgb('#a49b8c'), np.clip(primer, 0, 1) * 0.7)
    colour = mix(colour, rgb('#77736d'), bare * 0.6)
    h = paint * 0.5 + np.clip(primer, 0, 1) * 0.25 + rustn * 0.3 * (1 - paint) + grain * 0.12 * (1 - paint) + grain * 0.03
    save('paint', colour, h, 4, paint, 0.4 * paint + 0.85 * (1 - paint) + grain * 0.12, bare * 0.6)

    # bare dark iron
    m = step(0.47, 0.72, rustn)
    iron = mix(rgb('#4b4845'), rgb('#343130'), noise(48, 1.8, 3)) * (0.8 + grain[..., None] * 0.4)
    save('iron', mix(iron, rust * 0.9, m * 0.85), rustn * 0.35 * m + grain * 0.16 + noise(49, 1.6, 8, 200) * 0.2, 3.6, 0,
         0.5 + m * 0.38 + grain * 0.1, 0.85 * (1 - m))

    # handled steel or brass: tinted all over, scratched and smudged
    smudge = noise(50, 2.0, 2, 90)
    fine = noise(51, 0.6, 30, 500, (1, 22)) * 0.5 + noise(52, 0.6, 30, 500, (22, 1)) * 0.5
    tarnish = step(0.55, 0.8, noise(53, 1.8, 3, 300))
    col = rgb('#ffffff') * (0.72 + fine[..., None] * 0.34)
    col = mix(col, rgb('#54493a'), tarnish * 0.62)
    save('steel', col, fine * 0.12 + tarnish * 0.05, 2.2, 1, 0.24 + smudge * 0.26 + tarnish * 0.3, 1 - tarnish * 0.5)


def make_wood():
    boards = 5
    v = Y * boards
    b = np.floor(v).astype(int) % boards
    rng = np.random.default_rng(60)
    shift = (rng.uniform(0, N, boards)[b]).astype(int)
    bend = (noise(61, 2.4, 1, 14) - 0.5) * 60
    grain = sample(noise(62, 1.1, 6, 500, (1 / 1, 1)), np.zeros((N, N)), np.zeros((N, N)))
    lines = noise(63, 0.9, 10, 500, (16, 1))
    lines = lines[(np.arange(N)[:, None] + np.round(bend).astype(int)) % N, (np.arange(N)[None, :] + shift) % N]
    edge = np.minimum(v % 1, 1 - v % 1) * (N / boards)
    gap = step(2, 7, edge + (grain - 0.5) * 5)
    tone = rng.uniform(0.75, 1.15, boards)[b][..., None]
    col = mix(rgb('#8b6a48'), rgb('#4d3622'), step(0.35, 0.7, lines)) * tone
    col = mix(col, rgb('#8f877b'), step(0.45, 0.8, noise(64, 2, 2, 60)) * 0.45)
    col = col * (0.8 + grain[..., None] * 0.35) * (0.18 + 0.82 * gap[..., None])
    for x in (0.06, 0.94):
        d = np.hypot((X - x) * N, ((v % 1) - 0.5) * N / boards)
        col = mix(col, rgb('#2a1a10'), 1 - step(4, 9, d))
        gap = gap - 0.3 * (1 - step(3, 6, d))
    save('wood', col, gap * 0.9 - step(0.5, 0.8, lines) * 0.3 + grain * 0.1, 4, 0, 0.8 + lines * 0.12, 0)


def make_soft():
    # kraft paper, creased by hands: ridges where several slow noises cross their middle
    crease = np.zeros((N, N))
    for i, s in enumerate((70, 71, 72, 73)):
        f = noise(s, 2.6, 2, 40)
        crease += (1 - np.abs(f - 0.5) * 5).clip(0, 1) ** 3 * (0.5 if i > 1 else 0.8)
    fibre = noise(74, 0.7, 60)
    col = mix(rgb('#b08f66'), rgb('#8d6d49'), noise(75, 2.2, 1, 40)) * (0.88 + fibre[..., None] * 0.22)
    col = col * (0.86 + 0.2 * np.clip(crease, 0, 1)[..., None])
    save('sack', col, crease * 0.6 + fibre * 0.05, 6, 1, 0.84, 0)

    # heavy waxed canvas
    t = 128
    warp, weft = np.sin(X * t * 2 * np.pi), np.sin(Y * t * 2 * np.pi)
    over = (np.floor(X * t * 2) + np.floor(Y * t * 2)) % 2
    weave = np.where(over > 0, warp ** 2, weft ** 2)
    worn = noise(80, 1.9, 2, 260)
    col = rgb('#ffffff') * (0.66 + weave[..., None] * 0.1 + worn[..., None] * 0.36)
    col = mix(col, rgb('#6d6355'), step(0.58, 0.8, noise(81, 2.1, 2, 160)) * 0.4)
    save('canvas', col, weave * 0.12 + worn * 0.5 + noise(82, 2.2, 3, 26) * 1.6, 3.4, 1, 0.74 + worn * 0.2, 0)


def make_plaster():
    """Old plaster on a factory wall: stains, long runs of rust, a few bare places. One tile covers seven metres."""
    big, mid, fine = noise(90, 2.6, 1, 14), noise(91, 1.8, 4, 200), noise(92, 0.8, 60)
    runs = noise(93, 1.7, 1, 200, (1, 12))
    colour = mix(rgb('#e9e8e4'), rgb('#b3b2ac'), step(0.35, 0.75, big)) * (0.84 + fine[..., None] * 0.26)
    colour = mix(colour, rgb('#8f8d86'), step(0.55, 0.85, mid) * 0.5)
    colour = mix(colour, rgb('#6b665e'), step(0.6, 0.9, runs) * 0.55)
    rust = step(0.56, 0.86, noise(94, 1.8, 1, 260, (1, 8)) * 0.6 + noise(95, 2.4, 1, 30) * 0.4)
    colour = mix(colour, mix(rgb('#9a5a2c'), rgb('#6e3d20'), mid), rust * 0.8)
    gone = step(0.7, 0.73, noise(96, 2.0, 2, 300))
    colour = mix(colour, rgb('#6f675d') * (0.7 + fine[..., None] * 0.6), gone)
    height = (1 - gone) * 0.5 + fine * 0.12 + mid * 0.2
    save('plaster', colour, height, 4, (1 - gone) * (1 - rust * 0.75), 0.8 + fine * 0.12, 0)


def make_earth():
    """Trodden soil with small stones in it. Returns what the grass grows on."""
    big, mid, fine = noise(100, 2.3, 1, 30), noise(101, 1.7, 6, 300), noise(102, 0.6, 80)
    colour = mix(rgb('#7a6850'), rgb('#54452f'), step(0.3, 0.75, big)) * (0.72 + 0.5 * (mid * 0.6 + fine * 0.4))[..., None]
    height = mid * 0.5 + fine * 0.12
    rng = np.random.default_rng(5)
    for _ in range(620):
        cx, cy, r = rng.integers(0, N), rng.integers(0, N), rng.uniform(2.5, 10) * rng.uniform(0.5, 1)
        k, a, w = int(r) + 3, rng.uniform(0, 3.14), rng.uniform(0.6, 1)
        gy, gx = np.mgrid[-k:k + 1, -k:k + 1]
        u, v = gx * np.cos(a) + gy * np.sin(a), (gy * np.cos(a) - gx * np.sin(a)) / w
        dome = np.clip(1 - (u * u + v * v) / (r * r), 0, 1)
        at = np.ix_((np.arange(-k, k + 1) + cy) % N, (np.arange(-k, k + 1) + cx) % N)
        cover = np.clip(dome * 4, 0, 1)
        tone = rgb(('#9a9184', '#84796a', '#aaa396', '#6f675c')[rng.integers(4)]) * rng.uniform(0.75, 1.05)
        colour[at] = colour[at] * (1 - cover[..., None]) + tone * (0.75 + 0.3 * dome[..., None]) * cover[..., None]
        height[at] = np.maximum(height[at], 0.35 + np.sqrt(dome) * r * 0.045)
    save('earth', colour, height, 5, 0, 0.93, 0)
    return colour, height


def make_ground(earth):
    """The same soil, grown over: short grass, moss and dry blades, with bare places left."""
    colour, height = earth
    bare = step(0.6, 0.72, noise(110, 2.4, 1, 40))
    moss = step(0.35, 0.6, noise(111, 1.9, 3, 200)) * (1 - bare)
    colour = mix(colour * 0.8, rgb('#4b5a2b') * (0.7 + 0.6 * noise(112, 1, 30)[..., None]), moss * 0.8)
    img = Image.fromarray((np.clip(colour, 0, 1) * 255).astype(np.uint8))
    up = Image.fromarray((np.clip(height * 0.4, 0, 1) * 255).astype(np.uint8))
    pen, lift = ImageDraw.Draw(img), ImageDraw.Draw(up)
    rng = np.random.default_rng(6)
    tones = [rgb(h) for h in ('#4f6a2a', '#5f7c33', '#3f5722', '#74883f', '#8d8a4c', '#55702f')]
    for i in range(52000):
        x, y = rng.uniform(0, N, 2)
        if bare[int(y), int(x)] > rng.uniform(0, 1.05):
            continue
        a, l = rng.uniform(0, 6.283), rng.uniform(7, 21)
        light = 0.5 + 0.62 * i / 52000  # the last ones lie on top, in the sun
        c = tuple(int(255 * v) for v in np.clip(tones[rng.integers(6)] * light * rng.uniform(0.85, 1.12), 0, 1))
        bend = a + rng.uniform(-0.6, 0.6)
        mx, my = x + np.cos(a) * l * 0.5, y + np.sin(a) * l * 0.5
        line = [(x, y), (mx, my), (mx + np.cos(bend) * l * 0.5, my + np.sin(bend) * l * 0.5)]
        for ox in (0, -N, N) if min(p[0] for p in line) < 2 or max(p[0] for p in line) > N - 2 else (0,):
            for oy in (0, -N, N) if min(p[1] for p in line) < 2 or max(p[1] for p in line) > N - 2 else (0,):
                q = [(px + ox, py + oy) for px, py in line]
                pen.line(q, fill=c, width=2)
                lift.line(q, fill=int(60 + 190 * i / 52000), width=2)
    save('ground', np.asarray(img) / 255, blur(np.asarray(up) / 255, 0.8), 1.6, 0, 0.92, 0)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for make in (make_brick, make_concrete, make_metals, make_wood, make_soft, make_plaster):
        make()
    make_ground(make_earth())
