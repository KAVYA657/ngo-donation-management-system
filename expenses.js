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

const expenseList = document.getElementById("expenseList");
const expenseForm = document.getElementById("expenseForm");
const totalExpenses = document.getElementById("totalExpenses");

async function loadExpenses(user) {
    const snapshot = await getDocs(
        collection(db, "users", user.uid, "expenses")
    );

    let total = 0;

    const table = document.createElement("table");
    const header = document.createElement("tr");

    ["Expense Description", "Amount (₹)"].forEach(function(item) {
        const th = document.createElement("th");
        th.textContent = item;
        header.appendChild(th);
    });

    table.appendChild(header);

    snapshot.forEach(function(docSnap) {
        const data = docSnap.data();
        const amount = Number(data.amount || 0);
        total += amount;

        const row = document.createElement("tr");

        [data.name || "", amount].forEach(function(value) {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        table.appendChild(row);
    });

    totalExpenses.textContent = "Total Expenses: ₹" + total;

    expenseList.replaceChildren();

    if (snapshot.empty) {
        expenseList.textContent = "No expenses recorded yet.";
    } else {
        expenseList.appendChild(table);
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

        await loadExpenses(user);

        expenseForm.addEventListener("submit", async function(event) {
            event.preventDefault();

            const name = document.getElementById("expenseName").value.trim();
            const amount = Number(document.getElementById("expenseAmount").value);

            if (!name || amount <= 0) {
                alert("Enter a valid expense.");
                return;
            }

            try {
                await addDoc(
                    collection(db, "users", user.uid, "expenses"),
                    {
                        name: name,
                        amount: amount,
                        createdAt: serverTimestamp()
                    }
                );

                expenseForm.reset();
                await loadExpenses(user);

                alert("Expense added successfully!");

            } catch(error) {
                alert("Error: " + error.message);
            }
        });

    } catch(error) {
        console.error(error);
        expenseList.textContent = "Unable to load expenses.";
    }
});