"""Paints the plants of the garden with FLUX.2 klein (Apache 2.0), in a ComfyUI that runs on this computer.

python tools/plants/paint.py OUT_FOLDER [name ...]
What it makes is cut out and put together by atlas.py.
"""
import json
import os
import sys
import time
import urllib.parse
import urllib.request

HOST = os.environ.get('COMFY', 'http://127.0.0.1:8188')
CUT = 'photographed from the side at eye level, whole plant in frame with empty space around it, isolated on a plain pure white background, no shadow, no pot, no soil, soft overcast daylight, natural muted colours, sharp botanical photograph'
FLAT = 'pressed flat and photographed straight from above, whole sprig in frame with empty space around it, isolated on a plain pure white background, no shadow, soft even daylight, natural muted colours, sharp botanical photograph'
TOP = 'photographed straight from above, fills the whole frame evenly from edge to edge, flat even overcast light, no shadows, no horizon, no objects, natural muted colours, sharp detailed photo texture'
WHAT = {
    'tuft1': f'one dense tuft of wild meadow grass, many thin arching blades of different lengths, a few dry straw coloured ones, {CUT}',
    'tuft2': f'one low wide clump of soft lawn grass that was not mown for weeks, thin blades, {CUT}',
    'tuft3': f'one loose tuft of tall wild grass with a few feathery seed heads, {CUT}',
    'weeds': f'one low clump of white clover and small weeds with a few white clover flowers among grass blades, {CUT}',
    'daisies': f'one small clump of wild white daisies with thin stems and small leaves among grass, {CUT}',
    'fern': f'one green fern plant with arching fronds, {CUT}',
    'red': f'three wild red poppies on thin hairy stems with buds and a few leaves, {CUT}',
    'flame': f'three orange calendula flowers on stems with leaves, {CUT}',
    'yellow': f'three yellow coreopsis flowers on thin stems with narrow leaves, {CUT}',
    'lime': f'three stems of lime green bells of ireland flowers with leaves, {CUT}',
    'blue': f'three wild blue cornflowers on thin grey green stems with narrow leaves, {CUT}',
    'indigo': f'three stems of deep indigo blue delphinium flowers with leaves, {CUT}',
    'violet': f'three stems of purple lavender in bloom with narrow grey leaves, {CUT}',
    'spray1': f'one small leafy branch of an apple tree with many overlapping green leaves, {FLAT}',
    'spray2': f'one leafy beech twig with many overlapping green leaves, {FLAT}',
    'spray3': f'one dense leafy hornbeam hedge twig with many small overlapping green leaves, {FLAT}',
    'ivy1': f'one hanging ivy vine with many ivy leaves of different sizes, {FLAT}',
    'ivy2': f'one dense cluster of green ivy leaves, {FLAT}',
    'hedge': f'wall of small dense hornbeam leaves and a few thin twigs, only leaves, dark gaps between them, {TOP}',
    'lawn1': f'old garden lawn, short natural grass with some clover, moss and a few dry blades, {TOP}',
    'lawn2': f'thin worn grass over damp brown soil with small pebbles, dry blades and old leaves, {TOP}',
    'soil': f'dark crumbly garden bed soil with small stones and bits of bark, {TOP}',
    'bark': f'flat piece of old tree bark with vertical cracks and a little moss, only bark, {TOP}',
    'roof': f'old dark grey bitumen and slate roof with rust stains, streaks of dirt and some moss, only the roof surface, {TOP}',
    'redbrick': f'old orange red brick wall in running bond with pale mortar, a few darker and chipped bricks, straight horizontal rows, only bricks, front view, {TOP}',
    'stone': f'weathered pale grey sandstone block surface with fine cracks, lichen and rain stains, only stone, {TOP}',
}
WIDE = {
    'sky1': 'panorama of a calm summer afternoon sky, soft white cumulus clouds of many sizes with much blue between them, pale haze low down, only sky, no sun, no ground, no birds, natural colours, real photograph',
    'sky2': 'panorama of a clear pale blue sky with thin high clouds and some small fluffy clouds low over the horizon, only sky, no sun, no ground, no birds, natural colours, real photograph',
    'trees1': 'long straight line of mixed old deciduous trees and bushes at the far edge of a flat meadow, seen from far away, full summer leaves, plain pure white sky behind them, slight haze, real photograph',
    'trees2': 'far away hedgerow with oaks, poplars and bushes along a flat field, seen from the side, plain pure white sky behind, slight haze, real photograph',
}


def ask(path, data=None):
    body = json.dumps(data).encode() if data else None
    with urllib.request.urlopen(urllib.request.Request(HOST + path, body, {'Content-Type': 'application/json'})) as r:
        return r.read()


def paint(name, text, w, h, seed):
    n = lambda kind, **more: {'class_type': kind, 'inputs': more}
    return json.loads(ask('/prompt', {'prompt': {
        '1': n('UNETLoader', unet_name='flux-2-klein-4b-fp8.safetensors', weight_dtype='default'),
        '2': n('CLIPLoader', clip_name='qwen_3_4b_fp4_flux2.safetensors', type='flux2', device='default'),
        '3': n('VAELoader', vae_name='flux2-vae.safetensors'),
        '4': n('CLIPTextEncode', text=text, clip=['2', 0]),
        '5': n('ConditioningZeroOut', conditioning=['4', 0]),
        '6': n('CFGGuider', cfg=1.0, model=['1', 0], positive=['4', 0], negative=['5', 0]),
        '7': n('KSamplerSelect', sampler_name='euler'),
        '8': n('Flux2Scheduler', steps=4, width=w, height=h),
        '9': n('EmptyFlux2LatentImage', width=w, height=h, batch_size=1),
        '10': n('RandomNoise', noise_seed=seed),
        '11': n('SamplerCustomAdvanced', noise=['10', 0], guider=['6', 0], sampler=['7', 0], sigmas=['8', 0], latent_image=['9', 0]),
        '12': n('VAEDecode', samples=['11', 0], vae=['3', 0]),
        '13': n('SaveImage', images=['12', 0], filename_prefix=name),
    }}))['prompt_id']


if __name__ == '__main__':
    out, names = sys.argv[1], sys.argv[2:] or [*WHAT, *WIDE]
    seed = int(os.environ.get('SEED', 7))
    jobs = {n: paint(n, *((WHAT[n], 1024, 1024) if n in WHAT else (WIDE[n], 2048, 768)), seed) for n in names}
    for name, job in jobs.items():
        while not (done := json.loads(ask(f'/history/{job}'))):
            time.sleep(1)
        for image in done[job]['outputs'].get('13', {}).get('images', []):
            with open(os.path.join(out, f'{name}.png'), 'wb') as f:
                f.write(ask('/view?' + urllib.parse.urlencode(image)))
        print(name, done[job]['status']['status_str'], flush=True)
