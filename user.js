
import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    collection,
    addDoc,
    getDocs
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// NAVIGATION
window.showSection = function(sectionId) {
    document.querySelectorAll(".page-section").forEach(section => {
        section.classList.remove("active");
    });

    const selectedSection = document.getElementById(sectionId);

    if (selectedSection) {
        selectedSection.classList.add("active");
    }

    document.querySelectorAll("nav button").forEach(button => {
        button.classList.remove("active");
    });

    const activeButton = document.querySelector(
        `nav button[onclick*="${sectionId}"]`
    );

    if (activeButton) {
        activeButton.classList.add("active");
    }
};

// CHECK LOGIN
onAuthStateChanged(auth, function(user) {
    if (!user) {
        window.location.href = "login.html";
        return;
    }

    const emailElement = document.getElementById("userEmail");

    if (emailElement) {
        emailElement.textContent = "Logged in as: " + user.email;
    }

    loadRecentActivity(user);

    loadMyDonations(user).catch(error => {
        const donationTable = document.getElementById("myDonationTable");
        const inventoryTable = document.getElementById("myInventoryTable");

        if (donationTable) {
            donationTable.textContent =
                "Error loading donations: " + error.message;
        }

        if (inventoryTable) {
            inventoryTable.textContent =
                "Error loading inventory: " + error.message;
        }

        console.error("Donation loading error:", error);
    });
});

// LOGOUT
window.logout = async function() {
    await signOut(auth);
    window.location.href = "login.html";
};

// DONATE MONEY
document.getElementById("moneyForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const user = auth.currentUser;

    if (!user) {
        alert("Please login first!");
        return;
    }

    const name = document.getElementById("fullName").value.trim();
    const address = document.getElementById("address").value.trim();
    const amount = Number(document.getElementById("amount").value);

    if (!name || !address || amount <= 0) return;

    try {
        await addDoc(
            collection(db, "users", user.uid, "donations"),
            {
                name: name,
                address: address,
                email: user.email,
                amount: amount,
                createdAt: new Date()
            }
        );

        alert("Money donation submitted successfully!");
        this.reset();

        loadMyDonations(user).catch(error =>
            console.error("Could not refresh donation summary:", error)
        );

    } catch (error) {
        alert("Donation failed: " + error.message);
    }
});

// DONATE ITEMS
document.getElementById("itemForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const user = auth.currentUser;

    if (!user) {
        alert("Please login first!");
        return;
    }

    const name = document.getElementById("itemFullName").value.trim();
    const address = document.getElementById("itemAddress").value.trim();
    const itemName = document.getElementById("itemName").value.trim();
    const category = document.getElementById("itemCategory").value;
    const quantity = Number(document.getElementById("quantity").value);
    const unit = document.getElementById("itemUnit").value;

    if (!name || !address || !itemName || !category || !unit || quantity <= 0) {
        alert("Please fill all donation details.");
        return;
    }

    try {
        await addDoc(
            collection(db, "users", user.uid, "itemDonations"),
            {
                name: name,
                address: address,
                email: user.email,
                itemName: itemName,
                category: category,
                quantity: quantity,
                unit: unit,
                status: "Pending Collection",
                createdAt: new Date()
            }
        );

        alert("Item donation submitted successfully!");
        this.reset();

        loadMyDonations(user).catch(error =>
            console.error("Could not refresh donation summary:", error)
        );

    } catch (error) {
        alert("Item donation failed: " + error.message);
    }
});

// LOAD USER'S MONEY AND ITEM DONATIONS
async function loadMyDonations(user) {
    const moneySnapshot = await getDocs(
        collection(db, "users", user.uid, "donations")
    );

    const itemSnapshot = await getDocs(
        collection(db, "users", user.uid, "itemDonations")
    );

    const moneyCountElement =
        document.getElementById("moneyDonationCount");

    const itemCountElement =
        document.getElementById("itemDonationCount");

    const inventoryCountElement =
        document.getElementById("myInventoryCount");

    if (moneyCountElement) {
        moneyCountElement.textContent = moneySnapshot.size;
    }

    if (itemCountElement) {
        itemCountElement.textContent = itemSnapshot.size;
    }

    let totalQuantity = 0;

    itemSnapshot.forEach(doc => {
        totalQuantity += Number(doc.data().quantity) || 0;
    });

    if (inventoryCountElement) {
        inventoryCountElement.textContent = totalQuantity;
    }

    // MONEY DONATIONS TABLE
    let moneyHTML = `
        <table>
            <tr>
                <th>Name</th>
                <th>Address</th>
                <th>Amount</th>
            </tr>`;

    moneySnapshot.forEach(doc => {
        const data = doc.data();

        moneyHTML += `
            <tr>
                <td>${data.name || ""}</td>
                <td>${data.address || ""}</td>
                <td>₹${data.amount || 0}</td>
            </tr>`;
    });

    moneyHTML += `</table>`;

    const donationTable =
        document.getElementById("myDonationTable");

    if (donationTable) {
        donationTable.innerHTML = moneyHTML;
    }

    // ITEM DONATIONS TABLE
    let itemHTML = `
        <table>
            <tr>
                <th>Name</th>
                <th>Address</th>
                <th>Item</th>
                <th>Category</th>
                <th>Quantity</th>
                <th>Unit</th>
                <th>Status</th>
            </tr>`;

    itemSnapshot.forEach(doc => {
        const data = doc.data();

        itemHTML += `
            <tr>
                <td>${data.name || ""}</td>
                <td>${data.address || ""}</td>
                <td>${data.itemName || ""}</td>
                <td>${data.category || ""}</td>
                <td>${data.quantity || 0}</td>
                <td>${data.unit || ""}</td>
                <td>${data.status || "Pending Collection"}</td>
            </tr>`;
    });

    itemHTML += `</table>`;

    const inventoryTable =
        document.getElementById("myInventoryTable");

    if (inventoryTable) {
        inventoryTable.innerHTML = itemHTML;
    }
}

// LOAD RECENT ACTIVITY
async function loadRecentActivity(user) {
    const activityList =
        document.getElementById("recentActivityList");

    if (!activityList || !user) return;

    try {
        const [moneySnapshot, itemSnapshot] = await Promise.all([
            getDocs(collection(db, "users", user.uid, "donations")),
            getDocs(collection(db, "users", user.uid, "itemDonations"))
        ]);

        let activities = [];

        moneySnapshot.forEach(doc => {
            const data = doc.data();

            activities.push({
                title: "Money Donation",
                detail: "Amount: ₹" + (data.amount || 0),
                date: data.createdAt
            });
        });

        itemSnapshot.forEach(doc => {
            const data = doc.data();

            activities.push({
                title: "Item Donation",
                detail: (data.itemName || "Item") + " - " +
                    (data.quantity || 0) + " " + (data.unit || ""),
                date: data.createdAt
            });
        });

        activities.sort((a, b) => {
            const dateA = a.date?.toDate
                ? a.date.toDate()
                : new Date(a.date || 0);

            const dateB = b.date?.toDate
                ? b.date.toDate()
                : new Date(b.date || 0);

            return dateB - dateA;
        });

        activityList.replaceChildren();

        if (activities.length === 0) {
            activityList.textContent = "No recent activities yet.";
            return;
        }

        activities.slice(0, 3).forEach(activity => {
            const card = document.createElement("div");
            card.className = "activity-item";

            const heading = document.createElement("h3");
            heading.textContent = activity.title;

            const detail = document.createElement("p");
            detail.textContent = activity.detail;

            const date = document.createElement("small");

            const activityDate = activity.date?.toDate
                ? activity.date.toDate()
                : new Date(activity.date || 0);

            date.textContent = activityDate.getTime()
                ? activityDate.toLocaleString()
                : "Date not available";

            card.append(heading, detail, date);
            activityList.appendChild(card);
        });

    } catch (error) {
        activityList.textContent =
            "Unable to load recent activities.";

        console.error("Recent activity error:", error);
    }
}

// PRINT MY DONATIONS
window.printMyDonations = function() {
    printOnly("myDonationsSection");
};

// PRINT MY INVENTORY
window.printMyInventory = function() {
    printOnly("myInventorySection");
};

// COMMON PRINT FUNCTION
function printOnly(sectionId) {
    const section = document.getElementById(sectionId);

    if (!section) {
        alert("Section not found.");
        return;
    }

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
        alert("Please allow pop-ups to print.");
        return;
    }

    printWindow.document.write(`
        <html>
        <head>
            <title>Helping Hands NGO Report</title>
            <style>
                body {
                    font-family: Arial;
                    padding: 20px;
                }

                table {
                    width: 100%;
                    border-collapse: collapse;
                }

                th, td {
                    border: 1px solid #333;
                    padding: 10px;
                    text-align: left;
                }

                th {
                    background: #eee;
                }

                button {
                    display: none;
                }
            </style>
        </head>
        <body>
            ${section.innerHTML}
        </body>
        </html>
    `);

    printWindow.document.close();
    printWindow.print();
}
