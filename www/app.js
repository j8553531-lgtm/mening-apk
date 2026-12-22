const PACKAGES = [
  { id: "60", uc: "60 UC", price: "14 000 so‘m" },
  { id: "325", uc: "325 UC", price: "68 000 so‘m" },
  { id: "660", uc: "660 UC", price: "135 000 so‘m" },
  { id: "1800", uc: "1800 UC", price: "335 000 so‘m" }
];

const STORAGE_KEY = "uc_orders_demo_v1";
let selectedPkg = PACKAGES[0];

const packagesEl = document.getElementById("packages");
const pubgIdEl = document.getElementById("pubgId");
const noteEl = document.getElementById("note");
const orderBtn = document.getElementById("orderBtn");
const clearBtn = document.getElementById("clearBtn");
const msgEl = document.getElementById("msg");
const ordersListEl = document.getElementById("ordersList");

function renderPackages() {
  packagesEl.innerHTML = "";
  PACKAGES.forEach((pkg) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pkg" + (selectedPkg.id === pkg.id ? " active" : "");
    btn.innerHTML = `<span class="uc">${pkg.uc}</span><span class="price">${pkg.price}</span>`;
    btn.addEventListener("click", () => {
      selectedPkg = pkg;
      renderPackages();
    });
    packagesEl.appendChild(btn);
  });
}

function getOrders() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveOrders(orders) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
}

function showMsg(text, isError = false) {
  msgEl.textContent = text;
  msgEl.className = "msg" + (isError ? " err" : "");
}

function renderOrders() {
  const orders = getOrders();
  if (!orders.length) {
    ordersListEl.innerHTML = `<div class="empty">Hozircha zakaslar yo‘q.</div>`;
    return;
  }

  ordersListEl.innerHTML = orders
    .map(
      (o) => `
      <div class="order-card">
        <div class="order-top">
          <span>${o.uc} — ${o.price}</span>
          <span class="badge">${o.status}</span>
        </div>
        <div>PUBG ID: <b>${o.pubgId}</b></div>
        ${o.note ? `<div>Izoh: ${o.note}</div>` : ""}
        <div class="order-meta">#${o.id} • ${o.date}</div>
      </div>
    `
    )
    .join("");
}

orderBtn.addEventListener("click", () => {
  const pubgId = pubgIdEl.value.trim();
  const note = noteEl.value.trim();

  if (pubgId.length < 6) {
    showMsg("To‘g‘ri PUBG ID kiriting (kamida 6 ta raqam).", true);
    return;
  }

  const orders = getOrders();
  const newOrder = {
    id: Math.floor(1000 + Math.random() * 9000),
    pubgId,
    uc: selectedPkg.uc,
    price: selectedPkg.price,
    note,
    status: "Kutilmoqda",
    date: new Date().toLocaleString("uz-UZ")
  };

  orders.unshift(newOrder);
  saveOrders(orders);
  pubgIdEl.value = "";
  noteEl.value = "";
  showMsg(`Zakas #${newOrder.id} qabul qilindi (test rejimi).`);
  renderOrders();
});

clearBtn.addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  renderOrders();
  showMsg("Zakaslar ro‘yxati tozalandi.");
});

renderPackages();
renderOrders();
