import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyAu-ekgCgKLm4irmQ1-Mm7oTL6KaK1AcCM",
  authDomain: "remi-1dc53.firebaseapp.com",
  projectId: "remi-1dc53",
  storageBucket: "remi-1dc53.firebasestorage.app",
  messagingSenderId: "635413979249",
  appId: "1:635413979249:web:96b8ef15fc0103ea05bbd0",
  measurementId: "G-DQ9HBRHGRH"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
export default app;
