const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const radar = document.getElementById("radar");
const rctx = radar.getContext("2d");
const stageEl = document.querySelector(".stage");

function fitHiDPI(c, context, w, h) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
}
const VIEW_W = 760;
const VIEW_H = 420;
fitHiDPI(canvas, ctx, VIEW_W, VIEW_H);

const WORLD_W = 2160;
const WORLD_H = 2160;
const GRID = 360;
const ROAD_W = 96;

const SETTINGS_KEY = "uz_vice_settings_hd_v1";
let settings = Object.assign(
  { sound: true, shake: true, radar: true, shadows: true, sens: 1.0 },
  JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}")
);

const CHARACTERS = [
  { id: "street", name: "Ko‘cha Yigiti", color: "#0284c7" },
  { id: "vip", name: "VIP Boss", color: "#f59e0b" },
  { id: "neon", name: "Klub DJ", color: "#ec4899" },
  { id: "spec", name: "Maxsus Agent", color: "#10b981" }
];

const CAR_CATALOG = [
  { model: "Damas", label: "Damas", color: "#f8fafc", maxSpeed: 5.0, price: 0, beast: false },
  { model: "Cobalt", label: "Cobalt", color: "#cbd5e1", maxSpeed: 6.2, price: 0, beast: false },
  { model: "Gentra", label: "Gentra", color: "#1e293b", maxSpeed: 6.8, price: 0, beast: false },
  { model: "Tracker", label: "Tracker", color: "#2563eb", maxSpeed: 7.4, price: 1200, beast: false },
  { model: "Malibu", label: "Malibu", color: "#dc2626", maxSpeed: 8.1, price: 2200, beast: false },
  { model: "Apex V12", label: "🔥 Apex V12 (Vahshiy)", color: "#f59e0b", maxSpeed: 10.6, price: 4500, beast: true },
  { model: "Phantom GTR", label: "⚡ Phantom GTR (Vahshiy)", color: "#ec4899", maxSpeed: 11.4, price: 7500, beast: true }
];

const BUILDINGS = [];
const TREES = [];
for (let gx = 0; gx < WORLD_W; gx += GRID) {
  for (let gy = 0; gy < WORLD_H; gy += GRID) {
    const x = gx + ROAD_W / 2 + 24;
    const y = gy + ROAD_W / 2 + 24;
    const w = GRID - ROAD_W - 48;
    const h = GRID - ROAD_W - 48;
    if (w < 60 || h < 60) continue;
    const isClub = gx === 1080 && gy === 720;
    BUILDINGS.push({
      x, y, w, h,
      wall: isClub ? "#4c1d95" : "#efe6d0",
      roof: isClub ? "#6b21a8" : (gx + gy) % 720 === 0 ? "#475569" : "#5b6b82",
      kind: isClub ? "club" : "paris"
    });
    TREES.push({ x: gx + ROAD_W / 2 + 10, y: gy + ROAD_W / 2 + 10 });
    TREES.push({ x: gx + GRID - ROAD_W / 2 - 10, y: gy + ROAD_W / 2 + 10 });
  }
}

const CLUB_DOOR = { x: 1260, y: 1040, r: 34 };

let cash = Number(localStorage.getItem("uz_vice_cash") || 1500);
let ownedModels = JSON.parse(localStorage.getItem("uz_vice_cars") || '["Damas","Cobalt","Gentra"]');
let selectedChar = localStorage.getItem("uz_vice_char") || "street";

const weapons = {
  pistol: { name: "Pistolet", ammo: Infinity, damage: 28, cooldown: 220 },
  ak: { name: "Kalashnikov (AK)", ammo: 180, damage: 22, cooldown: 95 }
};
let currentGun = "pistol";
let minesCount = 3;
let lastShot = 0;

let hp = 100;
let wanted = 0;
let wantedDecayTimer = 0;

const player = { x: 540, y: 540, r: 12, angle: 0, inCarId: null, insideClub: false };

const PED_COLORS = ["#f97316", "#22c55e", "#eab308", "#a855f7", "#06b6d4", "#f43f5e", "#334155"];

let cars = [
  { id: 1, model: "Damas", x: 585, y: 520, w: 46, h: 24, angle: 0, vx: 0, vy: 0, ai: false, driverColor: null, braking: false, isPolice: false },
  { id: 2, model: "Cobalt", x: 900, y: 360, w: 50, h: 24, angle: 0, vx: 2.1, vy: 0, ai: true, driverColor: "#f97316", braking: false, isPolice: false },
  { id: 3, model: "Gentra", x: 720, y: 920, w: 50, h: 24, angle: Math.PI / 2, vx: 0, vy: 2.1, ai: true, driverColor: "#22c55e", braking: false, isPolice: false },
  { id: 4, model: "Tracker", x: 1440, y: 720, w: 52, h: 26, angle: Math.PI, vx: -2.0, vy: 0, ai: true, driverColor: "#eab308", braking: false, isPolice: false },
  { id: 5, model: "Malibu", x: 1080, y: 1440, w: 54, h: 25, angle: -Math.PI / 2, vx: 0, vy: -2.2, ai: true, driverColor: "#a855f7", braking: false, isPolice: false },
  { id: 6, model: "Cobalt", x: 1520, y: 360, w: 50, h: 24, angle: Math.PI, vx: -2.0, vy: 0, ai: true, driverColor: "#06b6d4", braking: false, isPolice: false },
  { id: 7, model: "Gentra", x: 360, y: 1260, w: 50, h: 24, angle: 0, vx: 2.0, vy: 0, ai: true, driverColor: "#f43f5e", braking: false, isPolice: false },
  { id: 99, model: "Malibu", x: 1440, y: 360, w: 54, h: 25, angle: Math.PI, vx: 0, vy: 0, ai: true, driverColor: "#1d4ed8", braking: false, isPolice: true }
];

let peds = Array.from({ length: 30 }, (_, i) => ({
  id: i + 1,
  x: 240 + ((i * 211) % 1680),
  y: 240 + ((i * 293) % 1680),
  angle: (i % 4) * (Math.PI / 2),
  speed: 0.85 + (i % 3) * 0.3,
  color: PED_COLORS[i % PED_COLORS.length],
  timer: 70 + (i * 19) % 120,
  enteringCarId: null,
  state: "walk",
  targetCarId: null,
  hitCooldown: 0,
  hp: 60,
  alive: true
}));

let bullets = [];
let mines = [];
let explosions = [];
let pickups = [
  { x: 520, y: 575, type: "ak" },
  { x: 545, y: 575, type: "mine" },
  { x: 1080, y: 740, type: "ak" },
  { x: 1440, y: 1450, type: "mine" }
];

const MISSIONS = [
  { title: "Missiya 1: Champs-Élysées", reward: 700, type: "cp", target: { x: 1080, y: 720, r: 34 } },
  { title: "Missiya 2: Qidiruvdan Qochish", reward: 1200, type: "survive" },
  { title: "Missiya 3: Tungi Klub VIP", reward: 1300, type: "club" },
  { title: "Missiya 4: Katta Aylanma", reward: 1800, type: "cp", target: { x: 1800, y: 1800, r: 34 } }
];
let missionIdx = 0;

const keys = { up: false, down: false, left: false, right: false };

const cashEl = document.getElementById("cash");
const missionEl = document.getElementById("missionTitle");
const gunEl = document.getElementById("weaponName");
const ammoEl = document.getElementById("ammoText");
const minesEl = document.getElementById("minesCount");
const toastEl = document.getElementById("toast");

let lightTimer = 0;
function getTrafficState() {
  const phase = Math.floor(lightTimer / 240) % 4;
  return {
    h: phase === 0 ? "green" : phase === 1 ? "yellow" : "red",
    v: phase === 2 ? "green" : phase === 3 ? "yellow" : "red"
  };
}

function toast(msg) { toastEl.textContent = msg; }

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  radar.style.display = settings.radar ? "block" : "none";
}

function playTone(freq, endFreq, dur, type = "square", vol = 0.04) {
  if (!settings.sound) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ac = new AudioCtx();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), ac.currentTime + dur);
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain); gain.connect(ac.destination);
    osc.start(); osc.stop(ac.currentTime + dur + 0.02);
  } catch {}
}

function shakeCamera() {
  if (!settings.shake || !stageEl) return;
  stageEl.classList.remove("shake");
  void stageEl.offsetWidth;
  stageEl.classList.add("shake");
}

function addWanted(stars) {
  wanted = Math.min(5, Math.max(wanted, stars));
  wantedDecayTimer = 540;
}

function damagePlayer(dmg, reason) {
  hp = Math.max(0, hp - dmg);
  shakeCamera();
  playTone(190, 75, 0.14, "sawtooth", 0.045);
  if (hp <= 0) {
    const fine = Math.min(cash, 300);
    cash -= fine; hp = 100; wanted = 0; player.inCarId = null;
    player.x = 540; player.y = 540;
    toast(`💀 Yiqildingiz (${reason})! Jarima: -$${fine}`);
    syncHud();
  }
}

function syncHud() {
  const stars = wanted > 0 ? " " + "★".repeat(wanted) : "";
  cashEl.textContent = `$${cash}`;
  missionEl.textContent = `${MISSIONS[missionIdx % MISSIONS.length].title}${stars}`;
  const g = weapons[currentGun];
  gunEl.textContent = g.name;
  ammoEl.textContent = Number.isFinite(g.ammo) ? `${g.ammo} • HP:${hp}` : `∞ • HP:${hp}`;
  minesEl.textContent = String(minesCount);
  localStorage.setItem("uz_vice_cash", String(cash));
  localStorage.setItem("uz_vice_cars", JSON.stringify(ownedModels));
  localStorage.setItem("uz_vice_char", selectedChar);
}

function getSpec(model) { return CAR_CATALOG.find((c) => c.model === model) || CAR_CATALOG[0]; }
function getCharSpec() { return CHARACTERS.find((c) => c.id === selectedChar) || CHARACTERS[0]; }
function hitsBuilding(x, y, pad = 12) { return BUILDINGS.some((b) => x > b.x - pad && x < b.x + b.w + pad && y > b.y - pad && y < b.y + b.h + pad); }

function nearRedLight(car, state) {
  const isHoriz = Math.abs(Math.cos(car.angle)) > Math.abs(Math.sin(car.angle));
  const blocked = isHoriz ? state.h !== "green" : state.v !== "green";
  if (!blocked) return false;
  const distX = ((car.x % GRID) + GRID) % GRID;
  const distY = ((car.y % GRID) + GRID) % GRID;
  return isHoriz ? (distX > GRID - 115 && distX < GRID - 55) : (distY > GRID - 115 && distY < GRID - 55);
}

function bindHold(id, prop) {
  const el = document.getElementById(id);
  const on = () => (keys[prop] = true);
  const off = () => (keys[prop] = false);
  el.addEventListener("pointerdown", on);
  el.addEventListener("pointerup", off);
  el.addEventListener("pointerleave", off);
  el.addEventListener("pointercancel", off);
}
bindHold("btnUp", "up"); bindHold("btnDown", "down"); bindHold("btnLeft", "left"); bindHold("btnRight", "right");

document.getElementById("btnSwitchGun").addEventListener("click", () => {
  currentGun = currentGun === "pistol" ? "ak" : "pistol";
  toast(`${weapons[currentGun].name} tanlandi`);
  syncHud();
});

document.getElementById("btnFire").addEventListener("click", () => {
  const now = Date.now();
  const g = weapons[currentGun];
  if (now - lastShot < g.cooldown) return;
  if (currentGun === "ak" && g.ammo <= 0) { currentGun = "pistol"; toast("AK o‘qi tugadi, Pistoletga o‘tildi"); syncHud(); return; }
  lastShot = now;
  if (currentGun === "ak") g.ammo -= 1;
  playTone(currentGun === "ak" ? 520 : 680, 120, 0.08, "square", 0.035);
  bullets.push({
    x: player.x + Math.cos(player.angle) * 18,
    y: player.y + Math.sin(player.angle) * 18,
    vx: Math.cos(player.angle) * 14,
    vy: Math.sin(player.angle) * 14,
    dmg: g.damage, life: 45
  });
  syncHud();
});

document.getElementById("btnMine").addEventListener("click", () => {
  if (minesCount <= 0) return toast("Mina qolmadi!");
  minesCount -= 1;
  mines.push({ x: player.x, y: player.y, armed: 40 });
  toast("Mina qo‘yildi!");
  syncHud();
});

document.getElementById("btnCar").addEventListener("click", () => {
  if (player.inCarId !== null) {
    const c = cars.find((x) => x.id === player.inCarId);
    player.inCarId = null;
    if (c) { c.ai = false; c.driverColor = null; player.x = c.x + Math.cos(c.angle + 1.57) * 34; player.y = c.y + Math.sin(c.angle + 1.57) * 34; }
    toast("Mashinadan tushdingiz");
    return;
  }
  const near = cars.find((c) => !c.isPolice && Math.hypot(c.x - player.x, c.y - player.y) < 78);
  if (near) {
    if (near.driverColor) {
      peds.push({
        id: Date.now(), x: near.x + Math.cos(near.angle + 1.57) * 24, y: near.y + Math.sin(near.angle + 1.57) * 24,
        angle: 0, speed: 2.55, color: near.driverColor, timer: 120, enteringCarId: null,
        state: "chase_car", targetCarId: near.id, hitCooldown: 0, hp: 80, alive: true
      });
      addWanted(1);
      playTone(300, 560, 0.16, "sawtooth", 0.04);
      toast("🚨 Mashina o‘g‘irlandi! Egasi ortingizdan quvyapti!");
    }
    near.ai = false; near.driverColor = getCharSpec().color; player.inCarId = near.id;
    syncHud();
  } else toast("Yaqinda mashina yo‘q");
});

document.getElementById("btnClub").addEventListener("click", () => {
  const d = Math.hypot(player.x - CLUB_DOOR.x, player.y - CLUB_DOOR.y);
  if (d < 85) {
    player.insideClub = !player.insideClub;
    if (player.insideClub) { cash += 350; playTone(440, 880, 0.22, "triangle", 0.04); toast("🪩 Tungi Klubga kirdingiz! VIP bonus +$350"); syncHud(); }
    else toast("Klubdan chiqdingiz");
  } else toast("Tungi Klub eshigiga yaqinlashing");
});

// Garaj & Personaj
const garageModal = document.getElementById("garageModal");
const garageList = document.getElementById("garageList");
const charList = document.getElementById("charList");

function renderGarage() {
  charList.innerHTML = "";
  CHARACTERS.forEach((ch) => {
    const active = selectedChar === ch.id;
    const row = document.createElement("div");
    row.className = "car-item";
    row.innerHTML = `<div><b>${ch.name}</b></div><button type="button">${active ? "Tanlangan" : "Tanlash"}</button>`;
    row.querySelector("button").addEventListener("click", () => { selectedChar = ch.id; syncHud(); renderGarage(); toast(`Personaj: ${ch.name}`); });
    charList.appendChild(row);
  });
  garageList.innerHTML = "";
  CAR_CATALOG.forEach((item) => {
    const owned = ownedModels.includes(item.model);
    const row = document.createElement("div");
    row.className = "car-item";
    row.innerHTML = `<div><b>${item.label}</b><br/><small>Tezlik: ${item.maxSpeed} • ${owned ? "Sizniki" : "$" + item.price}</small></div><button type="button">${owned ? "Chaqirish" : "Sotib olish"}</button>`;
    row.querySelector("button").addEventListener("click", () => {
      if (!owned) { if (cash < item.price) return toast("Pul yetarli emas!"); cash -= item.price; ownedModels.push(item.model); }
      const newCar = { id: Date.now(), model: item.model, x: player.x + 36, y: player.y, w: item.beast ? 58 : 50, h: item.beast ? 28 : 24, angle: player.angle, vx: 0, vy: 0, ai: false, driverColor: getCharSpec().color, braking: false, isPolice: false };
      cars.push(newCar); player.inCarId = newCar.id; garageModal.classList.add("hidden"); syncHud();
    });
    garageList.appendChild(row);
  });
}
document.getElementById("btnGarage").addEventListener("click", () => { renderGarage(); garageModal.classList.remove("hidden"); });
document.getElementById("closeGarage").addEventListener("click", () => garageModal.classList.add("hidden"));

// Xarita
const mapModal = document.getElementById("mapModal");
const bigMap = document.getElementById("bigMap");
const bctx = bigMap ? bigMap.getContext("2d") : null;

function drawBigMap() {
  if (!bctx) return;
  bctx.clearRect(0, 0, bigMap.width, bigMap.height);
  bctx.fillStyle = "#334155"; bctx.fillRect(0, 0, bigMap.width, bigMap.height);
  const sx = bigMap.width / WORLD_W; const sy = bigMap.height / WORLD_H;

  bctx.fillStyle = "#475569";
  for (let i = 0; i <= WORLD_W; i += GRID) {
    bctx.fillRect((i - ROAD_W / 2) * sx, 0, ROAD_W * sx, bigMap.height);
    bctx.fillRect(0, (i - ROAD_W / 2) * sy, bigMap.width, ROAD_W * sy);
  }
  BUILDINGS.forEach((b) => { bctx.fillStyle = b.kind === "club" ? "#a21caf" : "#cbd5e1"; bctx.fillRect(b.x * sx, b.y * sy, b.w * sx, b.h * sy); });

  const m = MISSIONS[missionIdx % MISSIONS.length];
  if (m.type === "cp") {
    bctx.strokeStyle = "#22c55e"; bctx.lineWidth = 2; bctx.setLineDash([4, 4]);
    bctx.beginPath(); bctx.moveTo(player.x * sx, player.y * sy); bctx.lineTo(m.target.x * sx, m.target.y * sy); bctx.stroke();
    bctx.setLineDash([]);
    bctx.beginPath(); bctx.arc(m.target.x * sx, m.target.y * sy, 7, 0, Math.PI * 2); bctx.fillStyle = "#22c55e"; bctx.fill();
  }
  bctx.beginPath(); bctx.arc(CLUB_DOOR.x * sx, CLUB_DOOR.y * sy, 6, 0, Math.PI * 2); bctx.fillStyle = "#f472b6"; bctx.fill();
  cars.filter((c) => c.isPolice).forEach((c) => { bctx.beginPath(); bctx.arc(c.x * sx, c.y * sy, 5, 0, Math.PI * 2); bctx.fillStyle = "#ef4444"; bctx.fill(); });
  bctx.beginPath(); bctx.arc(player.x * sx, player.y * sy, 6.5, 0, Math.PI * 2); bctx.fillStyle = "#38bdf8"; bctx.fill();
}
function openMap() { drawBigMap(); mapModal.classList.remove("hidden"); }
document.getElementById("btnMap").addEventListener("click", openMap);
radar.addEventListener("click", openMap);
document.getElementById("closeMap").addEventListener("click", () => mapModal.classList.add("hidden"));

// Nastroyka
const settingsModal = document.getElementById("settingsModal");
const toggleSoundBtn = document.getElementById("toggleSound");
const toggleShakeBtn = document.getElementById("toggleShake");
const toggleRadarBtn = document.getElementById("toggleRadar");
const toggleShadowsBtn = document.getElementById("toggleShadows");
const sensRange = document.getElementById("sensRange");
const sensVal = document.getElementById("sensVal");

function syncSettingsUI() {
  toggleSoundBtn.textContent = settings.sound ? "Yoqilgan" : "O‘chiq";
  toggleShakeBtn.textContent = settings.shake ? "Yoqilgan" : "O‘chiq";
  toggleRadarBtn.textContent = settings.radar ? "Ko‘rinadi" : "Yashirin";
  toggleShadowsBtn.textContent = settings.shadows ? "Yoqilgan" : "O‘chiq";
  sensRange.value = String(settings.sens);
  sensVal.textContent = Number(settings.sens).toFixed(1) + "x";
  saveSettings();
}
document.getElementById("btnSettings").addEventListener("click", () => { syncSettingsUI(); settingsModal.classList.remove("hidden"); });
document.getElementById("closeSettings").addEventListener("click", () => settingsModal.classList.add("hidden"));
toggleSoundBtn.addEventListener("click", () => { settings.sound = !settings.sound; syncSettingsUI(); });
toggleShakeBtn.addEventListener("click", () => { settings.shake = !settings.shake; syncSettingsUI(); });
toggleRadarBtn.addEventListener("click", () => { settings.radar = !settings.radar; syncSettingsUI(); });
toggleShadowsBtn.addEventListener("click", () => { settings.shadows = !settings.shadows; syncSettingsUI(); });
sensRange.addEventListener("input", () => { settings.sens = Number(sensRange.value); syncSettingsUI(); });
document.getElementById("resetSaveBtn").addEventListener("click", () => {
  localStorage.removeItem("uz_vice_cash"); localStorage.removeItem("uz_vice_cars"); localStorage.removeItem("uz_vice_char");
  cash = 1500; ownedModels = ["Damas", "Cobalt", "Gentra"]; selectedChar = "street"; hp = 100; wanted = 0;
  syncHud(); toast("Progress tozalandi!");
});

function update() {
  lightTimer += 1;
  const lightState = getTrafficState();

  if (wanted > 0) {
    wantedDecayTimer -= 1;
    if (wantedDecayTimer <= 0) { wanted -= 1; wantedDecayTimer = 480; syncHud(); }
  }

  const activeCar = player.inCarId !== null ? cars.find((c) => c.id === player.inCarId) : null;
  const playerSpeed = activeCar ? Math.hypot(activeCar.vx, activeCar.vy) : 0;

  cars.forEach((c) => {
    if (c.id === player.inCarId) { c.braking = false; return; }
    if (c.isPolice && wanted > 0) {
      const ang = Math.atan2(player.y - c.y, player.x - c.x); c.angle = ang;
      const nx = c.x + Math.cos(ang) * 3.8; const ny = c.y + Math.sin(ang) * 3.8;
      if (!hitsBuilding(nx, c.y, 18)) c.x = nx; if (!hitsBuilding(c.x, ny, 18)) c.y = ny;
      if (Math.hypot(player.x - c.x, player.y - c.y) < 42 && lightTimer % 45 === 0) damagePlayer(8, "Politsiya");
      return;
    }
    if (!c.ai || !c.driverColor) { c.braking = false; return; }

    const frontX = c.x + Math.cos(c.angle) * 58; const frontY = c.y + Math.sin(c.angle) * 58;
    const blocked = (player.inCarId === null && Math.hypot(player.x - frontX, player.y - frontY) < 42)
      || peds.some((p) => p.alive && Math.hypot(p.x - frontX, p.y - frontY) < 34)
      || cars.some((o) => o.id !== c.id && Math.hypot(o.x - frontX, o.y - frontY) < 44)
      || nearRedLight(c, lightState);
    if (blocked) { c.braking = true; return; }
    c.braking = false;

    const nx = c.x + Math.cos(c.angle) * 2.15; const ny = c.y + Math.sin(c.angle) * 2.15;
    if (nx < 50 || nx > WORLD_W - 50 || hitsBuilding(nx, c.y, 20)) c.angle += Math.PI / 2;
    else if (ny < 50 || ny > WORLD_H - 50 || hitsBuilding(c.x, ny, 20)) c.angle += Math.PI / 2;
    else { c.x = nx; c.y = ny; }
  });

  for (let i = peds.length - 1; i >= 0; i--) {
    const p = peds[i];
    if (!p.alive) continu
