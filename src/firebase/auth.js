// Firebase Authentication is intentionally isolated from the public site.
// Import this module only from administrator routes so public pages do not
// initialize the Firebase Auth iframe or load its supporting Google APIs.
import { getAuth } from "firebase/auth";
import { app } from "./config";

export const auth = getAuth(app);
