# Speed: what is known, and how not to fool yourself

## What costs (measured without a graphics card, 23.12.2026)
| View | Walls (egg shape) | Bodies inside them | Points and flows | Figure and aura |
|---|---|---|---|---|
| all the layers | 59% | 41% | 1% | little |
| golden egg | 52% | 30% | 24% | 19% |
| body from near | 36% | | | 42% |

`node <skill>/scripts/layers.cjs` measures this again for any version. The layers overlap, so the parts do not add up to 100%.

About 160 objects and 2 million triangles are drawn in the view of all the layers. The processor needs about 1 ms per picture for the logic and 3.4 ms with the drawing orders, so the work is on the graphics card, and tidying the JavaScript will not make it smoother.

## Tried
| Idea | Result |
|---|---|
| Triangles in an order that lets the card reuse points (each point worked out 1.15 to 1.3 times and not twice) | same picture; no gain without a graphics card; waits for a measurement on his device (`ref/same-picture-speedup/`) |
| The same formulas of the walls with fewer operations, and no grid lines where they are too dense to be seen | same picture, same remark |
| Skipping the volume noise of the aura where it is invisible | same picture, no gain, dropped |
| Calling the body once and not 14 times | same picture, a fifth of the shader, and it saved the site |
| A lighter view for weak cards, fewer points, lower sharpness | refused by the user |
| three.js 188 with WebGPU | heavy and not smooth on his device, refused |

## Measuring without fooling yourself
- The same picture takes 760 ms once and 1,300 ms a moment later. An earlier "16% faster" was only noise, and had to be taken back in front of the user. Always measure a second copy of the approved version as a control; `speed.cjs` does.
- Compare within a round (all versions drawn right after each other), not the averages of the whole run: the machine changes within seconds. This alone took the doubt from 20 to 30% down to about 7%. Keeping the drawing process on one core helps too. `speed.cjs` does both.
- A difference that shows once is measured again, and counts only when the new rounds alone show it. A copy with more triangles once came out "7% lighter".
- Do not measure while anything else is running, not even the test suites.
- `speed.cjs` says "no difference that can be proven" when the difference is not clearly bigger than the noise. Tell the user exactly that, not "a little faster". When the doubt stays above 15%, or two identical copies differ, it says that nothing was measured: free the machine and measure again.
- Drawing without a graphics card counts pixels and formulas. It does not show the gain of a better order of triangles, or the heat of a phone. Only his device can answer that: build him a page that draws both versions in turns and shows two numbers (`ref/same-picture-speedup/make-device-test.py`).

## A speed-up is finished when
1. `guard.cjs` ends with 0;
2. `speed.cjs` shows a gain above the noise, here or on his device;
3. all test suites pass, the slow ones too;
4. he saw it and approved.
