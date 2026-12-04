
import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    collection,
    getDocs,
    addDoc,
    serverTimestamp,
    doc,
    getDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const volunteerList = document.getElementById("volunteerList");
const volunteerForm = document.getElementById("volunteerForm");

async function loadVolunteers(user) {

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

    volunteerList.replaceChildren();

    if (snapshot.empty) {
        volunteerList.textContent = "No volunteers registered yet.";
    } else {
        volunteerList.appendChild(table);
    }
}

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

        await loadVolunteers(user);

        volunteerForm.addEventListener("submit", async function(event) {

            event.preventDefault();

            const name = document.getElementById("volunteerName").value.trim();
            const phone = document.getElementById("volunteerPhone").value.trim();

            try {
                await addDoc(
                    collection(db, "users", user.uid, "volunteers"),
                    {
                        name: name,
                        phone: phone,
                        createdAt: serverTimestamp()
                    }
                );

                volunteerForm.reset();
                await loadVolunteers(user);

                alert("Volunteer added successfully!");

            } catch(error) {
                alert("Error: " + error.message);
            }
        });

    } catch(error) {
        console.error(error);
        volunteerList.textContent = "Unable to load volunteers.";
    }
});
