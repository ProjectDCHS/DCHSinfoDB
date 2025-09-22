// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";

// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBbcbUUsUPnz2Z3M5cGe47M8hLocosVchI",
  authDomain: "dchsinfo-322ed.firebaseapp.com",
  projectId: "dchsinfo-322ed",
  storageBucket: "dchsinfo-322ed.firebasestorage.app",
  messagingSenderId: "570899747581",
  appId: "1:570899747581:web:d98edcec6cf79729aaa494",
  measurementId: "G-32BY87D9CL"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const analytics = getAnalytics(app);

export {
  app,
  auth,
  db,
  analytics
};