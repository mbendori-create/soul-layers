---
name: threejs-webgpu-upgrade
description: Move a three.js scene or a page with hand-written GLSL shaders to the newest three.js engine (WebGPURenderer, TSL, compute), prove that the picture stayed the same, and then make it look better with before/after pictures. Use it whenever someone wants to upgrade three.js, asks what a newer 3D engine would give them, mentions WebGPU, TSL, NodeMaterial, ShaderMaterial conversion, compute particles, "the graphics context was lost", or a 3D page that is slow or looks different after an update - also in Hebrew, such as "לעבור למנוע החדש", "לשדרג את מנוע התלת ממד", "גרסה 188", "להעביר את השיידרים", "המודל נראה אחרת אחרי העדכון", "הקשר הגרפי אבד". It brings working scripts (GLSL to TSL converter, picture comparison, speed, crash test, before/after sheets) that would otherwise be written again each time.
---

# Upgrade a three.js page to WebGPU

## Summary
Three separate steps, in this order, because each one can only be judged on top of the one before:

1. **The same picture** on the new engine, on WebGPU and on WebGL2.
2. **Better looks**, one at a time, each with a before/after picture.
3. **Speed** with the same picture.

A new engine by itself changes nothing that a person sees. It opens possibilities (compute, node shaders, better glow and shadow), and each has to be built. Say this at the start; it saves disappointment.

## When to Use
- Moving a page to a newer three.js, with or without hand-written GLSL.
- Answering "is it worth moving?". Answer with a measured trial copy, not from memory.
- Showing what the new engine can do, with a before/after button.
- Repairing a page that looks different after an update (`references/builtin.md`), or that stays dead after "the graphics context was lost" (`references/webgpu.md`, part 4). These two are small jobs: read that one part, change the page, run the tests named there, and skip the rest.

## Steps

### 1. Before any code
1. **Write down what must not change.** Read the project's notes and the person's earlier corrections, and turn them into a list: directions of flow, structures ("12 tubes, not particles"), buttons, defaults, sharpness. Check the list at the end, item by item. People notice a changed structure much sooner than a better shadow.
2. **Work in a copy.** The live page, its branches and its published version stay as they are until the person approves.
3. **Look at the machine:** `node <skill>/scripts/doctor.cjs`. In a container it draws in software: pictures can be trusted, times only for comparing.
4. **Measure the job:** `node <skill>/scripts/dump-materials.cjs page.html --scene "app.scene"`. The size of the GLSL is the cost. No GLSL found means a small job: take `references/builtin.md` and skip the converter. Built-in materials need no conversion, but their light and colours do change with a plain swap.
5. **Try only the library first.** The newest version still has the old `WebGLRenderer`, which takes hand-written GLSL as it is, with two colour settings (`references/builtin.md`, first row). If the person only wants to be up to date, that may be all they need. Recommend it when it is.

### 2. The same picture
```bash
npm i three@0.188.0 esbuild
node <skill>/scripts/dump-materials.cjs page.html --scene "app.scene" --out dump.json
node <skill>/scripts/glsl2tsl.mjs dump.json src/materials.js
```

- Read `references/tsl.md` before solving what the converter lists. Solve it in the GLSL with small checked replacements, not in the converted file, so that the conversion can be repeated.
- `assets/starter/` is a page with everything around the scene: both paths, recovery, an honest counter, before/after buttons, and the handles for the scripts. Start from it.
- Photograph the same moments of the old page and the new one, and compare. A page without test handles needs no change: `--freeze 20` gives it a clock and random numbers that are the same every time and lets it draw exactly 20 pictures.

```bash
node <skill>/scripts/shoot.cjs old.html gl out/old states.json
node <skill>/scripts/shoot.cjs new.html gl out/gl states.json
node <skill>/scripts/shoot.cjs new.html gpu out/gpu states.json
python3 <skill>/scripts/compare.py out/old out/gl --out diff.png
python3 <skill>/scripts/compare.py out/old out/gpu
```

Go on only when both say "the same". `references/testing.md` explains the handles, how to make two pages stand at the same moment, and which small differences are normal.

### 3. Better looks
Keep the old look in the page, and add a button that switches between the two on the same picture. It is the most convincing proof there is, and it shows at once what was lost. Read `references/look.md` for light and skin, and `references/webgpu.md` for compute, glow and preparation time.

After every change open the picture, enlarge the delicate spots, and compare what must not change with numbers (`compare.py --outside 0.18` leaves out the middle).

### 4. Speed
```bash
node <skill>/scripts/speed.cjs new.html gl --variants 'before=x.S.ver="old";;after=x.S.ver="new"'
```

Find what costs most, make it cheaper with the same picture (`references/webgpu.md`, part 5), and compare pictures again.

### 5. Before handing over
- Both paths: pictures, every button, a phone-sized window.
- `node <skill>/scripts/visit.cjs page.html --click "#button"` opens it as different visitors do: no WebGPU, no card, a broken driver, nothing at all, always without a connection.
- `node <skill>/scripts/crash.cjs page.html gl` and `gpu`: the page starts again by itself, moves, and keeps what was chosen. `--times 2 --time 500` also shows whether it survives the two minutes in which the browser refuses graphics after a second crash.
- The list of what must not change, item by item.

Then give the person, in their language and in plain words:

1. the page itself, to open and turn;
2. before/after pictures (`scripts/sheet.cjs`, `--rtl` for Hebrew);
3. the times, with what they mean: "drawn without a graphics card, only for comparison";
4. what got better, what did not, what got slower, and what was not tested on a real device.

If the best advice is "do not move", that is a full result. Leave the page as it is, and hand over the comparison picture and the reason in a few plain words. Keep a trial copy only as evidence, and call it that.

If the eye sees no difference, say so and advise against going on. Stop and wait for approval before touching the real page.

## Gotchas
- WebGL1-only browsers can not open the new page. Ask before giving them up.
- `return` inside nested branches, `out` parameters and global variables do not survive the conversion. The converter names every place.
- A pretended device loss proves nothing, only a killed process does. One crash is the easy case; the second one within two minutes is where pages stay dead.
- A fixed waiting time in a test fails on slow drawing, and passes on a frozen page if nobody checks the change itself. Wait for the change.
- Chain build and test with `set -e`. Otherwise a failed build tests yesterday's page.
- "Faster" by lower sharpness or fewer details is another picture. Do not offer it as an optimisation.
