"""Puts the small preview renders of the visitors side by side"""
from PIL import Image
for w in ('woman', 'man'):
    n = ['rest', 'front', 'back', 'walk', 'walk2', 'tug']
    s = Image.new('RGB', (420 * 6, 560))
    for i, k in enumerate(n):
        s.paste(Image.open(f'.playwright-mcp/{w}-{k}.png').convert('RGB'), (i * 420, 0))
    s.save(f'.playwright-mcp/sheet-{w}.png')
