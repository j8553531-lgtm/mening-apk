const PACKAGES = [
  { id: "60", uc: "60 UC", price: "13 500 so‘m", hit: false },
  { id: "325", uc: "325 UC", price: "65 000 so‘m", hit: true },
  { id: "660", uc: "660 UC", price: "130 000 so‘m", hit: false },
  { id: "1800", uc: "1800 UC", price: "330 000 so‘m", hit: true }
];

const ORDERS_KEY = "uc_orders_v2";
const TOKEN_KEY = "uc_client_token_v1";
const ACTIVE_KEY = "uc_active_order_v1";

function getClientToken() {
  let token = localStorage.getItem(TOKEN_KEY);
  if (!token) {
    token = "tok_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem(TOKEN_KEY, token);
  }
  return token;
}

const clientToken = getClientToken();
let selectedPkg = PACKAGES[0];
let activeOrderId = localStorage.getItem(ACTIVE_KEY) || null;
let receiptDataUrl = null;

const tabs = document.querySelectorAll(".tab");
const panels = {
  shop: document.getElementById("tab-shop"),
  pay: document.getElementById("tab-pay"),
  orders: document.getElementById("tab-orders")
};

const packagesEl = document.getElementById("packages");
const pubgIdEl = document.getElementById("pubgId");
const noteEl = document.getElementById("note");
const orderBtn = document.getElementById("orderBtn");
const msgEl = document.getElementById("msg");

const noActiveOrderEl = document.getElementById("noActiveOrder");
const payCardEl = document.getElementById("payCard");
const payOrderTitleEl = document.getElementById("payOrderTitle");
const payAmountEl = document.getElementById("payAmount");
const cardNumberEl = document.getElementById("cardNumber");
const copyCardBtn = document.getElementById("copyCardBtn");
const receiptInputEl = document.getElementById("receiptInput");
const receiptPreviewEl = document.getElementById("receiptPreview");
const submitReceiptBtn = document.getElementById("submitReceiptBtn");
const payMsgEl = document.getElementById("payMsg");

const ordersListEl = document.getElementById("ordersList");
const ordersCountEl = document.getElementById("ordersCount");
const ordersBadgeBtn = document.getElementById("ordersBadgeBtn");
const clearBtn = document.getElementById("clearBtn");

function switchTab(name) {
  tabs.forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
  Object.entries(panels).forEach(([k, el]) => el.classList.toggle("active", k === name));
  if (name === "pay") renderPayTab();
  if (name === "orders") renderOrders();
}

tabs.forEach((t) => t.addEventListener("click", () => switchTab(t.dataset.tab)));
ordersBadgeBtn.addEventListener("click", () => switchTab("orders"));

function getOrders() {
  try {
    return JSON.parse(localStorage.getItem(ORDERS_KEY)) || [];
  } catch {
    return [];
  }
}

function saveOrders(list) {
  localStorage.setItem(ORDERS_KEY, JSON.stringify(list));
  ordersCountEl.textContent = String(list.length);
}

function setMsg(el, text, isErr = false) {
  el.textContent = text;
  el.className = "msg" + (isErr ? " err" : "");
}

function renderPackages() {
  packagesEl.innerHTML = "";
  PACKAGES.forEach((pkg) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pkg" + (selectedPkg.id === pkg.id ? " active" : "");
    btn.innerHTML = `
      ${pkg.hit ? `<span class="badge-hit">HIT</span>` : ""}
      <span class="uc">${pkg.uc}</span>
      <span class="price">${pkg.price}</span>
    `;
    btn.addEventListener("click", () => {
      selectedPkg = pkg;
      renderPackages();
    });
    packagesEl.appendChild(btn);
  });
}

function renderPayTab() {
  const order = getOrders().find((o) => String(o.id) === String(activeOrderId));
  if (!order) {
    noActiveOrderEl.classList.remove("hidden");
    payCardEl.classList.add("hidden");
    return;
  }
  noActiveOrderEl.classList.add("hidden");
  payCardEl.classList.remove("hidden");
  payOrderTitleEl.textContent = `#${order.id} • ${order.uc}`;
  payAmountEl.textContent = order.price;
  receiptDataUrl = order.receipt || null;
  if (receiptDataUrl) {
    receiptPreviewEl.src = receiptDataUrl;
    receiptPreviewEl.classList.remove("hidden");
  } else {
    receiptPreviewEl.classList.add("hidden");
  }
  setMsg(payMsgEl, "");
}

function renderOrders() {
  const orders = getOrders();
  ordersCountEl.textContent = String(orders.length);

  if (!orders.length) {
    ordersListEl.innerHTML = `<div class="card muted-center">Hozircha zakaslar yo‘q.</div>`;
    return;
  }

  ordersListEl.innerHTML = orders
    .map((o) => {
      const badgeClass = o.status === "Tekshirilmoqda" ? "st-checking" : "st-pending";
      return `
        <div class="order-card">
          <div class="order-top">
            <span>${o.uc} — ${o.price}</span>
            <span class="badge ${badgeClass}">${o.status}</span>
          </div>
          <div>PUBG ID: <b>${o.pubgId}</b></div>
          ${o.note ? `<div>Izoh: ${o.note}</div>` : ""}
          ${o.receipt ? `<img class="order-thumb" src="${o.receipt}" alt="Chek" />` : ""}
          <div class="order-meta">#${o.id} • ${o.date}</div>
        </div>
      `;
    })
    .join("");
}

orderBtn.addEventListener("click", () => {
  const pubgId = pubgIdEl.value.trim();
  const note = noteEl.value.trim();

  if (pubgId.length < 6) {
    setMsg(msgEl, "To‘g‘ri PUBG ID kiriting (kamida 6 ta raqam).", true);
    return;
  }

  const orders = getOrders();
  const order = {
    id: Math.floor(1000 + Math.random() * 9000),
    clientToken,
    pubgId,
    uc: selectedPkg.uc,
    price: selectedPkg.price,
    note,
    receipt: null,
    status: "Kutilmoqda",
    date: new Date().toLocaleString("uz-UZ")
  };

  orders.unshift(order);
  saveOrders(orders);
  activeOrderId = String(order.id);
  localStorage.setItem(ACTIVE_KEY, activeOrderId);

  pubgIdEl.value = "";
  noteEl.value = "";
  setMsg(msgEl, `Zakas #${order.id} yaratildi. To‘lov bo‘limiga o‘tilmoqda...`);
  setTimeout(() => switchTab("pay"), 350);
});

copyCardBtn.addEventListener("click", async () => {
  const txt = cardNumberEl.textContent.replace(/\s+/g, "");
  try {
    await navigator.clipboard.writeText(txt);
    setMsg(payMsgEl, "Karta raqami nusxalandi.");
  } catch {
    setMsg(payMsgEl, "Karta raqamini qo‘lda nusxalang.", true);
  }
});

receiptInputEl.addEventListener("change", () => {
  const file = receiptInputEl.files && receiptInputEl.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    receiptDataUrl = String(reader.result);
    receiptPreviewEl.src = receiptDataUrl;
    receiptPreviewEl.classList.remove("hidden");
  };
  reader.readAsDataURL(file);
});

submitReceiptBtn.addEventListener("click", () => {
  if (!receiptDataUrl) {
    setMsg(payMsgEl, "Avval chek rasmini tanlang.", true);
    return;
  }
  const orders = getOrders();
  const idx = orders.findIndex((o) => String(o.id) === String(activeOrderId));
  if (idx === -1) return;

  orders[idx].receipt = receiptDataUrl;
  orders[idx].status = "Tekshirilmoqda";
  saveOrders(orders);
  setMsg(payMsgEl, "Chek biriktirildi (test rejimi). Holat: Tekshirilmoqda.");
});

clearBtn.addEventListener("click", () => {
  localStorage.removeItem(ORDERS_KEY);
  localStorage.removeItem(ACTIVE_KEY);
  activeOrderId = null;
  ordersCountEl.textContent = "0";
  renderOrders();
  renderPayTab();
});

renderPackages();
renderOrders();
