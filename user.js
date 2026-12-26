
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

// DONATE MONEY - PAYMENT DEMONSTRATION

let pendingDemoDonation = null;

document.getElementById("moneyForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const user = auth.currentUser;

    if (!user) {
        alert("Please login first!");
        return;
    }

    const name = document.getElementById("fullName").value.trim();
    const address = document.getElementById("address").value.trim();
    const amount = Number(document.getElementById("amount").value);

    if (!name || !address || !Number.isFinite(amount) || amount <= 0) {
        alert("Please enter valid donation details.");
        return;
    }

    pendingDemoDonation = {
        name,
        address,
        amount,
        email: user.email
    };

    document.getElementById("demoAmount").textContent = amount;
    document.getElementById("paymentResult").textContent = "";

    document.getElementById("paymentDemo").style.display = "block";
});
// PAYMENT METHOD SWITCHING

const paymentMethods = document.querySelectorAll(
    'input[name="paymentMethod"]'
);

paymentMethods.forEach(function(method) {

    method.addEventListener("change", function() {

        document.getElementById("upiDemo").style.display =
            this.value === "UPI" ? "block" : "none";

        document.getElementById("qrDemo").style.display =
            this.value === "QR" ? "block" : "none";

        document.getElementById("cardDemo").style.display =
            this.value === "CARD" ? "block" : "none";

    });

});
// DEMO PAYMENT CONFIRMATION

document.getElementById("demoSuccess").addEventListener("click", async function() {

    const selectedMethod = document.querySelector(
        'input[name="paymentMethod"]:checked'
    );

    if (!selectedMethod || !pendingDemoDonation) {
        alert("Please enter donation details first.");
        return;
    }

    const method = selectedMethod.value;
    const amount = pendingDemoDonation.amount;
    const donorName = pendingDemoDonation.name;
    const donorEmail = pendingDemoDonation.email;
    // Generate a dummy transaction ID
    const transactionId =
        "DEMO" + Date.now().toString().slice(-8);
// Save demo donation record
try {
    await addDoc(
        collection(db, "users", auth.currentUser.uid, "donations"),
        {
            name: donorName,
            address: pendingDemoDonation.address,
            amount: amount,
            email: donorEmail,
            paymentMethod: method,
            transactionId: transactionId,
            status: "DEMO ONLY - NOT PAID",
            date: new Date().toISOString()
        }
    );

    await loadMyDonations(auth.currentUser);

} catch (error) {
    console.error("Demo record saving error:", error);
    alert("Demo record could not be saved: " + error.message);
    return;
}
    const result = document.getElementById("paymentResult");

    result.innerHTML = `
        <div class="demo-receipt">

            <h2>Donation Confirmation</h2>

            <h3>Demo Successful!</h3>
            <p><strong>Donor Name:</strong> ${donorName}</p>
            <p><strong>Email:</strong> ${donorEmail}</p>

            <p><strong>Transaction ID:</strong></p>
            <p>${transactionId}</p>

            <p><strong>Donation Amount:</strong> ₹${amount}</p>

            <p><strong>Payment Method:</strong> ${method}</p>

            <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>

            <p class="demo-receipt-note">
                DEMO RECEIPT — No real payment was processed
                and no money was transferred.
            </p>

            <button type="button" onclick="window.print()">
                Print Receipt
            </button>

        </div>
    `;

    pendingDemoDonation = null;

    document.getElementById("moneyForm").reset();

    document.getElementById("demoCardNumber").value = "";
    document.getElementById("demoCardExpiry").value = "";
    document.getElementById("demoCardCvv").value = "";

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
