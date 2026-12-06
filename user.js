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

    document.getElementById("userEmail").textContent =
        "Logged in as: " + user.email;
  loadMyDonations(user).catch(error => {
    document.getElementById("myDonationTable").textContent =
        "Error loading donations: " + error.message;

    document.getElementById("myInventoryTable").textContent =
        "Error loading inventory: " + error.message;
});
loadMyHelpRequests(user).catch(error => {
    document.getElementById("myHelpRequestsList").textContent =
        "Error loading help requests: " + error.message;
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
    const quantity = Number(document.getElementById("quantity").value);

    if (!name || !address || !itemName || quantity <= 0) return;

    try {

        await addDoc(
            collection(db, "users", user.uid, "itemDonations"),
            {
                name: name,
                address: address,
                email: user.email,
                itemName: itemName,
                quantity: quantity,
                createdAt: new Date()
            }
        );

        alert("Item donation submitted successfully!");
        this.reset();

    } catch (error) {
        alert("Item donation failed: " + error.message);
    }

});
// Load user's donation records
async function loadMyDonations(user) {

    const donationSnapshot = await getDocs(
        collection(db, "users", user.uid, "donations")
    );

    let donationHTML = `
    <div class="table-wrapper">
    <table>
        <tr>
            <th>Name</th>
            <th>Address</th>
            <th>Amount</th>
        </tr>
`;

donationSnapshot.forEach((doc) => {
    const data = doc.data();

    donationHTML += `
        <tr>
            <td>${data.name}</td>
            <td>${data.address}</td>
            <td>₹${data.amount}</td>
        </tr>
    `;
});

donationHTML += `
    </table>
    </div>
`;

document.getElementById("myDonationTable").innerHTML = donationHTML;

    const itemSnapshot = await getDocs(
        collection(db, "users", user.uid, "itemDonations")
    );

    let itemHTML = `
    <div class="table-wrapper">
    <table>
        <tr>
            <th>Name</th>
            <th>Address</th>
            <th>Item</th>
            <th>Quantity</th>
        </tr>
`;

itemSnapshot.forEach((doc) => {
    const data = doc.data();

    itemHTML += `
        <tr>
            <td>${data.name}</td>
            <td>${data.address}</td>
            <td>${data.itemName}</td>
            <td>${data.quantity}</td>
        </tr>
    `;
});

itemHTML += `
    </table>
    </div>
`;

document.getElementById("myInventoryTable").innerHTML = itemHTML;
}
window.printMyDonations = function() {
    printOnly("myDonationsSection");
};

window.printMyInventory = function() {
    printOnly("myInventorySection");
};

function printOnly(sectionId) {
  window.printMyHelpRequests = function() {
    printOnly("myHelpRequestsSection");
};
    const content = document.getElementById(sectionId).innerHTML;
    const printWindow = window.open("", "_blank");

    printWindow.document.write(`
        <html>
        <head>
            <title>Helping Hands NGO Report</title>
            <style>
                body { font-family: Arial; padding: 20px; }
                table {
                    width: 100%;
                    border-collapse: collapse;
                }
                th, td {
                    border: 1px solid #333;
                    padding: 10px;
                    text-align: left;
                }
                th { background: #eee; }
                button { display: none; }
            </style>
        </head>
        <body>
            ${content}
        </body>
        </html>
    `);

    printWindow.document.close();
    printWindow.print();
};
// Submit Help Request
const helpRequestForm = document.getElementById("helpRequestForm");

if (helpRequestForm) {
    helpRequestForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const user = auth.currentUser;

        if (!user) {
            alert("Please log in first.");
            return;
        }

        const applicantName = document.getElementById("applicantName").value.trim();
        const phone = document.getElementById("requestPhone").value.trim();
        const address = document.getElementById("requestAddress").value.trim();
        const email = document.getElementById("requestEmail").value.trim();
        const requestType = document.getElementById("requestType").value;
        const description = document.getElementById("requestDescription").value.trim();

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
            helpRequestForm.reset();

        } catch (error) {
            alert("Error submitting request: " + error.message);
        }
    });
}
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

        container.replaceChildren();

        if (snapshot.empty) {
            container.textContent = "You have not submitted any help requests yet.";
            return;
        }

        snapshot.forEach(function(requestDoc) {

            const data = requestDoc.data();

            const card = document.createElement("div");
            card.className = "card";

            function addDetail(label, value) {
                const p = document.createElement("p");
                p.textContent = label + ": " + (value || "Not provided");
                card.appendChild(p);
            }

            const heading = document.createElement("h3");
            heading.textContent = data.requestType || "Help Request";
            card.appendChild(heading);

            addDetail("Applicant", data.applicantName);
            addDetail("Description", data.description);
            addDetail("Status", data.status);

            container.appendChild(card);
        });

    } catch (error) {
        container.textContent = "Error loading requests: " + error.message;
    }
}
// Print My Help Requests
window.printMyHelpRequests = function() {

    const container = document.getElementById("myHelpRequestsList");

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
async function loadMyHelpRequests(user) {
    const container = document.getElementById("myHelpRequestsList");

    container.textContent = "Loading your requests...";

    const q = query(
        collection(db, "helpRequests"),
        where("userId", "==", user.uid)
    );

    const snapshot = await getDocs(q);

    container.replaceChildren();

    if (snapshot.empty) {
        container.textContent = "You have not submitted any help requests yet.";
        return;
    }

    snapshot.forEach(function(requestDoc) {
        const data = requestDoc.data();

        const card = document.createElement("div");
        card.className = "card";

        const heading = document.createElement("h3");
        heading.textContent = data.requestType + " Request";
        card.appendChild(heading);

        const description = document.createElement("p");
        description.textContent = "Description: " + data.description;
        card.appendChild(description);

        const status = document.createElement("p");
        status.textContent = "Status: " + data.status;
        card.appendChild(status);

        container.appendChild(card);
    });
}