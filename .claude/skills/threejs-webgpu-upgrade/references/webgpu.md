# WebGPU and WebGL2 from one code

## Contents
1. The fallback
2. Preparation time
3. Compute
4. When the graphics card stops
5. Speed with the same picture
6. Glow

## 1. The fallback
`WebGPURenderer` goes over to WebGL2 by itself where there is no WebGPU. `forceWebGL: true` forces it, which is how both paths are tested. It needs WebGL2: browsers that only have WebGL1 (iPhones before iOS 15) can not open the page at all, while an old three.js could. That is a decision for the person, not for you.

Some devices have WebGPU only without its core features. three.js then draws without edge smoothing (`renderer.backend.compatibilityMode` is true). Take WebGL2 there, it looks better.

Failures come late as well: a device that is refused after the adapter was given, a shader the driver does not take. A card can also just not answer: give `init()` a time limit. Wrap the whole start, and go over to WebGL2 on any error. `scripts/visit.cjs` tries all of these.

Compute, `instancedArray`, `RenderTarget3D` and `QuadMesh` work on both paths. Compute on WebGL2 goes through transform feedback: a step may write only to the element of its own index. Before building anything that can not work that way, say so.

Render the same states on both paths and compare. On thin lines a difference that disappears once each point is averaged with its neighbours is only another smoothing of edges; `scripts/compare.py` tells the two apart.

## 2. Preparation time
The first picture waits for the shaders. What makes it long is the size of the code after every function was copied to its calls, not the number of materials.
- Bake what is expensive and constant into a 3D texture with the graphics card itself, once. A body made of about a hundred formulas became one texture read, which paid for real soft shadows.
- Put several such textures into one atlas. Three textures with a branch between them took minutes, one atlas without branches a few seconds.
- Prepare every look the person can switch to with `compileAsync` before the first picture, or the first press of a button hangs.
- Say on the screen what is being prepared.

## 3. Compute
- Start values in an `instancedArray`, one `Fn(...).compute(N)` that moves them, `toAttribute()` to draw them.
- Keep the old paths and directions: take the path as a table (a small float texture) from the old geometry, and let the grains run along it. Then "many more grains" does not become "another flow".
- Work out per-grain noise in the compute step, not in the vertex stage: it then runs once per grain and not four times.
- Move with `dt`, and hand it 0 to stand still.
- A real point is never drawn smaller than one pixel. Give squares the same lower limit (the converter does), or a far cloud of points gets darker.
- Points that must not hide something (an axis, a face) need a rule of their own: fade by the distance of the line of sight from the axis.

## 4. When the graphics card stops
It happens on real devices: memory, sleep, a driver update. `renderer.onDeviceLost` is called on both paths.
- In it build everything again from nothing: a new canvas, a new renderer, the same choices. A canvas that lost its card can not be trusted. Keep the person's choices outside the start function.
- Try the same path once. If it happens twice within a minute, go on with WebGL2.
- **After the second crash Chromium refuses all graphics for about two minutes.** `getContext` gives null and `requestAdapter` gives null. `location.reload()` does not help, not even from a click; a reload from the browser itself or waiting does (measured with real crashes: refused after 82 seconds, allowed after 122). A page that counts "three attempts, then stop", or that does not catch the failed start, stays dead or on its loading screen. An old `WebGLRenderer` page has the same limit: `webglcontextrestored` came after the first crash, but not within five minutes after the second. So catch the error, try again after 2, 5, 15, 30, 60 seconds and so on, and write on the screen what happens and that loading the page again helps.
- three.js stays silent when the reason of a loss is "destroyed". `device.destroy()` in a test gives that reason, so a pretended loss proves nothing: `scripts/crash.cjs` kills the real process. A browser can give the same reason for a loss the page did not cause, so listen to `renderer.backend.device.lost` as well.
- Put the scene back where it was: keep the clock outside, and bring a simulation to that moment with one long step where the motion allows it. Say so where it does not.
- The browser gives a lost WebGL2 back to its old canvas later, because three.js asks for it. Nobody uses that canvas any more, so hand the context back (`WEBGL_lose_context`), or every loss leaves one more in memory.
- The other listeners of the old renderer (resize, animation loop) must not go on running beside the new ones.
- A loss while the page is still starting, or while it lies in the background, is as common as one in the middle. `crash.cjs --early` tries the first; for the second start again as soon as the page is visible.
- Never ask the page's canvas for `getContext('webgl2')` to look at it: that breaks a page that wanted WebGPU there.

## 5. Speed with the same picture
Measure what each part adds (`scripts/speed.cjs`), then:
- work out a light only where it can reach: a shadow on a surface that faces away, or a rim that is zero, needs no rays;
- sort points by brightness and let the glow draw only the first part;
- store a costly function in a texture.
Compare pictures after each step. Lower sharpness, fewer details or a simpler figure is not an optimisation, it is another picture.

## 6. Glow
Render only the sources of light into a picture of half the size, blur it (`BloomNode`), add it. Everything that must stay sharp stays out of it. Glow over thin precise lines changes them, so fade it out there. Leave it out on phones.
