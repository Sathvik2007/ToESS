// Import the functions you need from the SDKs you need
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
    apiKey: "AIzaSyCvfhBKzORuH2-LdbSsI7lCelweZSc63is",
    authDomain: "toess-journal.firebaseapp.com",
    projectId: "toess-journal",
    storageBucket: "toess-journal.firebasestorage.app",
    messagingSenderId: "50385702993",
    appId: "1:50385702993:web:02a91906a76ce163a22870",
    measurementId: "G-02RLPQYHJ1"
  };

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app);

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);

// Initialize Firebase Storage and get a reference to the service
export const storage = getStorage(app);

export default app;

