import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBXvk_j_vUin81iq_2KhVfMFUKnW1MnPLE",
  authDomain: "chatapp-6bccd.firebaseapp.com",
  projectId: "chatapp-6bccd",
  storageBucket: "chatapp-6bccd.firebasestorage.app",
  messagingSenderId: "841549961766",
  appId: "1:841549961766:web:2694c37018230043d6a4e7",
  measurementId: "G-NL0FYCVWG2",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app);

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);

export default app;
