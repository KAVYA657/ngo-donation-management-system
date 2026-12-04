import { db } from "./firebase.js";

import {
    collection,
    addDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const contactForm = document.getElementById("contactForm");

contactForm.addEventListener("submit", async function(event) {
    event.preventDefault();
alert("Button clicked!");
    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const subject = document.getElementById("subject").value.trim();
    const message = document.getElementById("message").value.trim();
alert("All form fields loaded!");
    try {
      alert("Connecting to Firebase...");
      
        await addDoc(collection(db, "messages"), {
            name: name,
            email: email,
            subject: subject,
            message: message,
            createdAt: serverTimestamp()
        });

        alert("Your message has been sent successfully!");
        contactForm.reset();

    } catch (error) {
        console.error(error);
        alert("Error: " + error.message);
    }
});