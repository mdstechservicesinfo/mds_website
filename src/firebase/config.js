import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBxpFtHU-d4OLr4N-ewXicRPVDXRRYC4aY",
  authDomain: "mdstechservices-ph.firebaseapp.com",
  projectId: "mdstechservices-ph",
  storageBucket: "mdstechservices-ph.firebasestorage.app",
  messagingSenderId: "821432444079",
  appId: "1:821432444079:web:9461dc6e4789522d50205a"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
