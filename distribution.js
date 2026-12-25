import { auth, db } from "./firebase.js";

import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    collection,
    collectionGroup,
    getDocs,
    addDoc,
    doc,
    getDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const distributionForm = document.getElementById("distributionForm");
const distributionType = document.getElementById("distributionType");
const amountFields = document.getElementById("amountFields");
const itemFields = document.getElementById("itemFields");

function updateDistributionFields() {
    amountFields.style.display =
        distributionType.value === "Money" ? "block" : "none";

    itemFields.style.display =
        distributionType.value === "Items" ? "block" : "none";
}

distributionType.addEventListener("change", updateDistributionFields);

updateDistributionFields();
const distributionRecords = document.getElementById("distributionRecords");

let isAdmin = false;

// Check admin login
onAuthStateChanged(auth, async (user) => {
    if (!user) {
        isAdmin = false;
        distributionRecords.textContent = "Please log in as admin.";
        return;
    }

    try {
        const adminRef = doc(db, "admins", user.uid);
        const adminSnap = await getDoc(adminRef);

        if (adminSnap.exists() && adminSnap.data().role === "admin") {
            isAdmin = true;
            loadDistributions();
        } else {
            isAdmin = false;
            distributionRecords.textContent = "Admin access required.";
        }
    } catch (error) {
        console.error(error);
        distributionRecords.textContent = "Unable to verify admin access.";
    }
});

// Calculate available item stock
async function getAvailableStock(itemName) {
    const donationSnapshot = await getDocs(
        collectionGroup(db, "itemDonations")
    );

    const distributionSnapshot = await getDocs(
        collection(db, "distributions")
    );

    let receivedQuantity = 0;
    let distributedQuantity = 0;

    const searchName = itemName.trim().toLowerCase();

    donationSnapshot.forEach((document) => {
        const data = document.data();

        if (
            data.status === "Received" &&
            data.itemName?.trim().toLowerCase() === searchName
        ) {
            receivedQuantity += Number(data.quantity) || 0;
        }
    });

    distributionSnapshot.forEach((document) => {
        const data = document.data();

        if (
            data.distributionType === "Items" &&
            data.itemName?.trim().toLowerCase() === searchName
        ) {
            distributedQuantity += Number(data.quantity) || 0;
        }
    });

    return receivedQuantity - distributedQuantity;
}

// Save new distribution
distributionForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!isAdmin) {
        alert("Only admin can save distribution records.");
        return;
    }

    const ngoName = document.getElementById("ngoName").value.trim();
    const ngoContact = document.getElementById("ngoContact").value.trim();
    const distributionType = document.getElementById("distributionType").value;
    const distributionDate = document.getElementById("distributionDate").value;

    let amount = null;
    let itemName = null;
    let quantity = null;
    let unit = null;

    if (distributionType === "Money") {
        amount = Number(
            document.getElementById("distributionAmount").value
        );

        if (!Number.isFinite(amount) || amount <= 0) {
            alert("Enter a valid distribution amount.");
            return;
        }
    } else if (distributionType === "Items") {
        itemName = document.getElementById("distributionItem").value.trim();
        quantity = Number(
            document.getElementById("distributionQuantity").value
        );
      unit = document.getElementById("distributionUnit").value;
        if (!itemName || !unit || !Number.isInteger(quantity) || quantity <= 0) {
            alert("Enter a valid item name and quantity.");
            return;
        }

        try {
            const availableStock = await getAvailableStock(itemName);

            if (quantity > availableStock) {
                alert(
                    `Only ${availableStock} ${itemName} available in recorded stock.`
                );
                return;
            }
        } catch (error) {
            console.error(error);
            alert("Unable to check item stock. Please try again.");
            return;
        }
    } else {
        alert("Please select a distribution type.");
        return;
    }

    try {
    await addDoc(collection(db, "distributions"), {
        ngoName,
        ngoContact,
        distributionType,
        amount,
        itemName,
        quantity,
        unit,
        distributionDate,
        createdAt: serverTimestamp()
    });

        alert("Distribution record saved successfully!");

        distributionForm.reset();
        loadDistributions();

    } catch (error) {
        console.error(error);
        alert("Error saving distribution record.");
    }
});

// Display distribution records

async function loadDistributions() {
    if (!isAdmin) return;

    distributionRecords.textContent = "Loading records...";

    try {
        const snapshot = await getDocs(
            collection(db, "distributions")
        );

        distributionRecords.replaceChildren();

        if (snapshot.empty) {
            distributionRecords.textContent =
                "No distribution records yet.";
            return;
        }

        const records = [];

        snapshot.forEach((document) => {
            records.push(document.data());
        });

        records.sort((a, b) =>
            (b.distributionDate || "").localeCompare(
                a.distributionDate || ""
            )
        );

        // Search and export toolbar
        const toolbar = document.createElement("div");
        toolbar.className = "distribution-history-toolbar";

        const search = document.createElement("input");
        search.type = "search";
        search.placeholder = "Search NGO or item...";
        search.className = "distribution-search";

        const exportButton = document.createElement("button");
        exportButton.textContent = "🖨 Print";
        exportButton.className = "export-csv-btn";
        toolbar.appendChild(search);
        toolbar.appendChild(exportButton);

        distributionRecords.appendChild(toolbar);

        // Create table
        const table = document.createElement("table");
        table.className = "distribution-history-table";

        const headers = [
            "Type",
            "Item Name / Amount",
            "Quantity",
            "Unit",
            "Recipient / NGO",
            "Date",
            "Status"
        ];

        const headerRow = document.createElement("tr");

        headers.forEach((heading) => {
            const th = document.createElement("th");
            th.textContent = heading;
            headerRow.appendChild(th);
        });

        table.appendChild(headerRow);

        const tbody = document.createElement("tbody");
        table.appendChild(tbody);

        function displayRecords(searchText = "") {
            tbody.replaceChildren();

            const filteredRecords = records.filter((data) => {
                const text = [
                    data.ngoName,
                    data.itemName,
                    data.distributionType,
                    data.distributionDate
                ].join(" ").toLowerCase();

                return text.includes(searchText.toLowerCase());
            });

            filteredRecords.forEach((data) => {
                const row = document.createElement("tr");

                const isMoney =
                    data.distributionType === "Money";

                const values = [
                    data.distributionType || "Items",
                    isMoney ? "₹" + data.amount : data.itemName,
                    isMoney ? "—" : data.quantity,
                    isMoney ? "—" : (data.unit || "—"),
                    data.ngoName || "NGO",
                    data.distributionDate || "Not provided"
                ];

                values.forEach((value, index) => {
                    const cell = document.createElement("td");

                    if (index === 5 && value !== "Not provided") {
                        const parts = value.split("-");
                        cell.textContent = parts.length === 3
                            ? parts[2] + "/" + parts[1] + "/" + parts[0]
                            : value;
                    } else {
                        cell.textContent = value;
                    }

                    row.appendChild(cell);
                });

                const statusCell = document.createElement("td");
                const status = document.createElement("span");

                status.textContent = "Distributed";
                status.className = "distribution-status";

                statusCell.appendChild(status);
                row.appendChild(statusCell);

                tbody.appendChild(row);
            });

            if (filteredRecords.length === 0) {
                const row = document.createElement("tr");
                const cell = document.createElement("td");

                cell.colSpan = 7;
                cell.textContent = "No matching records found.";

                row.appendChild(cell);
                tbody.appendChild(row);
            }
        }

        // Search records
        search.addEventListener("input", function() {
            displayRecords(search.value);
        });

        // Print distribution records
exportButton.addEventListener("click", function() {

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
        alert("Please allow pop-ups to print.");
        return;
    }

    const printTable = table.cloneNode(true);

    printWindow.document.write(`
        <html>
        <head>
            <title>Distribution History</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    padding: 20px;
                }

                h2 {
                    text-align: center;
                    color: #60408D;
                }

                table {
                    width: 100%;
                    border-collapse: collapse;
                }

                th, td {
                    border: 1px solid #999;
                    padding: 10px;
                    text-align: center;
                }

                th {
                    background: #60408D;
                    color: white;
                }
            </style>
        </head>
        <body>
            <h2>Helping Hands NGO - Distribution History</h2>
            ${printTable.outerHTML}
        </body>
        </html>
    `);

    printWindow.document.close();
    printWindow.focus();

    printWindow.onload = function() {
        printWindow.print();
    };
});

        distributionRecords.appendChild(table);

    } catch (error) {
        console.error(error);
        distributionRecords.textContent =
            "Unable to load distribution records.";
    }
}
