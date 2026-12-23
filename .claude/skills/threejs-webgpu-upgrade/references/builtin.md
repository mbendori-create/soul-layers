# Built-in materials after the move

A page that uses only `MeshStandardMaterial`, `MeshPhongMaterial`, `PointsMaterial` and lights needs no conversion, but it does change its look: a plain swap from a 2022 version (r147) to 0.188 made a test scene less than half as bright. This is the list that brings it back. It was measured on one scene with an ambient light, a point light with shadow, and Standard, Phong, Lambert and Points materials; measure yours too.

| What changed | What to write | What it gave |
|---|---|---|
| Colours are converted | `ColorManagement.enabled = false` before any colour is made, and `renderer.outputColorSpace = LinearSRGBColorSpace` | without it a third of the points differ clearly |
| Light is counted in physical units | every intensity `* Math.PI`, ambient light too | the brightness comes back |
| Point and spot lights fade with distance by default | `decay = 0` where the old light had no `distance` | the same |
| `PointsMaterial` with `size` draws points of one pixel under `WebGPURenderer` | a `Sprite` with `PointsNodeMaterial`: `material.positionNode = instancedBufferAttribute(...)`, `sprite.count = n`, `frustumCulled = false` | the points come back at their old size |

With all four, Phong, Lambert, points, sky and floor came out equal, on WebGL2 and on WebGPU, and shadow edges moved by less than a pixel.

One thing is left: **`MeshStandardMaterial` and `MeshPhysicalMaterial` themselves were improved** (light that bounces more than once on a rough surface). They come out slightly lighter and greyer in the shade, about 5 to 9 of 255, and no setting turns it off. If it has to be equal, use `OldStandardMaterial` from `assets/old-standard.js`: with it the test scene was the same on both paths (0.07 to 0.2 % of the points differ, all on edges). It leaves out environment maps. Otherwise show the person the picture and let them decide.

The same list, except the points, holds for the old `WebGLRenderer` of the new version.

If the old page did set `physicallyCorrectLights`, `outputEncoding` or a `toneMapping`, keep what they meant: no `* Math.PI`, `SRGBColorSpace`, the same tone mapping.

A page that loads `build/three.min.js` with a script tag stops working at all with a new version: that file no longer exists, only modules do. Bundle it (`scripts/bundle.sh`).
