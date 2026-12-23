# Starter
A page with everything around the scene. Put your own scene into `build()` in `src/main.js`, which also returns `show(look)` for the before/after button. Keep the rest.

- **Both paths:** WebGPU, and WebGL2 where it is missing or fails, from the same code.
- **Recovery:** starts again after the graphics card stopped, with what the person had chosen, and goes on trying after a second crash.
- **Full sharpness.** `SOFTEN` is off. Turn it on only where the old page lowered its sharpness too, or the person agreed.
- **An honest counter** of the pictures that were really drawn, and a button that measures both looks on the device.
- **Handles** for the scripts, only with `#dbg` in the address.

```bash
npm i three@0.188.0 esbuild
<skill>/scripts/bundle.sh src/main.js src/page.html example.html
node <skill>/scripts/shoot.cjs example.html gl out/gl
node <skill>/scripts/shoot.cjs example.html gpu out/gpu
python3 <skill>/scripts/compare.py out/gl out/gpu
node <skill>/scripts/visit.cjs example.html --click "[data-ver=old]"
node <skill>/scripts/crash.cjs example.html gl --times 2 --time 500 --keeps "document.querySelector('[aria-pressed=true]').dataset.ver"
```
