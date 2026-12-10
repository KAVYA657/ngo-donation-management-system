import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    collection,
    addDoc,
    getDocs,
    query,
    where
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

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

    if (sectionId === "myHelpRequestsSection") {
        loadMyHelpRequests();
    }
};

// Check login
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

    loadMyHelpRequests().catch(error => {
        const requestsList =
            document.getElementById("myHelpRequestsList");

        if (requestsList) {
            requestsList.textContent =
                "Error loading help requests: " + error.message;
        }
    });
});

// Logout
window.logout = async function() {
    await signOut(auth);
    window.location.href = "login.html";
};

// Donate money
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

// Donate items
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
// Load user's money and item donations
async function loadMyDonations(user) {

    const moneySnapshot = await getDocs(
        collection(db, "users", user.uid, "donations")
    );

    const itemSnapshot = await getDocs(
        collection(db, "users", user.uid, "itemDonations")
    );

    // Update summary counts only if elements exist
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

    // Money donations table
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

    // Item donations table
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

// Submit help request
document.getElementById("helpRequestForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const user = auth.currentUser;

    if (!user) {
        alert("Please login first!");
        return;
    }

    const applicantName =
        document.getElementById("applicantName").value.trim();

    const phone =
        document.getElementById("requestPhone").value.trim();

    const address =
        document.getElementById("requestAddress").value.trim();

    const email =
        document.getElementById("requestEmail").value.trim();

    const requestType =
        document.getElementById("requestType").value;

    const description =
        document.getElementById("requestDescription").value.trim();

    if (!applicantName || !phone || !address || !requestType || !description) {
        alert("Please fill all required fields.");
        return;
    }

    try {
        await addDoc(collection(db, "helpRequests"), {
            userId: user.uid,
            applicantName: applicantName,
            phone: phone,
            address: address,
            email: email,
            requestType: requestType,
            description: description,
            status: "Pending",
            createdAt: new Date()
        });

        alert("Help request submitted successfully!");
        this.reset();

        loadMyHelpRequests().catch(error =>
            console.error("Could not refresh help requests:", error)
        );

    } catch (error) {
        alert("Help request failed: " + error.message);
    }
});

// Load My Help Requests
async function loadMyHelpRequests() {

    const user = auth.currentUser;
    const container = document.getElementById("myHelpRequestsList");

    if (!user || !container) return;

    container.textContent = "Loading your requests...";

    try {
        const requestsQuery = query(
            collection(db, "helpRequests"),
            where("userId", "==", user.uid)
        );

        const snapshot = await getDocs(requestsQuery);

        const countElement =
            document.getElementById("helpRequestCount");

        if (countElement) {
            countElement.textContent = snapshot.size;
        }

        container.replaceChildren();

        if (snapshot.empty) {
            container.textContent =
                "You have not submitted any help requests yet.";
            return;
        }

        snapshot.forEach(function(requestDoc) {
            const data = requestDoc.data();

            const card = document.createElement("div");
            card.className = "card";

            const heading = document.createElement("h3");
            heading.textContent = data.requestType || "Help Request";
            card.appendChild(heading);

            function addDetail(label, value) {
                const p = document.createElement("p");
                p.textContent = label + ": " + (value || "Not provided");
                card.appendChild(p);
            }

            addDetail("Applicant", data.applicantName);
            addDetail("Description", data.description);
            addDetail("Status", data.status);

            container.appendChild(card);
        });

    } catch (error) {
        container.textContent =
            "Error loading requests: " + error.message;
    }
}
// Load recent activity
async function loadRecentActivity(user) {

    const activityList =
        document.getElementById("recentActivityList");

    if (!activityList || !user) return;

    try {
        const [moneySnapshot, itemSnapshot, helpSnapshot] =
            await Promise.all([
                getDocs(collection(db, "users", user.uid, "donations")),

                getDocs(collection(db, "users", user.uid, "itemDonations")),

                getDocs(query(
                    collection(db, "helpRequests"),
                    where("userId", "==", user.uid)
                ))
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

        helpSnapshot.forEach(doc => {
            const data = doc.data();

            activities.push({
                title: "Help Request",
                detail: "Request type: " +
                    (data.requestType || "General"),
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

// Print My Donations
window.printMyDonations = function() {
    printOnly("moneySection");
};

// Print My Inventory
window.printMyInventory = function() {
    printOnly("itemsSection");
};

// Print My Help Requests
window.printMyHelpRequests = function() {

    const container =
        document.getElementById("myHelpRequestsList");

    if (!container || !container.textContent.trim()) {
        alert("No help requests to print.");
        return;
    }

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
        alert("Please allow pop-ups to print.");
        return;
    }

    const content = container.innerText
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    printWindow.document.write(`
        <html>
        <head>
            <title>My Help Requests</title>
            <style>
                body {
                    font-family: Arial;
                    padding: 20px;
                }

                pre {
                    white-space: pre-wrap;
                    font-family: Arial;
                    line-height: 1.6;
                }
            </style>
        </head>
        <body>
            <h2>My Help Requests</h2>
            <pre>${content}</pre>
        </body>
        </html>
    `);

    printWindow.document.close();
    printWindow.print();
};

// Common print function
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