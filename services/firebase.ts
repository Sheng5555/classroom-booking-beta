import * as firebaseApp from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

// TODO: Replace the following config with your actual Firebase project configuration
// You can find this in Firebase Console -> Project Settings -> General -> Your apps
const firebaseConfig = {
  apiKey: "AIzaSyCrDd9FpyrIO-mVzMwD3fWdYLoBgqs_5Dk",
  authDomain: "classroom-booking-e06e6.firebaseapp.com",
  projectId: "classroom-booking-e06e6",
  storageBucket: "classroom-booking-e06e6.firebasestorage.app",
  messagingSenderId: "1385817150",
  appId: "1:1385817150:web:b2b890c8e721c3468add6f",
  measurementId: "G-ZX85KHS05J"
};

// Initialize Firebase
const app = firebaseApp.initializeApp(firebaseConfig);

// Initialize Cloud Firestore and export it
export const db = getFirestore(app);