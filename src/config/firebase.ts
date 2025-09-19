import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { getStorage } from 'firebase/storage';

// Firebase configuration for Government of Jharkhand Municipal Services
// Replace with your actual Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyAdiRTv5WCtTR8RrLUO4ybPNYdGdFMjNmY",
  authDomain: "civic-e7530.firebaseapp.com",
  projectId: "civic-e7530",
  // Fixed: Use correct Firebase Storage bucket domain to enable HTTPS download URLs
  storageBucket: "civic-e7530.appspot.com",
  messagingSenderId: "605889569123",
  appId: "1:605889569123:web:d512240288baa71cf97356",
  measurementId: "G-YXY6T61V5K"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);

export default app;
