import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
const firebaseConfig = {
    apiKey: "AIzaSyAV-bimpXd8SoA78lUAqAj-zZ5avTe-spw",
    authDomain: "helping-hands-ngo-3603d.firebaseapp.com",
    projectId: "helping-hands-ngo-3603d",
    storageBucket: "helping-hands-ngo-3603d.firebasestorage.app",
    messagingSenderId: "847615716165",
    appId: "1:847615716165:web:c43ec3c82841737e6bac2c"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db };