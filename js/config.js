// הגדרות העולם. זה הקובץ היחיד שצריך לערוך כדי לחבר את Firebase.
// הערכים האלה מזהים את הפרויקט ואינם סודיים; ההגנה נמצאת בכללים שב-firebase/database.rules.json
export const firebaseConfig = {
  apiKey: 'AIzaSyAbaxzjtb5DizpfELeSx_2te52EOF2Oozg',
  authDomain: 'curiocity-7084a.firebaseapp.com',
  databaseURL: 'https://curiocity-7084a-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'curiocity-7084a',
  storageBucket: 'curiocity-7084a.firebasestorage.app',
  messagingSenderId: '624323552430',
  appId: '1:624323552430:web:670f79cb87d072cd1a793f'
};

export const VERSION = '0.10.0';
export const FIREBASE_SDK = '13.5.1';

export const voice = {
  near: 130,        // עד המרחק הזה שומעים במלוא העוצמה
  far: 480,         // מעבר לו לא שומעים
  maxPeers: 9,      // חיבור ישיר בין דפדפנים מתאים לקבוצה קטנה
  iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }]
};

// ?env=dev פותח עולם ניסיון נפרד, בלי לגעת בנתונים החיים
export const env = new URLSearchParams(location.search).get('env') === 'dev' ? 'dev' : 'live';
