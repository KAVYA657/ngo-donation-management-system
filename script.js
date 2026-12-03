import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    collection,
    collectionGroup,
    addDoc,
    getDocs,
    doc,
    getDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// Dashboard elements
const inventoryList = document.getElementById("inventoryList");
const volunteerList = document.getElementById("volunteerList");
const expenseList = document.getElementById("expenseList");

const volunteerForm = document.getElementById("volunteerForm");
const expenseForm = document.getElementById("expenseForm");

let totalUserDonations = 0;
let totalExpenses = 0;

let moneyRowsForPrint = [];
let itemRowsForPrint = [];

// Create tables
function showTable(containerId, headings, rows) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const table = document.createElement("table");
    table.border = "1";
    table.cellPadding = "8";

    const header = document.createElement("tr");

    headings.forEach(function(heading) {
        const th = document.createElement("th");
        th.textContent = heading;
        header.appendChild(th);
    });

    table.appendChild(header);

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
// Format donation date
function formatDate(data) {
    if (!data.createdAt) return "Not available";

    const date = data.createdAt.toDate
        ? data.createdAt.toDate()
        : new Date(data.createdAt);

    return Number.isNaN(date.getTime())
        ? "Not available"
        : date.toLocaleDateString();
}

// Load money and item donations from Firebase
async function loadUserDonations() {

    const moneySnapshot = await getDocs(
        collectionGroup(db, "donations")
    );

    const itemSnapshot = await getDocs(
        collectionGroup(db, "itemDonations")
    );

    console.log("Money records:", moneySnapshot.size);
    console.log("Item records:", itemSnapshot.size);

    totalUserDonations = 0;
    moneyRowsForPrint = [];

    moneySnapshot.forEach(function(docSnap) {

        const data = docSnap.data();
        const amount = Number(data.amount || 0);

        if (data.name && data.email && amount > 0) {

            totalUserDonations += amount;

            moneyRowsForPrint.push([
                data.name,
                data.address || "",
                data.email,
                "₹" + amount,
                formatDate(data)
            ]);
        }
    });

    showTable(
        "userDonationTable",
        ["Name", "Address", "Email", "Amount", "Date"],
        moneyRowsForPrint
    );

    document.getElementById("dashboardDonations").textContent =
        "₹" + totalUserDonations;

    document.getElementById("totalAmount").textContent =
        "Total User Money Donations: ₹" + totalUserDonations;

    document.getElementById("reportDonations").textContent =
        "₹" + totalUserDonations;
}
// Load donated items into inventory
async function loadItemDonations() {

    const itemSnapshot = await getDocs(
        collectionGroup(db, "itemDonations")
    );

    itemRowsForPrint = [];

    const resourceTotals = {};

    itemSnapshot.forEach(function(docSnap) {

        const data = docSnap.data();
        const quantity = Number(data.quantity || 0);

        if (data.name && data.email && data.itemName && quantity > 0) {

            itemRowsForPrint.push([
                data.name,
                data.address || "",
                data.email,
                data.itemName,
                quantity,
                formatDate(data)
            ]);

            resourceTotals[data.itemName] =
                (resourceTotals[data.itemName] || 0) + quantity;
        }
    });

    showTable(
        "userItemTable",
        ["Name", "Address", "Email", "Item", "Quantity", "Date"],
        itemRowsForPrint
    );

    inventoryList.replaceChildren();

    let totalItems = 0;

    Object.entries(resourceTotals).forEach(function(entry) {

        const record = document.createElement("p");

        record.textContent =
            entry[0] + " - Quantity: " + entry[1];

        inventoryList.appendChild(record);

        totalItems += entry[1];
    });

    document.getElementById("dashboardInventory").textContent =
        totalItems;

    document.getElementById("reportInventory").textContent =
        totalItems + " items";
}
// Load volunteers from Firebase
async function loadVolunteers(user) {

    const snapshot = await getDocs(
        collection(db, "users", user.uid, "volunteers")
    );

    volunteerList.replaceChildren();

    snapshot.forEach(function(docSnap) {

        const data = docSnap.data();
        const record = document.createElement("p");

        record.textContent =
            (data.name || "") + " - Phone: " + (data.phone || "");

        volunteerList.appendChild(record);
    });

    document.getElementById("dashboardVolunteers").textContent =
        snapshot.size;

    document.getElementById("reportVolunteers").textContent =
        snapshot.size + " volunteers";
}


// Load expenses from Firebase
async function loadExpenses(user) {

    const snapshot = await getDocs(
        collection(db, "users", user.uid, "expenses")
    );

    expenseList.replaceChildren();

    totalExpenses = 0;

    snapshot.forEach(function(docSnap) {

        const data = docSnap.data();
        const amount = Number(data.amount || 0);

        totalExpenses += amount;

        const record = document.createElement("p");

        record.textContent =
            (data.name || "") + " - ₹" + amount;

        expenseList.appendChild(record);
    });

    updateExpenseSummary();
}


// Update expense reports
function updateExpenseSummary() {

    const balance = totalUserDonations - totalExpenses;

    document.getElementById("totalExpenses").textContent =
        "Total Expenses: ₹" + totalExpenses;

    document.getElementById("remainingBalance").textContent =
        "Remaining Balance: ₹" + balance;

    document.getElementById("reportExpenses").textContent =
        "₹" + totalExpenses;

    document.getElementById("reportBalance").textContent =
        "₹" + balance;
}
// Print donation tables
function printTable(title, headings, rows) {

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
        alert("Please allow pop-ups to print.");
        return;
    }

    const table = document.createElement("table");

    table.border = "1";
    table.cellPadding = "8";
    table.style.borderCollapse = "collapse";
    table.style.width = "100%";

    const header = document.createElement("tr");

    headings.forEach(function(heading) {
        const th = document.createElement("th");
        th.textContent = heading;
        header.appendChild(th);
    });

    table.appendChild(header);

    rows.forEach(function(row) {
        const tr = document.createElement("tr");

        row.forEach(function(value) {
            const td = document.createElement("td");
            td.textContent = String(value ?? "");
            tr.appendChild(td);
        });

        table.appendChild(tr);
    });

    printWindow.document.write(
        "<html><head><title>" + title +
        "</title></head><body><h2>" + title +
        "</h2></body></html>"
    );

    printWindow.document.body.appendChild(table);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
}


// Money donation print button
window.downloadMoneyPDF = function() {

    printTable(
        "User Money Donations",
        ["Name", "Address", "Email", "Amount", "Date"],
        moneyRowsForPrint
    );
};


// Item donation print button
window.downloadItemPDF = function() {

    printTable(
        "User Item Donations",
        ["Name", "Address", "Email", "Item", "Quantity", "Date"],
        itemRowsForPrint
    );
};
// Add volunteer to Firebase
if (volunteerForm) {

    volunteerForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const user = auth.currentUser;

        if (!user) {
            alert("Please log in first.");
            return;
        }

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
}


// Add expense to Firebase
if (expenseForm) {

    expenseForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const user = auth.currentUser;

        if (!user) {
            alert("Please log in first.");
            return;
        }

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
}
// Check admin login and load dashboard data
onAuthStateChanged(auth, async function(user) {

    if (!user) {
        window.location.href = "login.html";
        return;
    }

    try {

        const adminSnapshot = await getDoc(
            doc(db, "admins", user.uid)
        );

        if (
            !adminSnapshot.exists() ||
            adminSnapshot.data().role !== "admin"
        ) {
            window.location.href = "user.html";
            return;
        }

        await loadUserDonations();
        await loadItemDonations();
        await loadVolunteers(user);
        await loadExpenses(user);

        console.log("Admin dashboard loaded successfully!");

    } catch(error) {

        console.error("Dashboard loading error:", error);

        alert(
            "Unable to load dashboard records: " +
            error.message
        );
    }
});