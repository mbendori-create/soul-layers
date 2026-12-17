# בדיקות

כל הבדיקות רצות ב-Chromium דרך Playwright (`npm i playwright`). המודל כבד, ובמחשב בלי כרטיס גרפי כל פריים לוקח עד כמה שניות, ולכן הבדיקות מחכות עד שמסך הטעינה נעלם.

הריצו את הפקודות משורש הענף, אחרי `python3 src/build.py vendor`.

## `ui/`: הממשק

- `err.js`: טוען את המודל ומדפיס שגיאות. גודל המסך נקבע ב-`VW`, ו-`MOBILE=1` מדמה טלפון.

```bash
VW='{"width":390,"height":844}' MOBILE=1 node tests/ui/err.js
```

- `t5.js`: מריץ רצף פעולות מקובץ JSON, כמו הקשה, גרירה ומקש, ומצלם מסכים לתיקייה `tests/ui/out/`. התיעוד של הפעולות נמצא בראש הקובץ.

## `pwa/`: אפליקציה ועבודה בלי אינטרנט

- `live_test.js <url> <תיקייה>`: בודק טעינה בטלפון, שאפשר להתקין, את ה-service worker, פתיחה בלי אינטרנט וטעינה במחשב.
- `pwa_test.js <url> [url]`: בודק את ה-manifest, אם אפשר להתקין, ואת ה-service worker.
- `dl_check.js <url> <קובץ>`: בודק שכפתור ההורדה שומר את הקובץ השלם.

כדי לבדוק את האתר לפני העלאה, מגישים את התיקייה `app/` תחת הנתיב `/soul-layers/`, כמו באתר:

```bash
mkdir -p /tmp/site && ln -sfn "$PWD/app" /tmp/site/soul-layers
```

```bash
python3 -m http.server 8766 --directory /tmp/site
```

ובחלון אחר:

```bash
node tests/pwa/live_test.js http://localhost:8766/soul-layers/ /tmp
```

## `update/`: עדכוני גרסה

`server.js` מדמה את האתר: דף קטן עם מספר גרסה, ואפשר להחליף ביניהם בזמן הבדיקה. `run.js` מריץ רצפים של ביקורים ועדכונים ובודק שכל פתיחה מציגה את הגרסה הנכונה.

| רצף | מה הוא בודק |
|---|---|
| `C` | פתיחות רגילות ממסך הבית |
| `A` | ביקור אחד מקישור של פייסבוק (`?fbclid=`), ואחריו פתיחות רגילות |
| `B` | תמיד אותו קישור עם תג (`?utm_source=`) |
| `D` | מעבר מה-`sw.js` הישן (`sw_old.js`, שנתקע על גרסה ישנה) לחדש |
| `E` | פתיחה בלי אינטרנט, עם תג ובלי |

```bash
PORT=18802 node tests/update/server.js &
```

```bash
node tests/update/run.js 18802 A /tmp/prof_A
```

`server_off.js` עם `run_off.js` בודקים שאפליקציה מותקנת ממשיכה להיפתח כשהאתר כבוי, ומתעדכנת כשהוא חוזר.
