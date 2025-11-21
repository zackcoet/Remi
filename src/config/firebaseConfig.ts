import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { initializeAuth, getReactNativePersistence } from "firebase/auth";
import { getStorage } from "firebase/storage";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  EXPO_PUBLIC_FIREBASE_API_KEY,
  EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  EXPO_PUBLIC_FIREBASE_APP_ID,
  EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
} from "@env";

const firebaseConfig = {
  apiKey: EXPO_PUBLIC_FIREBASE_API_KEY?.trim() || "AIzaSyAu-ekgCgKLm4irmQ1-Mm7oTL6KaK1AcCM",
  authDomain: EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() || "remi-1dc53.firebaseapp.com",
  projectId: EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim() || "remi-1dc53",
  storageBucket: EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() || "remi-1dc53.firebasestorage.app",
  messagingSenderId: EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() || "635413979249",
  appId: EXPO_PUBLIC_FIREBASE_APP_ID?.trim() || "1:635413979249:web:96b8ef15fc0103ea05bbd0",
  measurementId: EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID?.trim() || "G-DQ9HBRHGRH"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});
export const storage = getStorage(app);
export default app;
