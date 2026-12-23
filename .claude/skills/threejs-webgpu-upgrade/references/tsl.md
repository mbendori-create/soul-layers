# From GLSL to TSL

Read this before converting a ShaderMaterial, and again when a converted picture is wrong. three.js 0.188; check a later release's own docs for names.

## Contents
1. What has to be converted
2. The order of work
3. What TSL can not express, and what to write instead
4. Traps that give a wrong picture without an error
5. Names

## 1. What has to be converted
`WebGPURenderer` does not take `ShaderMaterial`, `RawShaderMaterial` or `onBeforeCompile`. The built-in materials (`MeshStandardMaterial` and so on) work by themselves. So the cost of a move is the amount of hand-written GLSL. Measure it first with `scripts/dump-materials.cjs`: it shows every shader with its size.

## 2. The order of work
1. Dump the GLSL from the running page, not from the source: template strings, `#define` and version switches are then already resolved.
2. Run `scripts/glsl2tsl.mjs`. It lists what has to be solved by hand.
3. Solve those points **in the GLSL**, in a small script of replacements that stops if a text is not found exactly once. Then the conversion can be run again whenever the source changes, and nothing is written twice.
4. Compare with the old picture before improving anything. An improvement on top of a wrong conversion can not be judged.

## 3. What TSL can not express, and what to write instead
| GLSL | Write |
|---|---|
| `return` inside nested branches or in one arm of if/else | Put the result in a variable and return once at the end. A lone `if(...){ return x; }` at the first level works |
| `out` / `inout` parameters | One `vec4` with all results |
| A global variable that functions write to | A parameter |
| A function that reads a varying or `gl_FragCoord` | Works only when it is written out at the call (no layout). The converter does that; for a long function hand the value over as a parameter instead |
| `gl_PointSize`, `gl_PointCoord` | An instanced square per point (`pointQuads` in the converted module) |
| `texture2D` in a loop or a branch | `textureLod(t, uv, 0.)`, in TSL `.level(0)`. WebGPU refuses the other kind as soon as the loop or the branch depends on the point being drawn |
| `pow(x, 2.)` with a negative x | undefined, "not a number" on some cards. The converter writes whole powers up to 4 as products |
| Arrays inside a function | `array()` or values written out |
| `while` | `for` with a fixed number of steps and `break` |

## 4. Traps that give a wrong picture without an error
- **Colour.** A model from before r152 writes its colours straight to the screen. Set `ColorManagement.enabled = false` and `renderer.outputColorSpace = LinearSRGBColorSpace`, or everything looks washed out.
- **`gl_FragCoord` counts from below, `screenCoordinate` from above.** Use `vec2(screenCoordinate.x, screenSize.y - screenCoordinate.y)`. The polyfill in three's own transpiler is wrong for pixels.
- **A value without `.toVar()` is a formula, not a variable.** TSL writes it out at every use. The picture can be right and ten times slower, or wrong when something in the formula changes in between.
- **Number expressions.** `-1.` or `1./3.` can become plain JavaScript numbers without node methods. The converter wraps them.
- **`a ? b : c` works out both sides.** Use `If` around expensive work.
- **A real shader function needs a layout** (`Fn(...).setLayout({name, type, inputs})`). Without one the whole body is copied to every call. Seventeen copies of a function with branches took preparation from seconds to minutes.
- **Blending.** Copy `blendSrc`, `blendDst` and the alpha pair exactly. Layers of light are sensitive to one wrong factor.
- **Premultiplied alpha, depth test, side, render order**: take them from the dump, not from memory.

## 5. Names
A uniform called `time`, `hash`, `color` or `uv` hides a TSL function of the same name. The converter adds an underscore (`time_`); the outside name stays.
