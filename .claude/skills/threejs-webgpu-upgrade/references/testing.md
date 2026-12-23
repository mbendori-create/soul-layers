# Testing without a graphics card

## Contents
1. What this machine can prove
2. The handles a page needs
3. Two paths
4. Traps

## 1. What this machine can prove
`scripts/doctor.cjs` tells what draws. "SwiftShader" is a graphics card made of software: its **pictures are right**, and its **times only compare two versions with each other**. Never tell the person how fast it will be on their device. Give the page a button that measures there, and say plainly that no real phone or card was tested.

## 2. The handles a page needs
The scripts talk to the page through these, only when its address holds `#dbg` (`assets/starter` has them all):

| Handle | What it does |
|---|---|
| `window.__ready` | empty until the first picture is on the screen, then `webgpu` or `webgl2`. Emptied at every new start |
| `window.__x.frame(n)` | starts from the same moment, goes n steps, gives a `data:` picture |
| `window.__x.step(n)` | draws n pictures and waits for the graphics card after each |
| `window.__x.clock` | changes with every picture |
| `window.__x.stop()` | stops the page's own loop |
| `webgl` in the address | forces WebGL2 |

Two versions are comparable only with the same clock, the same random numbers (a seeded generator, not `Math.random`), the same camera and the same size. Start the generator again right before each cloud of points is made: three.js itself takes numbers from `Math.random` for the ids of its objects, so a series that was started once at the top of the page is shifted by a few points, and a handful of bright dots differ for no reason. For a page without handles use `shoot.cjs --freeze`, which does all of this from outside, for the old page and the new one alike:

```bash
node <skill>/scripts/shoot.cjs old.html gl out/old --freeze 20
node <skill>/scripts/shoot.cjs new.html gl out/new --freeze 20
```

Run it twice on the old page first. The two pictures have to be equal to the last point; if they are not, something in the page still depends on real time.

## 3. Two paths
Work on `gl`: it answers in about a second. `gpu` in software takes 2 to 50 seconds a picture, so run it in the background and at the end, but do run it: some errors exist only there (texture reads in loops, layouts, preparation time).

The same page on both paths differs a little on outlines: single points up to about 64 of 255. That is one of the four samples of the edge smoothing, which WebGPU places as in a mirror. `compare.py` recognises it ("only edges are smoothed otherwise"). On a software card the centres of points are rounded to a sixteenth of a pixel, which changes their rim by a few steps.

## 4. Traps
- **Photographing before the page is ready.** On WebGPU the canvas stands there long before the first picture, and the photograph shows another moment, which looks like a wrong conversion. The scripts wait for `window.__ready` when the code of the page mentions it. Set it after the first drawn picture, on both paths.
- **A value read from a running page.** It may be in the middle of a movement. Two exports of the same model gave two heights, and the structure came out a few percent short, which nobody saw. Take constants from the code or its formula, and export twice: the two files have to be equal.
- **Comparing only inside the new page.** "Old look" and "new look" can share the same mistake. Compare the old look with the real old page too.
- **Photographing what lies over the model.** A turning loading wheel, a counter or a changing message makes a dead page look alive. `crash.cjs` and `visit.cjs` hide everything but the canvas.
- **A shadow is renewed once per frame of the browser.** Handles that draw several pictures in one frame reuse the old shadow: false differences, and false speed. Call `renderer._nodes.nodeFrame.update()` before each picture (the starter does).
- **Waiting a fixed time.** "Does it still move after 2.5 seconds?" fails when one picture takes 5. Wait for the change itself, with a generous limit.
- **A build that failed.** `build; copy; test` tests the old page. Use `set -e`, and check that the new page differs from the last one.
- **An average that is cut off** shows a slow device as fast. Count pictures that were drawn.
- **Measuring while something else runs.** Times need the machine alone; let versions take turns and take the best round.
- **Only looking at numbers.** Every number can be fine while the picture has a hole at the ear. Open the picture and enlarge it.
- **Only looking at the picture.** Two pictures that look alike can hide lines that moved. Compare by number too.
