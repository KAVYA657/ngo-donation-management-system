import { db, auth } from "./firebase.js";

import {
    collection,
    collectionGroup,
    addDoc,
    getDocs
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
// Load saved records
let donations = JSON.parse(localStorage.getItem("donations")) || [];
let inventory = JSON.parse(localStorage.getItem("inventory")) || [];
let volunteers = JSON.parse(localStorage.getItem("volunteers")) || [];
let expenses = JSON.parse(localStorage.getItem("expenses")) || [];
let totalUserDonations = 0;
// Get HTML elements
const volunteerForm = document.getElementById("volunteerForm");
const inventoryList = document.getElementById("inventoryList");
const volunteerList = document.getElementById("volunteerList");
const expenseForm = document.getElementById("expenseForm");
const expenseList = document.getElementById("expenseList");
// Save and display all records

function displayRecords() {
    inventoryList.innerHTML = "";
    volunteerList.innerHTML = "";

    inventory.forEach(function(item) {
        const record = document.createElement("p");
        record.textContent = item.name + " - Quantity: " + item.quantity;
        inventoryList.appendChild(record);
    });

    volunteers.forEach(function(v) {
        const record = document.createElement("p");
        record.textContent = v.name + " - Phone: " + v.phone;
        volunteerList.appendChild(record);
    });

    document.getElementById("dashboardInventory").textContent =
        inventory.length;

    document.getElementById("dashboardVolunteers").textContent =
        volunteers.length;

    const totalItems = inventory.reduce(function(sum, item) {
        return sum + item.quantity;
    }, 0);

    document.getElementById("reportInventory").textContent =
        totalItems + " items";

    document.getElementById("reportVolunteers").textContent =
        volunteers.length + " volunteers";

    localStorage.setItem("inventory", JSON.stringify(inventory));
    localStorage.setItem("volunteers", JSON.stringify(volunteers));
}
// Register volunteer
volunteerForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const name = document.getElementById("volunteerName").value.trim();
    const phone = document.getElementById("volunteerPhone").value.trim();

    if (name === "" || phone === "") return;

    try {
        if (!auth.currentUser) {
            alert("Please login first!");
            return;
        }

        await addDoc(
            collection(db, "users", auth.currentUser.uid, "volunteers"),
            {
                name: name,
                phone: phone,
                createdAt: new Date()
            }
        );

        volunteers.push({ name: name, phone: phone });

        volunteerForm.reset();
        displayRecords();

        alert("Volunteer saved successfully!");

    } catch (error) {
        alert("Error saving volunteer: " + error.message);
    }
});

// Display saved records when page opens
displayRecords();
// Expense Management
function displayExpenses() {
    expenseList.innerHTML = "";

    let totalExpense = 0;

    expenses.forEach(function(expense) {
        const record = document.createElement("p");

        record.textContent =
            expense.name + " - ₹" + expense.amount;

        expenseList.appendChild(record);

        totalExpense += expense.amount;
    });
    const totalDonation = totalUserDonations;
    document.getElementById("totalExpenses").textContent =
        "Total Expenses: ₹" + totalExpense;

    document.getElementById("remainingBalance").textContent =
        "Remaining Balance: ₹" + (totalDonation - totalExpense);
  document.getElementById("reportExpenses").textContent =
    "₹" + totalExpense;

document.getElementById("reportBalance").textContent =
    "₹" + (totalDonation - totalExpense);

    localStorage.setItem("expenses", JSON.stringify(expenses));
}

// Add expense
expenseForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const name = document.getElementById("expenseName").value.trim();
    const amount = Number(document.getElementById("expenseAmount").value);

    if (name === "" || amount <= 0) return;

    try {
        if (!auth.currentUser) {
            alert("Please login first!");
            return;
        }

        await addDoc(
            collection(db, "users", auth.currentUser.uid, "expenses"),
            {
                name: name,
                amount: amount,
                createdAt: new Date()
            }
        );

        expenses.push({ name: name, amount: amount });

        expenseForm.reset();
        displayExpenses();

        alert("Expense saved successfully!");

    } catch (error) {
        alert("Error saving expense: " + error.message);
    }
});
displayExpenses();


async function loadUserDonations() {

    try {
        const moneySnapshot = await getDocs(
            collectionGroup(db, "donations")
        );
        const itemSnapshot = await getDocs(
            collectionGroup(db, "itemDonations")
        );
      totalUserDonations = 0;
moneySnapshot.forEach(function(docSnap) {
    const data = docSnap.data();
    totalUserDonations += Number(data.amount || 0);
});
displayExpenses();
document.getElementById("dashboardDonations").textContent =
    "₹" + totalUserDonations;

document.getElementById("totalAmount").textContent =
    "Total User Money Donations: ₹" + totalUserDonations;

document.getElementById("reportDonations").textContent =
    "₹" + totalUserDonations;
        function createTable(containerId, headings, rows) {

            const container = document.getElementById(containerId);
            const table = document.createElement("table");

            table.border = "1";
            table.cellPadding = "8";

            const headerRow = document.createElement("tr");

            headings.forEach(function(heading) {
                const th = document.createElement("th");
                th.textContent = heading;
                headerRow.appendChild(th);
            });

            table.appendChild(headerRow);

            rows.forEach(function(row) {
                const tr = document.createElement("tr");

                row.forEach(function(value) {
                    const td = document.createElement("td");
                    td.textContent = String(value ?? "");
                    tr.appendChild(td);
                });

                table.appendChild(tr);
            });

            container.replaceChildren(table);
        }

        function getDate(data) {
            if (data.createdAt?.toDate) {
                return data.createdAt.toDate().toLocaleDateString();
            }
            return "Not available";
        }

        const moneyRows = [];

        moneySnapshot.forEach(function(docSnap) {
            const d = docSnap.data();

            moneyRows.push([
                d.name || "",
                d.address || "",
                d.email || "",
                "₹" + (d.amount || 0),
                getDate(d)
            ]);
        });

        createTable(
            "userDonationTable",
            ["Name", "Address", "Email", "Amount", "Date"],
            moneyRows
        );

        const itemRows = [];

        itemSnapshot.forEach(function(docSnap) {
            const d = docSnap.data();

            itemRows.push([
                d.name || "",
                d.address || "",
                d.email || "",
                d.itemName || "",
                d.quantity || 0,
                getDate(d)
            ]);
        });

        createTable(
            "userItemTable",
            ["Name", "Address", "Email", "Item", "Quantity", "Date"],
            itemRows
        );
// Display donated items as available resources
const resourceTotals = {};

itemSnapshot.forEach(function(docSnap) {
    const d = docSnap.data();
    const itemName = d.itemName || "Unknown Item";
    const quantity = Number(d.quantity || 0);

    resourceTotals[itemName] =
        (resourceTotals[itemName] || 0) + quantity;
});

const inventoryList = document.getElementById("inventoryList");
inventoryList.innerHTML = "";

let totalItems = 0;

Object.entries(resourceTotals).forEach(function(entry) {
    const record = document.createElement("p");
    record.textContent = entry[0] + " - Quantity: " + entry[1];
    inventoryList.appendChild(record);
    totalItems += entry[1];
});

document.getElementById("reportInventory").textContent =
    totalItems + " items";

document.getElementById("dashboardInventory").textContent =
    totalItems;
    } catch (error) {
        alert("Unable to load donations: " + error.message);
    }
}

onAuthStateChanged(auth, function(user) {
    if (user) {
        loadUserDonations();
    }
});
window.downloadMoneyPDF = function() {
    const table = document.querySelector("#userDonationTable table");

    if (!table || table.rows.length <= 1) {
        alert("No donation records available!");
        return;
    }

    const printWindow = window.open("", "_self");

    printWindow.document.write(`
        <html>
        <head>
            <title>Money Donation Records</title>
            <style>
                body { font-family: Arial; padding: 20px; }
                h2 { text-align: center; }
                table { width: 100%; border-collapse: collapse; }
                th, td { border: 1px solid black; padding: 8px; }
            </style>
        </head>
        <body>
            <h2>Helping Hands NGO</h2>
            <h3>Money Donation Records</h3>
            ${table.outerHTML}
        </body>
        </html>
    `);

    printWindow.document.close();
    printWindow.print(); 
};
window.downloadItemPDF = function() {
    const table = document.querySelector("#userItemTable table");

    if (!table || table.rows.length <= 1) {
        alert("No item donation records available!");
        return;
    }

    const printWindow = window.open("", "_self");

    printWindow.document.write(`
        <html>
        <head>
            <title>Item Donation Records</title>
            <style>
                body { font-family: Arial; padding: 20px; }
                h2 { text-align: center; }
                table { width: 100%; border-collapse: collapse; }
                th, td { border: 1px solid black; padding: 8px; }
            </style>
        </head>
        <body>
            <h2>Helping Hands NGO</h2>
            <h3>Item Donation Records</h3>
            ${table.outerHTML}
        </body>
        </html>
    `);

    printWindow.document.close();
    printWindow.print();
};