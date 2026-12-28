# חיבור Curiocity

## Firebase (מסלול Spark החינמי, בלי אמצעי תשלום)

1. ב-console.firebase.google.com: יצירת פרויקט בשם `curiocity`. אין צורך ב-Google Analytics.
2. Authentication ← Sign-in method ← הפעלת Anonymous.
3. Authentication ← Settings ← Authorized domains ← הוספת `boazbareket1.github.io`.
4. Realtime Database ← Create Database ← אזור Belgium ← Start in locked mode.
5. בלשונית Rules: להחליף את הכול בתוכן `firebase/database.rules.json`, ואז Publish.
6. Project settings ← Your apps ← אפליקציית Web: להעתיק את `firebaseConfig` אל `js/config.js`. לוודא שיש בו `databaseURL`.

הערכים ב-`firebaseConfig` מזהים את הפרויקט ואינם סיסמה. ההגנה היא בכללים.

## בדיקת קול ראשונה

1. שני טלפונים, אחד ברשת אלחוטית ואחד ברשת סלולרית. מומלץ עם אוזניות.
2. לפתוח בית, ללחוץ "להזמין" ולשלוח את הקישור.
3. לפתוח מיקרופון בשניהם ולהתקרב.
4. הכפתור עם מספר האנשים מציג לכל אחד אם הקול מחובר ואם הוא נשמע.
5. אם מופיע "אין חיבור קול ברשת הזאת", הרשת חוסמת חיבור ישיר. לרשום איזו רשת זו.

## מגבלות ידועות בגרסה 0.1

- עד שמונה אנשים בחדר בקול.
- מי שמחזיק בקישור יכול להיכנס. אפשר להוציא אדם, אך הוא יוכל לחזור מדפדפן אחר. במקרה כזה פותחים בית חדש.
- הבעלות על הבית שמורה בדפדפן שפתח אותו. ניקוי נתוני הדפדפן מאבד אותה עד שתתווסף הרשמה בשלב 2.
- בחיבור ישיר, הדפדפנים של המשתתפים נחשפים זה לכתובת הרשת של זה.
