# The user's rules, and what breaks them

For every rule: what he asked for, what already broke it, where it lives in `src/app.html`, how the guardian sees it, and which test in `tests/ui/` guards it. The names in the code may move; search for them.

Contents: torus, vortex, grid lines, figure, golden egg, blessing fields, default dimming, sharpness, buttons, texts, engine, short shader, how he wants to work.

## torus: an exact, strong star
- **He asked:** the flow is precise and strong and makes a star, as before the rebuilt engine. The place where the pulses meet does not move. In "בלי זרימה" the torus goes on moving.
- **Broke before:** the rebuilt engine added noise that swayed the lines, and softened the light and the heads of the pulse. The star was gone, and over the layers only about 55% of the light was left. He noticed, no test did.
- **In the code:** `torObjs`, `SHAPES`, `TA` (the part of a breath on the axis: it decides the meeting place), `TLIGHT` (light added in full, additive). No noise in its vertex shaders, no `lightBlend()`.
- **The guardian:** the star from above in both ways; the light it adds over all the layers; turned by 36 degrees it is the same; a breath later it is the same; it moves in "בלי זרימה". The meeting place is a rule of its own, and `--expect torus` does not cover it.
- **Test:** `torus_shape`, `fields_torus`, and part of `figure_flows`.

## vortex: 12 tubes of light, with light running in a spiral
- **He asked:** do not ruin the structure, and do not turn it into particles.
- **Broke before:** (1) the light column faded towards the bottom in every view that was not exactly from the side, because the distance from the axis was worked out along the whole view direction; (2) denser comets of the golden egg covered the axis, and the tubes looked like a cloud of points.
- **In the code:** `tubes` (`tubeN = 12`, lines), `vxm` (the column, `vh`, `BEAM`), `spiral` (360 lights). In the shader of the golden egg, on the axis only the heads of the comets are drawn: `if(k>.001||...)`.
- **The guardian:** counts the tubes and the points; pictures from near, half a second later, from above, and the light over the layers.
- **Test:** `torus_shape` (the column), `figure_flows` (the tubes).

## grid: strong grid lines on the envelopes
- **He asked:** "לחזק את קווי הרשת". The deep colours of the rebuilt engine stay.
- **Broke before:** the same upgrade weakened them to about 40%.
- **In the code:** `GRID` (per layer), `gn`, `gw` and `hat` of every wall, `UN.grid` (holds them back above brightness 1, so that colours do not turn white).
- **The guardian:** draws the walls alone with and without the lines, near, among the layers and far, then the light of the lines over everything else, and compares the strength written in the code for every layer.
- **Test:** `grid_lines`.

## figure: every detail of the body, the face and the hands
- **He asked:** do not take details away; skin, gold and glass all stay.
- **Broke before:** a simpler figure was once built as a fallback for weak cards, and he refused it.
- **In the code:** `VFS`: `bodyD` (the fine body), `finger`, `hand`, `lid`, `mouth`, `skin`, `shade`, `fmode` (1 skin, 0 gold, 2 glass). The JavaScript twin is `skinJ` with the tables `SK_*`: whoever changes `bodyD` changes them too, or the meridians float beside the skin. `COARSE` / `bodyCJ` stays as it is on purpose: the aura, the envelopes and the shadow are measured by it.
- **The guardian:** face, both hands, body, back, gold and glass, without the layers in front; the aura without the body, separately (`aura`), because both are drawn by the same shader. When the figure is expected to change, the full pictures are judged without that object, so a change of the aura shows only in the part `aura`: read its line. The guardian also counts triangles, lines and points of every part, because "a little less" is also less.
- **Test:** `figure_flows`.

## egg: the light of the golden egg goes down the outside and up the axis
- **In the code:** `fountain`, `fm`: `fract(position.y + time*position.z ...)`. The sign of `time` is the direction.
- **The guardian:** two moments, two seconds apart, and the formula. If the formula was rewritten it says so; then check the direction by eye.
- **Test:** `figure_flows`.

## blessing: seven fields, only envelopes
- **He asked:** no new bodies in the blessing fields. Bodies are not described there in the book.
- **In the code:** the layer `bracha` in `TIERS`: `count:7`, `shellOnly:1`.
- **The guardian:** counts walls and bodies, and draws them from far.

## dimming: the default strength of the layers stays
- **In the code:** `op` of every layer in `TIERS`; the defaults in `S` (`shellOp`, `bodyOp`, `bright`, ...), and the same numbers in `SLD0`, in the reset and in the sliders of the page.
- **The guardian:** compares every default and every slider, names the layer whose number changed, and draws the walls without the grid lines.

## sharp: sharpness never drops, and there is one view for everybody
- **He asked:** "שהאיכות ברמה ולא יורדת". No light view, and no view that depends on the graphics card: "לא לעשות את התיקון של התצוגה לפי כרטיס מסך".
- **In the code:** `QL`, `DPR_MAX`, `QPIX`, `qStart`, `adapt`.
- **The guardian:** the sharpness of the three quality levels on a big computer screen and on a phone with a dense screen, and the times at which it steps down and up; the page as a visitor opens it, with the opening film and with a stretch of slow frames; smooth edges; words in the code that ask which card this is.
- **Test:** `creator_quality`, `history_journeys`.

## buttons: these keep working
"צבעים בהירים וזוהרים", "ניגודיות גבוהה", "בלי זרימה", "כתר זהב". A new material that gives light goes through `lightBlend()`, or the first button does not reach it; the torus is the exception, on purpose.
- **The guardian:** presses each one and compares with the picture without it.
- **Test:** `look_and_names`, `figure_flows`, `creator_quality`.

## texts: concept, texts and existing actions stay
- **The guardian:** lists buttons that disappeared or were renamed, and texts that changed, and compares pictures of the panel and of the phone's sheet. A new button that he asked for goes under `--expect panel`.

## engine: three.js 147
He tried the example on 188 on his own device: "מרגיש לי שכבד ולא חלק ואין צורך". The model stays on 147, without a button for another engine.

## short: the shader of the figure stays short
- **Broke before:** the live site went down with "הקשר הגרפי אבד". A graphics card writes out every call of a function anew, and the body was called from 14 places.
- **Numbers of the guardian** (statements after writing out every call): 5,764 worked on his device, 8,858 brought the site down, 1,657 is the version after the repair.
- **In the code:** `bodyD` and `sdfW` are called from one place, inside the loop of `VFS`.
- **Test:** `lost_context`.

## How he wants to work
- In Hebrew, short and frequent updates, plain words.
- Every proposal comes with before/after pictures and what will be done. A proposal that was only text was not understood.
- The live site, `main`, `source` and the model's artifact change only after he approves.
- No model for printing and no augmented reality.
- When something could not be tested on a real device, say so.
