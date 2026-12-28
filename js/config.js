// הגדרות העולם. זה הקובץ היחיד שצריך לערוך כדי לחבר את Firebase.
// הערכים האלה מזהים את הפרויקט ואינם סודיים; ההגנה נמצאת בכללים שב-firebase/database.rules.json
export const firebaseConfig = null;
/* דוגמה:
export const firebaseConfig = {
  apiKey: '...', authDomain: '...', databaseURL: 'https://....firebasedatabase.app',
  projectId: '...', appId: '...'
};
*/

export const VERSION = '0.1.0';
export const FIREBASE_SDK = '13.5.1';

export const voice = {
  near: 150,        // עד המרחק הזה שומעים במלוא העוצמה
  far: 520,         // מעבר לו לא שומעים
  maxPeers: 7,      // חיבור ישיר בין דפדפנים מתאים לקבוצה קטנה
  iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }]
};

// ?env=dev פותח עולם ניסיון נפרד, בלי לגעת בנתונים החיים
export const env = new URLSearchParams(location.search).get('env') === 'dev' ? 'dev' : 'live';
