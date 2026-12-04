
import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    collection,
    getDocs,
    doc,
    getDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const volunteerList = document.getElementById("volunteerList");

onAuthStateChanged(auth, async function(user) {

    if (!user) {
        window.location.href = "login.html";
        return;
    }

    try {
        const adminRef = doc(db, "admins", user.uid);
        const adminSnap = await getDoc(adminRef);

        if (!adminSnap.exists() || adminSnap.data().role !== "admin") {
            window.location.href = "user.html";
            return;
        }

        const snapshot = await getDocs(
            collection(db, "users", user.uid, "volunteers")
        );

        const table = document.createElement("table");

        const header = document.createElement("tr");

        ["Volunteer Name", "Phone Number"].forEach(function(item) {
            const th = document.createElement("th");
            th.textContent = item;
            header.appendChild(th);
        });

        table.appendChild(header);

        snapshot.forEach(function(docSnap) {
            const data = docSnap.data();
            const row = document.createElement("tr");

            [data.name || "", data.phone || ""].forEach(function(value) {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            table.appendChild(row);
        });

        volunteerList.replaceChildren(table);

        if (snapshot.empty) {
            volunteerList.textContent = "No volunteers registered yet.";
        }

    } catch (error) {
        console.error(error);
        volunteerList.textContent =
            "Unable to load volunteers. Please try again.";
    }
});
