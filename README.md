# רבדי הנשמה · קבצי המקור

הענף הזה שומר את קבצי המקור של המודל. האתר עצמו מוגש מהענף `main`, והענף הזה לא משפיע עליו.

## מה יש כאן

| תיקייה | מה יש בה |
|---|---|
| `src/app.html` | קוד המודל: התוכן, העיצוב והתלת-ממד |
| `src/build.py` | בונה מ-`app.html` את הקבצים הסופיים |
| `app/` | קובצי האפליקציה לאתר: `sw.js` לעבודה בלי אינטרנט, `manifest.webmanifest` והאייקונים |
| `vendor/` | three.js r147 והגופנים Assistant ו-Frank Ruhl Libre, עם הרישיונות שלהם |
| `tools/apply_icon.py` | כותב את אייקוני האפליקציה מלוגו הוורטקס שב-`tools/icon/` (צריך Pillow) |
| `tools/make_icon.py` | האייקון הקודם (ביצת הרבדים), לשמירה |
| `tests/` | בדיקות אוטומטיות בדפדפן (Playwright), ראו `tests/README.md` |
| `docs/` | לתיעוד בלבד: דוח הדירוג של גרסה ישנה, ואפיון התצוגה בטלפון. מה שפתוח היום כתוב ב-`HANDOFF.md` |
| `ref/damage-forms/` | החומר המקורי של 36 צורות הפגיעה ושל יסודות הבריאה, והתוכנית שלפיה נבנו הצורות |

## בנייה

```bash
python3 src/build.py vendor
```

הפקודה יוצרת שלושה קבצים:
- `soul_architecture_360_pro.html`: קובץ אחד שלם עם הכול בפנים. זה הקובץ לארטיפקט ולהורדה.
- `app/index.html`: אותו מודל לאתר. הוא מוסיף קישורים לקבצים שליד הדף: `manifest.webmanifest` ו-`apple-touch-icon.png`.
- `index.html` בתיקייה הראשית: עותק של הקובץ הראשון. לאתר מעתיקים רק את `app/index.html`.

## עדכון האתר

1. בונים כמו למעלה.
2. מעתיקים את `app/index.html` אל `index.html` שבתיקייה הראשית של הענף `main`. אם השתנו גם `sw.js`, `manifest.webmanifest` או אייקונים, מעתיקים גם אותם.
3. עושים commit ו-push ל-`main`.

מי שהתקין את האפליקציה מקבל את הגרסה החדשה מהפתיחה השנייה אחרי העדכון. כשמשנים את הלוגיקה של `sw.js`, מעלים את מספר הגרסה ב-`CACHE` (למשל מ-`soul-layers-v5` ל-`soul-layers-v6`).

## רישיונות של רכיבים חיצוניים

- three.js: רישיון MIT, `vendor/three/package/LICENSE`.
- הגופנים Assistant ו-Frank Ruhl Libre: רישיון SIL Open Font License, `vendor/fonts/*/LICENSE`.
