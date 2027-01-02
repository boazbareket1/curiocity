# חיבור Curiocity

## Firebase (מסלול Spark החינמי, בלי אמצעי תשלום)

1. ב-console.firebase.google.com: יצירת פרויקט בשם `curiocity`. אין צורך ב-Google Analytics.
2. Authentication ← Sign-in method ← הפעלת Anonymous.
3. Authentication ← Settings ← Authorized domains ← הוספת `boazbareket1.github.io`.
4. Realtime Database ← Create Database ← אזור Belgium ← Start in locked mode.
5. בלשונית Rules: להחליף את הכול בתוכן `firebase/database.rules.json`, ואז Publish.
6. Project settings ← Your apps ← אפליקציית Web: להעתיק את `firebaseConfig` אל `js/config.js`. לוודא שיש בו `databaseURL`.

הערכים ב-`firebaseConfig` מזהים את הפרויקט ואינם סיסמה. ההגנה היא בכללים.

## עדכון לגרסה 0.3: בתים אישיים

1. Realtime Database ← Rules: להחליף הכול בתוכן המעודכן של `firebase/database.rules.json`, ואז Publish.
2. Authentication ← Sign-in method ← Add new provider ← Google ← Enable, לבחור מייל תמיכה, Save.
3. Authentication ← Settings ← Authorized domains: להוסיף `boazbareket1.github.io`. בלי זה חלון Google לא ייפתח.

עד שלב 1 הכפר ממשיך לעבוד והבתים סגורים. עד שלבים 2 ו-3 הבית נשמר רק בדפדפן שבו נבחר.

## עדכון לגרסה 0.15: לוח המודעות

1. ב-`firebase/database.rules.json` המילה `KEEPER_EMAIL` מופיעה פעמיים. מחליפים אותה במייל של חשבון Google של מנהל הכפר, רק בעותק שמדביקים ולא במאגר הציבורי.
2. Realtime Database ← Rules: להחליף הכול בעותק הזה, ואז Publish. יש לחזור על ההחלפה בכל פרסום כללים.
3. הכניסה עם Google צריכה להיות פעילה, כמו בעדכון 0.3.
4. בכפר: לוח המודעות ← הצעות לשיפור הכפר ← כניסה למנהל הכפר.

ההצעות נשמרות ב-`worlds/live/suggestions`, וגם בלשונית Data רואים אותן. עד פרסום הכללים הלוחות סגורים ושאר הכפר עובד כרגיל.

## בדיקת קול ראשונה

1. שני טלפונים, אחד ברשת אלחוטית ואחד ברשת סלולרית. מומלץ עם אוזניות.
2. לפתוח בית, ללחוץ "להזמין" ולשלוח את הקישור.
3. לפתוח מיקרופון בשניהם ולהתקרב.
4. הכפתור עם מספר האנשים מציג לכל אחד אם הקול מחובר ואם הוא נשמע.
5. אם מופיע "אין חיבור קול ברשת הזאת", הרשת חוסמת חיבור ישיר. לרשום איזו רשת זו.

## מגבלות ידועות בגרסה 0.3

- עד עשרה אנשים בחדר בקול.
- מי שמחזיק בקישור יכול להיכנס. אפשר להוציא אדם, אך הוא יוכל לחזור מדפדפן אחר. במקרה כזה פותחים בית חדש.
- הבעלות על הבית שמורה בדפדפן שפתח אותו. ניקוי נתוני הדפדפן מאבד אותה אם לא חיברתם חשבון Google.
- בחיבור ישיר, הדפדפנים של המשתתפים נחשפים זה לכתובת הרשת של זה.
