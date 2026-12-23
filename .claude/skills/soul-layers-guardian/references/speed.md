# Speed: what is known, and how not to fool yourself

## What costs (measured without a graphics card, 23.12.2026, picture of 1000 by 780)
| View | Envelopes | Bodies inside them | All the rest | The heavy ones |
|---|---|---|---|---|
| where the model opens (distance 24) | 65% | 35% | 1% | Chaya half of everything, Neshama a third |
| "הכל ביחד" (distance 791.5) | 80 to 87% | 15 to 18% | 5% | Elohut, Atid and Bracha: two thirds |
| body from near (2.6) | 29% | 7% | 55% | the figure and its aura: half |

`layers.cjs` measures this again for any version. **The heavy layer is a different one in every view**, so find out where he stands when it feels heavy, and answer for that view. From inside the model many layers are not drawn at all: at distance 30 only 43 of the 89 envelopes, so it is not "all the layers". In a small window the points weigh too much and the shares come out wrong.

Why the envelopes: they are transparent, so nothing behind them can be skipped, and a point in the middle is painted up to 280 times in "הכל ביחד". About half of the time goes to the colour formula of the envelopes, so a better order of triangles can touch only a small part of it.

"הכל ביחד" is about 310 drawing orders and 1.4 million triangles, the opening view 155 and 2.1 million. The processor needs about 1 ms per picture for the logic and 3.4 ms with the drawing orders, so the work is on the graphics card, and tidying the JavaScript will not make it smoother. The quality level matters too: "גבוהה במיוחד" draws about three times the pixels of "רגילה" on an ordinary computer screen. Ask which one is marked on his device.

## Tried
| Idea | Result |
|---|---|
| Triangles in an order that lets the card reuse points (each point worked out 1.15 to 1.3 times and not twice) | same picture; no gain without a graphics card; waits for a measurement on his device (`ref/same-picture-speedup/`, on the branch `claude/gallant-lovelace-qeb5wg` only) |
| The same formulas of the walls with fewer operations, and no grid lines where they are too dense to be seen | same picture, same remark |
| Not drawing an envelope that is almost invisible because the camera touches it | about 10% lighter in one view, but it weakened the grid lines from far, dropped |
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
- Drawing without a graphics card counts pixels and formulas. It does not show the gain of a better order of triangles, or the heat of a phone. Only his device can answer that: `device-test.cjs` writes a page that draws both versions in turns and shows him two numbers.

## A speed-up is finished when
1. `guard.cjs` ends with 0;
2. `speed.cjs` or `device-test.cjs` on his device shows a gain above the noise;
3. all test suites pass, the slow ones too;
4. he saw it and approved.
