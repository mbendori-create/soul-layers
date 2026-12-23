---
name: soul-layers-guardian
description: שומר המודל. Guards the soul-layers 3D model ("רבדי הנשמה") against damage from its own upgrades - compares every new version with the version the user approved, checks that his rules were kept (exact torus star, 12 vortex tubes, strong grid lines, full body detail), that the picture is the same, and that the model did not become heavier. Use it after ANY change to src/app.html of this model, however small, during any speed-up, before showing a new version and before every upload to the live site - also when he only says "לשדרג", "לשנות במודל", "להוסיף כפתור", "משהו נראה חלש", "זה נראה שונה", "כבד", "לא חלק", "תבדוק שלא הרסת כלום", "להעלות לאתר" or "שומר המודל". Not for other 3D pages, and not for moving a page to a new engine (that is threejs-webgpu-upgrade).
---

# שומר המודל: the guardian of the soul-layers model

## Summary

An upgrade once weakened the torus and the grid lines, and it was the user who noticed. All tests had passed, because nobody had compared the new picture with the one he liked. This skill does that comparison before he has to.

One command draws the approved version and the new one at exactly the same moment, each part of the model alone, the whole picture in more than 20 looks (gold, glass, torus, exploded, every button) and the panel, and answers three questions:

1. Are the user's rules kept?
2. Is the picture the same, except for what he asked to change?
3. Did the model become heavier?

The answer is a report in Hebrew with before/after pictures.

## When to Use

- After every change to the model's code, also "only a refactor" and "only a button". The faults that reached the live site were side effects of a change to something else.
- While making it faster: a speed-up counts only when the picture stays the same.
- When the user says that something looks weaker, different or heavy: compare with the version he liked (`--approved <commit>`), and the report shows where the difference is.
- Before an upload, with the tests.

## Steps

### 1. What was supposed to change
Write down what is supposed to change, in his words. If the change is already made, by him or by an earlier session, read `git diff` against the approved version first and hold every changed line against those words. A line that nobody mentioned is a finding, even before any picture.

Then translate the words into parts. That is the `--expect` list:

| He asked to change | `--expect` |
|---|---|
| the golden egg, the crowns, the torus ... | `egg`, `crowns`, `torus`, `vortex`, `aura`, `meridians`, `creator`, `blessing`, `grid` |
| the figure | `figure:skin`, `figure:gold` or `figure:glass`: only the look he named may change. Plain `figure` lets all three change (its shape, for example) |
| one layer (its colour, its look) | `walls:yechida` (more than one: `walls:chaya+goral`). The other layers and all grid lines stay strict. Plain `walls` lets every layer change, so use it only when he asked for all of them |
| buttons, names, texts, and the colour beside a name | `panel`. The colour of a layer also colours its name, so it needs `walls:<layer>,panel` |
| nothing visible | nothing |

Name the narrowest part that covers his words. What you name is allowed to change, so a side effect inside it is not caught.

Decide this before you look at results; adding a part afterwards to make a failure go away defeats the purpose.

"A little" and "gently" are for him to judge, but the first choice is yours: make two or three strengths, look at them side by side and take the one that is seen without shouting.

```bash
node <skill>/scripts/sheet.cjs --view figure:0,body --names "היום,עדין,בינוני,חזק" --out <folder>/tones.jpg approved.html v1.html v2.html v3.html
```

### 2. Run the guardian
From the root of the repository, on the branch with the sources:

```bash
node <skill>/scripts/guard.cjs --out <a folder of its own>
```

It builds `src/app.html` in a separate folder and compares it with the live site (`origin/main`, which it fetches and never changes), the last version the user approved. It takes six to eight minutes: two or three for the rules and the pictures, the rest for the speed. Run it in the background, and run nothing heavy beside it, because the last step measures speed. Any exit code but 0 is an answer, not a crash, even if the shell calls it "failed". The pictures of the approved version are remembered in the temporary folder (`soul-guard-memory`), so the next run is faster.

| You want | Add |
|---|---|
| a change he asked for | `--expect figure:skin` or `--expect egg,meridians` |
| another approved version | `--approved <branch, commit or file>` |
| a built file | `--new <file>` |
| a quick look while working | `--steps rules,pictures` |
| also the quick test suites | `--steps rules,pictures,weight,tests` |
| everything, before an upload | `--steps rules,pictures,weight,tests --full` (half an hour or more) |

### 3. Read the answer

| Exit code | Meaning | What to do |
|---|---|---|
| 0 | everything is kept | go on |
| 1 | a rule is broken | do not show it as finished and do not upload. Your own change: fix it and run again. His own edit: leave his file alone, repair a copy, check the copy, and ask him which one he wants |
| 2 | something changed, there is more to draw, it is heavier, or the change he asked for cannot be seen | show him before and after, and let him decide |
| 3 | the check did not work, or a part of it was not checked (the report says which) | repair that first. It is not a pass |

If the only finding is that the change he asked for cannot be seen, first look for it yourself from a place where it should show (another distance, the layer selected, a button on). A change that shows nowhere was probably not built in.

Then open the pictures yourself: `before-after.jpg` (up to four of the changes, ready to send), `pics/big_*` for what changed, and `*_map.png` (green got stronger, red got weaker, blue kept its light and changed its hue). Numbers say how much; only looking says whether it is ugly. When a part got neither weaker, stronger nor displaced and only a trace of it differs, the answer is 2 and not 1: look, and let him decide.

When a rule is broken, `references/rules.md` has for every rule what he asked for, what broke it before and where in the code it lives. Read the part of the broken rule before fixing.

Do not loosen a limit in the scripts to make a version pass. If a limit is really wrong, say so to the user with the picture, and change it in a commit of its own.

### 4. If it is heavier, or he says it is not smooth

```bash
node <skill>/scripts/layers.cjs [built file] [views]
```

shows what every layer costs where the model opens, in "הכל ביחד" and near the body (without a file: the live site). The heavy layer is a different one in each, so answer for the view in which he feels it. Read `references/speed.md` first: the known costs, what was tried and dropped, and how not to fool yourself with noise.

- **He asks what is heavy, or what can be done:** measure and answer. A trial belongs in a copy, and his files stay as they are.
- **You make something faster:** work on the most expensive part, with better code and the same picture, and prove it with the guardian. Fewer details, lower sharpness, fewer points or a light view for weak devices are not options here: he refused all of them.
- **No gain can be shown here:** say exactly that. This machine draws without a graphics card. Its times compare versions; they do not say how smooth the model is on his device. Let his device answer:

```bash
node <skill>/scripts/device-test.cjs approved.html new.html smooth.html
```

writes one page. He opens it where the model feels heavy, presses a button, waits half a minute and sends a screenshot. On a phone a file is hard to open, so offer to put it on a private page.

### 5. Tell the user
In Hebrew, short, without file names or numbers he did not ask for. First the verdict, then the pictures, then one question if there is something to decide:

> בדקתי את הגרסה החדשה מול האתר החי.
> **נשמר:** הטורוס, הוורטקס, קווי הרשת, הגוף, וכל הכפתורים.
> **השתנה:** רק הדמות, כמו שביקשת. (תמונות לפני ואחרי)
> **משקל:** אין הבדל שאפשר להוכיח.
> **לא נבדק:** חלקות במכשיר אמיתי.
>
> להעלות לאתר?

Send `before-after.jpg` with the message, and `report.html` for whoever wants every view. If the views it chose do not show his change well, make a better one with `sheet.cjs`. If the guardian caught a fault and you fixed it, say so in one sentence; he should know what almost happened.

### 6. Before and after an upload
- Upload only after he approved this version in words. Approval of an idea or of an earlier picture is not approval of the upload.
- Before: the full run (`--full`) on the version that will go up, not on one that still has a broken rule. Exit code 0, or 2 with only changes he approved.
- Upload exactly the file that was checked: the guardian prints its `sha256`, and says when `app/index.html` in the folder was not built from the same source.
- After: the site must serve that same file (`curl -s <site> | sha256sum`). From then on this is the approved version, and the guardian compares with it by itself.

### 7. When he makes a new decision
A new "do not change this" belongs in three places, or it is forgotten: `HANDOFF.md` (the section with his decisions), `references/rules.md` here, and a check, as a part or view in `scripts/page.cjs` or a test in `tests/ui/`. Then prove the check: break the rule on purpose in a copy, and see that it is caught.

## Gotchas

- A part can look strong alone and be lost behind the layers. That is how the torus went from 100% to 55% without anybody seeing it. So torus and vortex are also measured by the light they add over everything else.
- Compare with the approved version, not with your own previous attempt. Small steps, each "almost the same", add up.
- "All tests pass" says that buttons and structures work. It does not say that the picture is the same.
- A single speed run proves nothing: the same picture can take half as long again a moment later. The script draws the versions in turns, measures a second copy of the approved version as well, and counts a difference only when a second measurement shows it too. It sees differences from about 7%; tell the user nothing about smaller ones.
- Never call the long function of the body (`bodyD`, `sdfW`) from a second place in the shader. The picture stays the same, and on some devices the graphics card gives up and the site goes down. It happened once.
- Every rule was tested by breaking it on purpose, and so was the guardian. A check that has never failed is not known to work.
- If the script says a part "was not found", a name in `window.__soul` changed. Repair the name; do not skip the part.
