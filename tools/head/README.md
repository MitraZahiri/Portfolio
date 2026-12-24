# How the head is made

The giant heads are one real model, sculpted in Blender from code. Nothing here runs on the site; the
results live in `public/mitra/`.

1. `base.py` reads the base head from [MakeHuman](https://github.com/makehumancommunity/makehuman) (CC0).
2. `landmarks.py` (MediaPipe) finds 478 points on the portrait and on a render of the base head.
3. `corr.py` + `fit.py` move the base head until those points match the portrait.
4. `build1.py`, `pos.py`, `tex.py` make the skin: the portrait projected on the head, evened out, with
   brows, liner and pores added. `tex.py closed` makes the version with shut eyes.
5. `make.py` adds eyes, lashes and hair, and renders test pictures.
6. `export.py` writes `web.blend` and `mitra_raw.glb`; `npx @gltf-transform/cli meshopt mitra_raw.glb mitra.glb
   --level high` compresses it.

Needs Python with `bpy`, `mediapipe`, `scipy` and `pillow`, a 700×700 `photo.png`, MediaPipe's
`face_landmarker.task` saved as `face.task`, and `MAKEHUMAN_DATA` pointing at MakeHuman's `data` folder.
Run everything in one folder, in the order above. The portrait itself is not kept in this repository.

`skin.webp` is made from Mitra's portrait: don't reuse it.

## The softer head (`soft/`)

A second pass over the fitted head: a slight smile, larger and warmer eyes, clean
skin and hair made of solid locks. `style.py` holds the shape changes, `tex.py`
paints the skin, `pre.py` is the shared setup and `soft.py` builds and exports the
model. These are working copies: the paths at the top point at the folder they were
run in and must be changed before running them again.
