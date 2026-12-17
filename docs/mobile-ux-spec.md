# Phone UX spec: "maps" layout for app.html

Line numbers follow the task's 1615-line version. The file is being edited concurrently, so anchor each edit by function name.

## 1. Layout per form factor

**Gate.** The same strings serve CSS `@media` and JS `matchMedia`, re-checked on `change`:
- `QM = (hover:none) and (pointer:coarse) and (max-width:1100px)`
- `QL = QM and (orientation:landscape) and (max-height:540px) and (min-width:600px)`
- `UI = QL ? 'side' : QM ? 'sheet' : 'desk'`

**Phone portrait (360×640 to 430×932).** `#stage{position:fixed;inset:0}`, so the model fills the screen. `aside#panel` becomes one opaque bottom sheet with three detents:
- peek = 116+sb (title row and chips; 64+sb below 560 px)
- half = min(.5·Hc, max(.42·Hc, peek+120))
- full = Hc−max(56, st+44)

sb and st are the safe-area insets. The zoom and presenter buttons ride on the sheet's top edge.

**Phone landscape (~844×390).** The same aside is docked on the right at `min(340px,42vw)`, full height, open or closed. The toolbar is stacked at the bottom-left.

**Tablet portrait (~820×1180).** The sheet layout, but floating: `right:12px;bottom:12px;width:min(560px,100%−24px)`. Tablet landscape keeps the desktop grid and only gets bigger touch targets.

**Desktop stays untouched.** A mouse reports `hover:hover`/`pointer:fine`, so QM never matches.
- New CSS lives only in coarse-pointer blocks after L132 (QM, QL, and a bare `(pointer:coarse)` block for target sizes) plus `.mo{display:none}`. The 760px block is not edited.
- New JS runs only when `UI!=='desk'`. Frame lines 1523–1525, the X handler (1294) and dblclick (1175) stay as they are.
- On desktop the visible rect is the canvas, so `fitR` is unchanged. Entering desk calls `resize()`, which restores `cam.aspect`.

Check: run Playwright with `hasTouch:false` at 1000×640 and 700×640, same clicks before and after. The h1/h5/g3 screenshots and `cam.projectionMatrix` must match.

## 2. Selecting a body

**Where.** `relayout()` moves `#info` into the sheet, and back to `#stage` on desk. A new sticky head (`touch-action:none`) is the drag zone:
- a handle
- the row `[→ parent] [● title] [✕|ⓘ]`; with no selection, "רבדי הנשמה ✦ הכל ביחד"
- chips at peek; tabs **הסבר · רבדים · תצוגה · הגנות · עוד** at half and full

The aside's children get `data-pg`, so each tab is one rule: `aside[data-tab=x]>[data-pg]:not([data-pg=x]){display:none}`. `#info .x` is hidden, because the head carries the ✕.

A selection opens הסבר and keeps the detent, so flipping bodies at peek keeps the model large. Only full drops to half. Tour steps never move the sheet.

**Fully visible: the virtual viewport.** The covered insets are:
- sheet: `t=st+8`, `b=min(sheetH,half)+8`
- side: `l=62` (the toolbar), `r=open?panelW+8:8`
- presenter: 0

The visible rect is `vw=W−l−r`, `vh=Hc−t−b`. The 40° frustum is made to span that rect, and the canvas becomes a larger window onto it:

```js
// frame(), non-desk branch; VV = insets eased by 1-exp(-9dt), so the model tracks a dragged sheet
const vw = W-VV.l-VV.r, vh = Hc-VV.t-VV.b;
if(VV.l+VV.r+VV.t+VV.b > .5) cam.setViewOffset(vw, vh, -VV.l, -VV.t, W, Hc); // sets cam.aspect = vw/vh
else { cam.clearViewOffset(); cam.aspect = W/Hc; }
```

In r147 this gives `left=−(l+vw/2)·u` and `top=(t+vh/2)·u`, where `u=2·near·tan20°/vh`. The target lands on the rect's centre and the focal length is (vh/2)/tan20°, so the model scales with the visible height. `fitR` keeps its vertical term (now relative to vh) and takes the visible aspect, as does `view('body')` (L1189):

```js
function fitR(a, wide=1){ const tn=Math.tan(20*Math.PI/180), v=visRect(), asp=v.w/Math.max(1,v.h); // desk: canvas
  return Math.max(a*EGGY*1.06/(tn*.9), a*1.06*wide/(tn*.92*asp)); }
```

`scr()` and Raycasters stay consistent, because both use the projection matrix.

On 390×844 at half, the rect is 390×474 and the egg is about 383 px tall. That is today's size, but today the card hides about half of it. At peek: about 322×445.

**Frame lock.** Height-limited fits (rect aspect ≥.71) survive detent changes by themselves. Width-limited ones don't: half to peek would make the egg about 420 px wide on a 390 px screen.
- `select`, `view`, `allTogether` and `go(null)` pass distances through `lock(()=>fitR(..)*mul)`, which stores `FIT` and returns the same number.
- `zoom()` sets `FIT=null`.
- Every inset change runs `if(FIT) O.td=FIT()`.

The bottom inset is capped at half, so at full the sheet covers the model instead of shrinking it.

**X** (off desk) calls `sheetTo('peek')`, or closes the side panel. `S.sel` is untouched, so the highlight stays and the body grows into the larger rect.

**Re-open.** The ⓘ (X's slot at peek), the title, dragging up, or the body's 3D label opens הסבר at half. In the side layout a floating "ⓘ title" pill does it.

**Leave on purpose.** The back pill names its target:
- "→ נשמה" from a body selects its tier.
- "→ כל הרבדים" from anything else runs `select(null)` and `view('all')`, then goes to peek on רבדים.

"✦ הכל ביחד" also clears the selection.

## 3. Navigation and modes

**Must**
1. The sheet, the virtual viewport, and X and back.
2. The side panel and the tablet sheet.
3. Coarse targets: `.bd` from 34 to 44; `.sb`, `.mini`, `.exp` and `.x` at 44; range inputs 44 tall; `touch-action:manipulation`.

**Should**
4. Peek chips: one per tier. With a tier selected they become `[→] 1…n [←]`, the current one gold and hidden ones struck. The arrows walk all 60 bodies.
5. Tappable labels: `put()` stores the visible label rects, and a canvas tap hit-tests them (12 px padding). Labels keep `pointer-events:none`, so drags that start on them still orbit.
6. Thumb toolbar: `#ovZoom` (⟲ − +) at bottom-right and `#ovTop` (⛶ and a new ▶ tour) at bottom-left, both at `translateY(−sheetH−8)`.
7. Presenter: no sheet and insets 0. `#presExit` starts at .55 opacity and fades; a tap re-shows it. No fullscreen needed.
8. Tour: the head shows "3/20" and ❚❚, and the timer pauses at half and above.
9. A two-finger drag pans `O.tty`.
10. The crown editor (§5).

**Could**
11. Shell picking: divide the ray's y by EGGY; ρ=|o′×d′|/|d′| is the radius of the grazed shell. The first tap picks the tier whose [r₀,r₁] holds ρ, the second a body.
12. A ◎ re-frame button while `S.sel&&!FIT`.
13. A PNG snapshot (`dlApi.save` or `navigator.share`), a standalone `pushState` back step, and Wake Lock.

## 4. Gestures and input

- **Canvas.** Drag orbits and pinch zooms, as today. A tap is under 10 px and 300 ms.
  - A double-tap is detected in code, and touch `dblclick` is ignored. It re-frames the selection and never deselects; with no selection it goes to the overview. Today's `view('all')` throws the user out of the body.
  - With picking on, a single tap waits 260 ms.
- **Sheet head.** The sheet follows the finger via transform and snaps to the detent nearest `sheetH+v·180ms`. A tap on the handle toggles peek and half. Content scrolls natively at half and above (`overscroll-behavior:contain`) and is hidden at peek. In the side layout, a right swipe closes the panel.
- **Page.** `html,body{overscroll-behavior:none}` stops pull-to-refresh. The stage and head get `-webkit-touch-callout:none;user-select:none`.

## 5. Edge cases and risks

- **iOS Safari.** iPhone has no `requestFullscreen`, so presenter is CSS-only (L1324's try/catch copes). Avoid `100vh`. Touch fires no `dblclick`. The edge-swipe back can't be blocked.
- **Claude webviews.** The meta viewport is ignored and `env()` returns 0, so use `max(8px,env())`. The host's swipe-to-dismiss may take downward pans at the top edge. On a `host_unavailable` download, toast "ההורדה לא זמינה באפליקציה הזו" and hide the button; on `null` it stays hidden.
- **Keyboard.** The crown input sits under the keyboard, so off desk its row becomes a button.
  - Tapping it moves `#crownName` into a top bar at `visualViewport.offsetTop+8` and focuses it in the same tap, as iOS requires.
  - The sheet hides, and `fly(null,1.25,lock(()=>fitR(.35)),CY)` frames the top crown above the keyboard (`innerHeight−visualViewport.height`), so the name burns blue in view while typing.
  - Enter or "סיום" restores the sheet and runs `scrollTo(0,0)`.
  - Standalone pages also get `viewport-fit=cover,interactive-widget=resizes-content`.
- **Orientation.** `relayout()` keeps the detent name (side: peek means closed), clears inline styles, and recomputes insets and fit. Run it again after 300 ms for iOS.
- **Small screens** (under 600 px tall): no chips, the toolbar keeps ⟲ and ⛶, and `vh` stays ≥200.
- **Performance.** The canvas has about 1.8× today's pixels.
  - On coarse devices, cap MAXDPR at 1.5 and start dpr at 1.0.
  - Scissor to the opaque sheet's live top: `R.setScissor(0,Hc−top−24,W,top+24)`.
  - Render every 4th frame at full or while typing.
  - No `backdrop-filter`; cull labels outside the rect.

## 6. Implementation plan

1. L5: meta viewport. L8–133: `.mo{display:none}` and the QM/QL blocks after L132.
2. L137–205: `#shHead.mo` first in the aside, and `data-pg` on its children:
   - רבדים: h1…barl, hero, tiers
   - תצוגה: mode…sliders
   - הגנות
   - עוד: crown, `.two`, `.src`

   Add the ▶ and ◎ `.mo` buttons to `#ovTop`.
3. Before L1159: `UI`, `insets()`, `visRect()`, `VV`, `SH`, `FIT`, `lock()`, `detents()`, `sheetTo()`, `relayout()`, and the drag controller.
4. L1163–1192: tap, double-tap and pan; `zoom()` sets `FIT=null`; `fitR` via `visRect`; distances via `lock()`.
5. L1198–1247: label rects and culling.
6. L1293–1353: X calls `sheetTo('peek')`; `allTogether` via `lock()`; `setPres` sets the insets; download codes.
7. L1356–1479: `select()` applies the tab and detent rule and calls `head()`; `info()` skips `infoW` off desk; the tour pauses.
8. L1500–1526: `resize` runs `relayout`; the non-desk offset, scissor and throttle. L353: DPR.

```js
head.onpointermove = e => setSheet(d.h0 + d.y0 - e.clientY);       // also smooths d.v (px/ms)
head.onpointerup = () => { const D = detents(), p = SH.h + d.v*180;  // fling projection
  sheetTo(['peek','half','full'].reduce((b,k) => Math.abs(D[k]-p) < Math.abs(D[b]-p) ? k : b)); };
function setSheet(h){ SH.h = h; panel.style.transform = `translateY(${detents().full-h}px)`;
  OVS.forEach(o => o.style.transform = `translateY(${-h-8}px)`); if(FIT) O.td = FIT(); }
// sheetTo animates, then sets height=SH.h and transform:none, so the scroller = the visible part
```

Test with touch Playwright at the four sizes: the egg's extremes (via `scr`) stay inside the rect, X keeps `S.sel`, and back walks body → tier → null.
