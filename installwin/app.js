"use strict";
/* ================= UTIL & STATE ================= */
const $ = (s, c) => (c || document).querySelector(s);
const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
const screenEl = $("#screen");
const pad2 = (n) => String(n).padStart(2, "0");
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
let timers = [];
const after = (ms, fn) => {
  const t = setTimeout(fn, ms);
  timers.push(["t", t]);
  return t;
};
const every = (ms, fn) => {
  const t = setInterval(fn, ms);
  timers.push(["i", t]);
  return t;
};
const clearTimers = () => {
  timers.forEach((x) =>
    x[0] === "t" ? clearTimeout(x[1]) : clearInterval(x[1]),
  );
  timers = [];
};
const wait = (ms) => new Promise((r) => after(ms, r));

const S = {
  phase: "off",
  plugged: false,
  installed: false,
  boot1: "ssd",
  gen: 0,
  user: { name: "", password: "" },
  instDate: null,
  edition: "Windows 11 Pro",
  wall: "bloom",
  netDriver: false,
  wifiOn: false,
  wifiSSID: "",
  btOn: false,
  lang: "English (United States)",
  timeFmt: "Indonesian (Indonesia)",
  kbd: "US",
  drives: [
    {
      letter: "C",
      label: "Local Disk (C:) \u2014 Windows",
      totalMB: 523289,
      usedMB: 17203,
    },
  ],
  devName: "DESKTOP-" + Math.random().toString(36).slice(2, 9).toUpperCase(),
};
const isOnline = () => Boolean(S.netDriver && S.wifiOn && S.wifiSSID);
let VOL = 1;
let DF = { files: {}, folders: [] };
let openApps = new Set();
let zTop = 30;

function setScreen(html, cls) {
  screenEl.className = cls || "";
  screenEl.innerHTML = html;
}
function newPhase(p) {
  S.gen++;
  clearTimers();
  S.phase = p;
  $("#ledPwr").classList.toggle("on", p !== "off");
  $("#btnPower").classList.toggle("idle", p === "off");
  syncPort();
}
function hint(t) {
  $("#hint").textContent = t;
}
function syncPort() {
  const p = $("#port");
  if (p) p.classList.toggle("need", !S.plugged && !S.installed);
}

/* ================= AUDIO ================= */
let AC = null;
function audio() {
  if (!AC) {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {}
  }
  if (AC && AC.state === "suspended") AC.resume();
  return AC;
}
function tone(f, d, type, vol, delay) {
  const ac = audio();
  if (!ac) return;
  type = type || "sine";
  vol = (vol == null ? 0.14 : vol) * VOL;
  const t = ac.currentTime + (delay || 0);
  const o = ac.createOscillator(),
    g = ac.createGain();
  o.type = type;
  o.frequency.value = f;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g);
  g.connect(ac.destination);
  o.start(t);
  o.stop(t + d + 0.06);
}
const beep = () => tone(1046.5, 0.085, "square", 0.1);
const saveBeep = () => {
  tone(1046.5, 0.07, "square", 0.09);
  tone(1318.5, 0.1, "square", 0.09, 0.11);
};
const errBeep = () => tone(180, 0.3, "sawtooth", 0.1);
const plugSnd = () => {
  tone(150, 0.05, "triangle", 0.22);
  tone(2200, 0.03, "square", 0.05, 0.015);
};
const unplugSnd = () => tone(220, 0.06, "triangle", 0.14);
const chime = () =>
  [
    [523.25, 0],
    [659.25, 0.14],
    [783.99, 0.28],
    [1046.5, 0.42],
  ].forEach((x) => tone(x[0], 1.1, "sine", 0.085, x[1]));

/* ================= IKON & FLUENT RING ================= */
function wlogo(size, color, grad) {
  const g = Math.max(1, Math.round(size * 0.09));
  return `<div class="wlogo ${grad ? "grad" : ""}" style="width:${size}px;height:${size}px;gap:${g}px;--sq:${color || "#0078D4"}"><i></i><i></i><i></i><i></i></div>`;
}
function ring(size, color) {
  return `<div class="ring" style="width:${size}px;height:${size}px;--ring:${color || "#fff"}"><svg viewBox="0 0 44 44" width="${size}" height="${size}"><circle cx="22" cy="22" r="18"/></svg></div>`;
}
function bootScreen(label) {
  return `<div class="bootwrap">${wlogo(86, "#0078D4", true)}${ring(42, "#fff")}${label ? `<div class="bootlabel">${label}</div>` : ""}</div>`;
}
function avatarHTML(sz) {
  return `<div class="avatar" style="width:${sz}px;height:${sz}px;font-size:${Math.round(sz * 0.42)}px">${esc((S.user.name || "U")[0].toUpperCase())}</div>`;
}

const ICON = {
  power: `<svg viewBox="0 0 16 16" fill="none" width="17" height="17"><path d="M8 1.8v5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M4.5 4.2a5.3 5.3 0 1 0 7 0" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`,
  restart: `<svg viewBox="0 0 16 16" fill="none" width="17" height="17"><path d="M13.2 8a5.2 5.2 0 1 1-1.9-4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M13.6 1.6v3.2h-3.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  magnify: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><circle cx="6.8" cy="6.8" r="4.6" stroke="#5c6b7a" stroke-width="1.6"/><path d="M10.4 10.4l3.6 3.6" stroke="#5c6b7a" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  wifi: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M1.6 6Q8 -.6 14.4 6" stroke="#3c3c3c" stroke-width="1.7" fill="none" stroke-linecap="round"/><path d="M3.9 8.7Q8 4.6 12.1 8.7" stroke="#3c3c3c" stroke-width="1.7" fill="none" stroke-linecap="round"/><circle cx="8" cy="12" r="1.7" fill="#3c3c3c"/></svg>`,
  vol: `<svg width="16" height="16" viewBox="0 0 16 16"><path d="M2.2 6.4h2.6L8.8 3v10L4.8 9.6H2.2z" fill="#3c3c3c"/><path d="M10.6 5.4c1 .6 1.7 1.5 1.7 2.6s-.7 2-1.7 2.6" stroke="#3c3c3c" fill="none" stroke-width="1.4" stroke-linecap="round"/></svg>`,
  batt: `<svg width="16" height="16" viewBox="0 0 16 16"><rect x="1" y="4.5" width="12.5" height="7" rx="1.5" fill="none" stroke="#3c3c3c"/><rect x="2.4" y="6" width="8.4" height="4" rx=".7" fill="#3c3c3c"/><rect x="14" y="6.4" width="1.4" height="3.2" rx=".5" fill="#3c3c3c"/></svg>`,
  bt: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M8 1.5v13M8 8l4.2-3.4M8 8l4.2 3.4M8 1.5L5 4.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  chev: `<svg width="12" height="8" viewBox="0 0 12 8" fill="none"><path d="M1 6.5L6 1.5l5 5" stroke="#3c3c3c" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  back: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M10 3L5 8l5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  go: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 8h9" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><path d="M8.5 4l4 4-4 4" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  wmin: `<svg width="10" height="10" viewBox="0 0 10 10"><path d="M0 5h10" stroke="currentColor" stroke-width="1"/></svg>`,
  wmax: `<svg width="10" height="10" viewBox="0 0 10 10"><rect x=".7" y=".7" width="8.6" height="8.6" fill="none" stroke="currentColor" stroke-width="1.1"/></svg>`,
  wclose: `<svg width="10" height="10" viewBox="0 0 10 10"><path d="M0 0l10 10M10 0L0 10" stroke="currentColor" stroke-width="1.1"/></svg>`,
  lock: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none"><rect x="3.4" y="7" width="9.2" height="7" rx="1.6" fill="#5c6b7a"/><path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7" stroke="#5c6b7a" stroke-width="1.6"/></svg>`,
  warn: `<svg width="16" height="16" viewBox="0 0 16 16" style="flex:0 0 auto"><path d="M8 1.4L14.8 13.6H1.2L8 1.4z" fill="#D97706"/><path d="M8 5.6v3.6M8 11.2v.8" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  ok: `<svg width="16" height="16" viewBox="0 0 16 16" style="flex:0 0 auto"><circle cx="8" cy="8" r="7" fill="#16A34A"/><path d="M4.8 8.2l2.1 2.1 4.3-4.5" stroke="#fff" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  setupInstall: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="13" rx="2" stroke="currentColor" stroke-width="1.8"/><path d="M8 20h8M12 17v3M12 7.5v5m0 0l-2.2-2.2M12 12.5l2.2-2.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  setupRepair: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M14.7 6.3a4.5 4.5 0 0 0-6.2 5.4L4 16.2a1.6 1.6 0 0 0 2.3 2.3l4.5-4.5a4.5 4.5 0 0 0 5.4-6.2l-2.5 2.5-1.9-.6-.6-1.9 2.5-2.5z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>`,
};

const AI = {
  explorer: `<svg viewBox="0 0 48 48"><path d="M6 12c0-1.7 1.3-3 3-3h10l5 5h15c1.7 0 3 1.3 3 3v18c0 1.7-1.3 3-3 3H9c-1.7 0-3-1.3-3-3V12z" fill="#FFC642"/><path d="M6 18h36v15c0 1.7-1.3 3-3 3H9c-1.7 0-3-1.3-3-3V18z" fill="#FFD970"/></svg>`,
  edge: `<svg viewBox="0 0 48 48"><defs><linearGradient id="eg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0F92E8"/><stop offset="1" stop-color="#12B7A5"/></linearGradient></defs><circle cx="24" cy="24" r="21" fill="url(#eg)"/><path d="M13 27c1.5 6.5 7 9 12 8 5-1 8-4.5 8.5-9H27c-.4 3-3 5-6 5-4 0-6.5-2-7-6h16.7c.2-8-5-13-11.7-13-6.8 0-12.5 5-12.5 12.5 0 .8.1 1.7.3 2.5z" fill="#fff" opacity=".92"/></svg>`,
  terminal: `<svg viewBox="0 0 48 48"><rect x="6" y="8" width="36" height="32" rx="4" fill="#1B1F26"/><path d="M13 18l7 6-7 6" stroke="#9EE6FF" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="24" y="29" width="11" height="3" rx="1.5" fill="#9EE6FF"/></svg>`,
  notepad: `<svg viewBox="0 0 48 48"><rect x="9" y="6" width="30" height="36" rx="3" fill="#fff" stroke="#C9D3DC" stroke-width="1.5"/><rect x="9" y="6" width="30" height="8" rx="3" fill="#2B6FC2"/><rect x="14" y="20" width="20" height="2.5" rx="1.2" fill="#8AA0B5"/><rect x="14" y="27" width="20" height="2.5" rx="1.2" fill="#8AA0B5"/><rect x="14" y="34" width="12" height="2.5" rx="1.2" fill="#8AA0B5"/></svg>`,
  settings: `<svg viewBox="0 0 48 48"><g fill="#5B6570"><rect x="21" y="6" width="6" height="36" rx="3"/><rect x="21" y="6" width="6" height="36" rx="3" transform="rotate(45 24 24)"/><rect x="21" y="6" width="6" height="36" rx="3" transform="rotate(90 24 24)"/><rect x="21" y="6" width="6" height="36" rx="3" transform="rotate(135 24 24)"/><circle cx="24" cy="24" r="13"/></g><circle cx="24" cy="24" r="6" fill="#F3F3F3"/></svg>`,
  devmgmt: `<svg viewBox="0 0 48 48"><rect x="6" y="8" width="36" height="25" rx="3" fill="#2B6FC2"/><rect x="10" y="12" width="28" height="17" rx="1.5" fill="#DCEEFF"/><rect x="19" y="33" width="10" height="4" fill="#3B5B82"/><rect x="14" y="37" width="20" height="3.5" rx="1.7" fill="#3B5B82"/><rect x="26" y="20" width="16" height="16" rx="3" fill="#1E293B" stroke="#fff" stroke-width="1.5"/><rect x="30" y="24" width="8" height="8" rx="1" fill="#38BDF8"/></svg>`,
  mail: `<svg viewBox="0 0 48 48"><rect x="6" y="12" width="36" height="26" rx="3" fill="#fff" stroke="#B9C4CE" stroke-width="1.5"/><path d="M8 14l16 12 16-12" fill="none" stroke="#2B6FC2" stroke-width="2.5"/></svg>`,
  calendar: (d) =>
    `<svg viewBox="0 0 48 48"><rect x="7" y="9" width="34" height="32" rx="4" fill="#fff" stroke="#C9D3DC" stroke-width="1.5"/><rect x="7" y="9" width="34" height="9" rx="4" fill="#2B6FC2"/><text x="24" y="37" font-size="16" text-anchor="middle" fill="#444" font-family="Noto Sans, sans-serif">${d}</text></svg>`,
  store: `<svg viewBox="0 0 48 48"><path d="M17 18h14l3.2 21.4c.2 1.5-1 2.6-2.4 2.6H16.2c-1.4 0-2.6-1.1-2.4-2.6L17 18z" fill="#1F6FBF"/><path d="M19.5 18c0-6 2.2-9 4.5-9s4.5 3 4.5 9" fill="none" stroke="#1F6FBF" stroke-width="3"/><rect x="20" y="26" width="8" height="8" rx="1" fill="#fff"/></svg>`,
  photos: `<svg viewBox="0 0 48 48"><rect x="7" y="9" width="34" height="30" rx="4" fill="#EAF3FB" stroke="#C9D3DC" stroke-width="1.5"/><circle cx="17" cy="18" r="4" fill="#F5C542"/><path d="M10 34l10-11 7 7 5-5 6 9z" fill="#4C9E5F"/></svg>`,
  pc: `<svg viewBox="0 0 48 48"><rect x="6" y="8" width="36" height="26" rx="3" fill="#3D77B5"/><rect x="10" y="12" width="28" height="18" rx="1.5" fill="#BFD9F2"/><rect x="20" y="34" width="8" height="5" fill="#345C8C"/><rect x="14" y="39" width="20" height="4" rx="2" fill="#345C8C"/></svg>`,
  recycle: `<svg viewBox="0 0 48 48"><path d="M13 15h22l-2.6 25.2c-.2 1.6-1.5 2.8-3.1 2.8H18.7c-1.6 0-2.9-1.2-3.1-2.8L13 15z" fill="#9FB6C6" opacity=".6" stroke="#5E7488" stroke-width="1.5"/><rect x="11" y="9" width="26" height="5" rx="2.5" fill="#5E7488"/><path d="M19 20l1 18M24 20v18M29 20l-1 18" stroke="#5E7488" stroke-width="1.6" opacity=".6"/></svg>`,
  folder: `<svg viewBox="0 0 48 48"><path d="M6 12c0-1.7 1.3-3 3-3h10l5 5h15c1.7 0 3 1.3 3 3v18c0 1.7-1.3 3-3 3H9c-1.7 0-3-1.3-3-3V12z" fill="#FFC642"/><path d="M6 18h36v15c0 1.7-1.3 3-3 3H9c-1.7 0-3-1.3-3-3V18z" fill="#FFD970"/></svg>`,
  txt: `<svg viewBox="0 0 48 48"><path d="M12 6h16l8 8v28H12z" fill="#fff" stroke="#B9C4CE" stroke-width="1.5"/><path d="M28 6v8h8" fill="none" stroke="#B9C4CE" stroke-width="1.5"/><path d="M17 22h14M17 28h14M17 34h9" stroke="#7C93A8" stroke-width="2"/></svg>`,
  drive: `<svg viewBox="0 0 48 48"><rect x="6" y="16" width="36" height="16" rx="3" fill="#C9D4DE"/><circle cx="37" cy="24" r="3" fill="#5E7488"/><rect x="10" y="21" width="18" height="6" rx="3" fill="#8FA3B3"/></svg>`,
  usbd: `<svg viewBox="0 0 48 48"><rect x="17" y="4" width="14" height="30" rx="4" fill="#3A3F47"/><rect x="21" y="34" width="6" height="8" fill="#B9C1CB"/><rect x="21" y="38" width="6" height="4" fill="#7a828c"/><rect x="21" y="10" width="6" height="6" rx="1" fill="#39c5ff"/></svg>`,
  taskview: `<svg viewBox="0 0 48 48"><rect x="6" y="10" width="26" height="20" rx="3" fill="#2B6FC2"/><rect x="17" y="19" width="26" height="20" rx="3" fill="#7AA8E0"/></svg>`,
  widgets: `<svg viewBox="0 0 48 48"><rect x="7" y="7" width="15" height="15" rx="4" fill="#2B6FC2"/><rect x="27" y="7" width="15" height="15" rx="4" fill="#5FA6E8"/><rect x="7" y="27" width="15" height="15" rx="4" fill="#12A5B0"/><rect x="27" y="27" width="15" height="15" rx="4" fill="#E8A33D"/></svg>`,
};

/* Wallpaper "Bloom" */
const WALL = `<svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="wb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9DD1F3"/><stop offset=".45" stop-color="#6FB0E7"/><stop offset="1" stop-color="#3F88CF"/></linearGradient>
<linearGradient id="wpa" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#4C93DE"/><stop offset="1" stop-color="#CFE9FB"/></linearGradient>
<linearGradient id="wpb" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#8C77D6"/><stop offset="1" stop-color="#BFD9F5"/></linearGradient>
<linearGradient id="wpc" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#3E7FC9"/><stop offset="1" stop-color="#9CC9EF"/></linearGradient>
<filter id="wf" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="16"/></filter>
<filter id="wf2" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="48"/></filter>
</defs>
<rect width="1920" height="1080" fill="url(#wb)"/>
<ellipse cx="960" cy="560" rx="780" ry="500" fill="#F2F9FF" opacity=".28" filter="url(#wf2)"/>
<g filter="url(#wf)">
<path d="M960 540 C 730 330, 830 70, 1180 150 C 1050 380, 995 470, 960 540 Z" fill="url(#wpa)" opacity=".85"/>
<path d="M960 540 C 730 330, 830 70, 1180 150 C 1050 380, 995 470, 960 540 Z" fill="url(#wpb)" opacity=".55" transform="rotate(72 960 540)"/>
<path d="M960 540 C 730 330, 830 70, 1180 150 C 1050 380, 995 470, 960 540 Z" fill="url(#wpc)" opacity=".6" transform="rotate(150 960 540)"/>
<path d="M960 540 C 730 330, 830 70, 1180 150 C 1050 380, 995 470, 960 540 Z" fill="url(#wpa)" opacity=".5" transform="rotate(215 960 540)"/>
<path d="M960 540 C 730 330, 830 70, 1180 150 C 1050 380, 995 470, 960 540 Z" fill="url(#wpb)" opacity=".45" transform="rotate(285 960 540)"/>
<path d="M960 540 C 850 470, 870 330, 1010 330 C 955 430, 955 500, 960 540 Z" fill="#EAF5FE" opacity=".85"/>
<path d="M960 540 C 850 470, 870 330, 1010 330 C 955 430, 955 500, 960 540 Z" fill="#D5E9FB" opacity=".7" transform="rotate(140 960 540)"/>
</g>
<circle cx="960" cy="540" r="70" fill="#F6FBFF" opacity=".9" filter="url(#wf)"/>
</svg>`;

/* ================= SIKLUS POWER / POST ================= */
function powerOn() {
  if (S.phase !== "off") return;
  audio();
  newPhase("post");
  runPost();
}
function shutdownPC() {
  if (S.phase === "off") return;
  audio();
  screenEl.classList.add("offflash");
  after(420, () => {
    newPhase("off");
    screenEl.classList.remove("offflash");
    setScreen("", "t-black");
    hint(
      "PC dimatikan. Tekan tombol Power di bezel (atau tombol P) untuk menyalakannya lagi.",
    );
  });
}
function screenOffFlash(cb) {
  screenEl.classList.add("offflash");
  after(330, () => {
    screenEl.classList.remove("offflash");
    setScreen("", "t-black");
    cb();
  });
}
function restartPC() {
  if (S.phase === "off") return;
  audio();
  screenOffFlash(() => {
    newPhase("post");
    runPost();
  });
}

function postLines() {
  const L = [
    "",
    "Initializing USB Controllers ... Done",
    "Detecting SATA Port 0 ... VM-SSD-512GB",
  ];
  if (S.plugged) L.push("Detecting USB ... Voyager USB 3.0 64GB");
  L.push("Memory Testing ... 16384 MB OK");
  return L;
}
function addPostLine(t) {
  const b = $("#postlines");
  if (b) b.insertAdjacentHTML("beforeend", `<div>${t}</div>`);
}

function postHint() {
  if (S.boot1 === "usb" && S.plugged) {
    if (S.installed)
      hint(
        "Perhatian: Windows sudah terinstal, tetapi Boot Priority #1 masih USB & flashdisk masih terpasang! Cabut flashdisk (klik di port USB) atau tekan F8 / DEL agar boot ke SSD.",
      );
    else
      hint(
        "Boot priority #1 = USB \u2713 \u2014 PC otomatis masuk installer Windows 11 setelah POST. (F8 = pilih manual, DEL = BIOS.)",
      );
  } else if (S.installed) {
    hint(
      "Booting Windows 11 dari VM-SSD 512GB\u2026 (Tekan DEL untuk BIOS atau F8 untuk Boot Menu.)",
    );
  } else if (S.plugged) {
    hint(
      "USB terdeteksi. Tekan DEL (BIOS) atau F8 (Boot Menu) untuk boot dari flashdisk.",
    );
  } else {
    hint(
      "PC ini belum punya OS. Seret / KLIK flashdisk installer di rak bawah (port USB di bezel menyala hijau), lalu tekan DEL atau F8.",
    );
  }
}

function runPost() {
  newPhase("post");
  setScreen(
    `<div class="postlog"><div class="pl1">AXIOM VPC-11 UEFI BIOS R3.02.AXM &nbsp; 12/25/2025</div><div id="postlines"></div></div>
    <div class="postcenter"><div class="plogo">AXIOM</div><div class="psub">VIRTUAL PERFORMANCE CENTER</div></div>
    <div class="postkey">Press <b>DEL</b> to enter SETUP&nbsp;&nbsp;&middot;&nbsp;&nbsp;Press <b>F8</b> for BOOT MENU</div>`,
    "t-bios dark",
  );
  beep();
  postHint();
  const g = S.gen,
    lines = postLines();
  let i = 0;
  const reveal = () => {
    if (S.gen !== g) return;
    if (i < lines.length) {
      addPostLine(lines[i]);
      i++;
      after(430, reveal);
    }
  };
  after(400, reveal);
  after(6300, () => {
    if (S.gen === g) attemptBoot();
  });
}
function attemptBoot() {
  if (S.boot1 === "usb" && S.plugged) return bootToSetup();
  return S.installed ? bootToWindows() : noBoot();
}
function noBoot() {
  newPhase("noboot");
  setScreen(
    `<div class="noboot">Reboot and Select proper Boot device<br>or Insert Boot Media in selected Boot device and press any key<span class="caret">_</span></div>`,
    "t-bios dark",
  );
  errBeep();
  hint(
    "Tidak ada media boot yang valid. Pasang flashdisk installer (klik/seret ke port USB), lalu klik layar ini atau tekan tombol Restart di bezel.",
  );
}
async function bootToSetup() {
  newPhase("usbboot");
  const g = S.gen;
  setScreen(
    `<div class="winpe-load"><div id="wpetxt">Loading files&hellip;</div><div class="winpe-bar"><div class="winpe-fill" id="wpefill"></div></div></div>`,
    "t-black",
  );
  hint(
    "Memuat Windows Preinstallation Environment (WinPE) dari flashdisk USB\u2026",
  );
  $("#ledDisk").classList.add("busy");
  for (const pct of [18, 41, 66, 89, 100]) {
    await wait(340);
    if (g !== S.gen) return;
    const f = $("#wpefill");
    if (f) f.style.width = pct + "%";
  }
  await wait(360);
  if (g !== S.gen) return;
  $("#ledDisk").classList.remove("busy");
  setScreen(bootScreen(), "t-black");
  await wait(2400);
  if (g !== S.gen) return;
  startSetupLang();
}
async function bootToWindows() {
  newPhase("winboot");
  const g = S.gen;
  setScreen(bootScreen(), "t-black");
  await wait(3600);
  if (g !== S.gen) return;
  lockScreen();
}

/* ================= BIOS (DENGAN NAVIGASI KEYBOARD F10 YES/NO) ================= */
const BTABS = [
  "Main",
  "Advanced",
  "Chipset",
  "Security",
  "Boot",
  "Save & Exit",
];
const TOGVALS = {
  num: ["On", "Off"],
  fast: ["Disabled", "Enabled"],
  sb: ["Enabled", "Disabled"],
};
let B = { tab: 4, idx: 0, bs: {} };
let popIdx = 0,
  biosClock = 0;
const bootLabel = (d) =>
  d === "usb" ? "UEFI: Voyager USB 3.0 64GB" : "VM-SSD 512GB";

function syncOrder() {
  const avail = S.plugged ? ["ssd", "usb"] : ["ssd"];
  let o = (B.bs.order || []).filter((d) => avail.includes(d));
  avail.forEach((d) => {
    if (!o.includes(d)) o.push(d);
  });
  B.bs.order = o;
  B.bs.boot1 = o[0];
}
function moveBoot(dir) {
  if (BTABS[B.tab] !== "Boot") return false;
  const it = biosItems()[B.idx];
  if (!it || it.act !== "bootsel") return false;
  const o = B.bs.order,
    i = B.idx;
  if (dir === "up" && i === 1 && o[1]) {
    const t = o[0];
    o[0] = o[1];
    o[1] = t;
  } else if (dir === "down" && i === 0 && o[1]) {
    const t = o[0];
    o[0] = o[1];
    o[1] = t;
  } else return false;
  B.bs.boot1 = o[0];
  return true;
}

function enterBios() {
  if (document.activeElement && document.activeElement.blur)
    document.activeElement.blur();
  newPhase("bios");
  const avail = S.plugged ? ["ssd", "usb"] : ["ssd"];
  let order = [S.boot1].filter((d) => avail.includes(d));
  avail.forEach((d) => {
    if (!order.includes(d)) order.push(d);
  });
  B = {
    tab: 4,
    idx: 0,
    bs: {
      boot1: order[0],
      order: order,
      num: "On",
      fast: "Disabled",
      sb: "Enabled",
    },
  };
  renderBios();
}
function biosItems() {
  const now = new Date();
  const t =
    pad2(now.getHours()) +
    ":" +
    pad2(now.getMinutes()) +
    ":" +
    pad2(now.getSeconds());
  const d =
    pad2(now.getMonth() + 1) +
    "/" +
    pad2(now.getDate()) +
    "/" +
    now.getFullYear();
  switch (BTABS[B.tab]) {
    case "Main":
      return [
        { k: "System Time", v: t },
        { k: "System Date", v: d },
        { k: "BIOS Version", v: "R3.02.AXM" },
        { k: "Build Date", v: "11/07/2025" },
        { k: "Processor", v: "AXM VX-8 Eight-Core 3.60 GHz" },
        { k: "Total Memory", v: "16384 MB DDR5-4800" },
      ];
    case "Advanced":
      return [
        {
          k: "CPU Configuration",
          act: "pop",
          pop: {
            t: "CPU Configuration",
            l: [
              "Processor Type : AXM VX-8",
              "Core Count : 8",
              "Max Speed : 3600 MHz",
              "L3 Cache : 24 MB",
              "Hyper-Threading : Enabled",
            ],
          },
        },
        {
          k: "SATA Configuration",
          act: "pop",
          pop: {
            t: "SATA Configuration",
            l: [
              "SATA Mode : AHCI",
              "Port 0 : VM-SSD-512GB (511.9 GB)",
              "Port 1 : Empty",
              "Port 2 : Empty",
            ],
          },
        },
        {
          k: "USB Configuration",
          act: "pop",
          pop: {
            t: "USB Configuration",
            l: [
              "USB Module Version : 3.20",
              "Legacy USB Support : Enabled",
              "Port 1 : Voyager USB 3.0 64GB " +
                (S.plugged ? "(Plugged)" : "(Empty)"),
            ],
          },
        },
      ];
    case "Chipset":
      return [
        {
          k: "North Bridge",
          act: "pop",
          pop: {
            t: "North Bridge",
            l: [
              "Memory Frequency : 4800 MHz",
              "Memory Mode : Dual Channel",
              "Max TDP : 15 W",
            ],
          },
        },
        {
          k: "South Bridge",
          act: "pop",
          pop: {
            t: "South Bridge",
            l: [
              "PCIe x16 Slot 1 : VGA Adapter",
              "PCIe x4 Slot 2 : Empty",
              "M.2 Socket 1 : VM-SSD-512GB",
            ],
          },
        },
      ];
    case "Security":
      return [
        { k: "Secure Boot", v: B.bs.sb, act: "toggle", key: "sb" },
        { k: "Secure Boot Mode", v: "Standard" },
        {
          k: "Chassis Intrusion",
          act: "pop",
          pop: {
            t: "Chassis Intrusion",
            l: ["Status : Clear", "Intrusion Detection : Disabled"],
          },
        },
      ];
    case "Boot": {
      syncOrder();
      const o = B.bs.order;
      return [
        { k: "Boot Option #1", v: bootLabel(o[0]), act: "bootsel" },
        {
          k: "Boot Option #2",
          v: o[1] ? bootLabel(o[1]) : "Disabled",
          act: o[1] ? "bootsel" : null,
        },
        { k: "Boot Up NumLock State", v: B.bs.num, act: "toggle", key: "num" },
        { k: "Fast Boot", v: B.bs.fast, act: "toggle", key: "fast" },
      ];
    }
    case "Save & Exit":
      return [
        { k: "Save Changes and Reset", act: "save" },
        { k: "Discard Changes and Exit", act: "discard" },
        { k: "Restore Defaults", act: "defaults" },
      ];
  }
  return [];
}
function updateBootHint() {
  syncOrder();
  if (!S.plugged)
    hint(
      "Flashdisk BELUM terpasang \u2014 seret atau KLIK flashdisk di rak bawah (port USB di bezel menyala hijau). Daftar boot diperbarui otomatis.",
    );
  else if (B.bs.order[0] === "usb")
    hint(
      'Boot Option #1 = USB \u2713 \u2014 tekan F10 (atau tab "Save & Exit" \u2192 "Save Changes and Reset"), lalu pilih Yes (\u2190/\u2192 + Enter atau tombol Y).',
    );
  else
    hint(
      'Naikkan prioritas USB: pilih "Boot Option #1" lalu tekan F6/F5 atau Enter untuk memilih Voyager USB. Lalu F10 \u2192 Yes.',
    );
}
function renderBios() {
  syncOrder();
  const items = biosItems();
  const bootTab = BTABS[B.tab] === "Boot";
  const hot = bootTab && S.plugged && !S.installed && B.bs.order[0] !== "usb";
  setScreen(
    `<div class="bios">
    <div class="bios-title">AXIOM Setup Utility&nbsp;&nbsp;&mdash;&nbsp;&nbsp;Copyright (C) 2025 AXIOM Corp. All Rights Reserved</div>
    <div class="bios-tabs">${BTABS.map((t, i) => `<div class="btab ${i === B.tab ? "on" : ""}" data-i="${i}">${t}</div>`).join("")}</div>
    <div class="bios-body"><div id="bitems">
    ${items.map((it, i) => `<div class="brow ${it.act ? "act" : ""} ${bootTab && it.k === "Boot Option #1" && hot ? "hot" : ""} ${i === B.idx ? "on" : ""}" data-i="${i}"><span class="k">${it.k}</span><span class="v">${it.v != null ? "[" + it.v + "]" : ""}</span></div>`).join("")}
    </div></div>
    <div class="bios-keys"><span>&larr;&rarr;</span> Screen <span>&uarr;&darr;</span> Item <span>Enter</span> Select <span>F5/F6</span> Move Device <span>Esc</span> Exit <span>F10</span> Save &nbsp;&middot;&nbsp; mouse: 1x klik</div>
  </div>`,
    "t-bios",
  );
  $$(".btab", screenEl).forEach((t) =>
    t.addEventListener("click", (e) => {
      e.stopPropagation();
      B.tab = +t.dataset.i;
      B.idx = 0;
      renderBios();
    }),
  );
  $$(".brow", screenEl).forEach((r) =>
    r.addEventListener("click", () => {
      B.idx = +r.dataset.i;
      markSel();
      biosActivate();
    }),
  );
  if (bootTab) updateBootHint();
  if (BTABS[B.tab] === "Main") {
    if (biosClock) clearInterval(biosClock);
    biosClock = every(1000, () => {
      const n = new Date();
      const el = $('#bitems .brow[data-i="0"] .v');
      if (el)
        el.textContent =
          "[" +
          pad2(n.getHours()) +
          ":" +
          pad2(n.getMinutes()) +
          ":" +
          pad2(n.getSeconds()) +
          "]";
    });
  }
}
function markSel() {
  $$(".brow", screenEl).forEach((r) =>
    r.classList.toggle("on", +r.dataset.i === B.idx),
  );
}
function biosTabNav(d) {
  B.tab = (B.tab + d + 6) % 6;
  B.idx = 0;
  renderBios();
}
function biosNav(d) {
  const n = biosItems().length;
  if (!n) return;
  B.idx = (B.idx + d + n) % n;
  markSel();
}
function biosActivate() {
  const it = biosItems()[B.idx];
  if (!it) return;
  if (it.act === "toggle") {
    B.bs[it.key] =
      TOGVALS[it.key][(TOGVALS[it.key].indexOf(B.bs[it.key]) + 1) % 2];
    tone(1300, 0.04, "square", 0.07);
    renderBios();
  } else if (it.act === "bootsel") biosBootPopup();
  else if (it.act === "pop") biosInfoPop(it.pop);
  else if (it.act === "save") biosConfirm(true);
  else if (it.act === "discard") biosConfirm(false);
  else if (it.act === "defaults") {
    B.bs = {
      boot1: "ssd",
      order: ["ssd"],
      num: "On",
      fast: "Disabled",
      sb: "Enabled",
    };
    tone(1000, 0.05, "square", 0.08);
    renderBios();
  }
}
function biosPop(title, inner, bind) {
  closeBiosPop();
  screenEl.insertAdjacentHTML(
    "beforeend",
    `<div class="bpop" id="bpop"><div class="bpopbox"><h5>${title}</h5>${inner}<div class="bpopfoot">Enter untuk memilih &middot; Esc untuk batal</div></div></div>`,
  );
  if (bind) bind();
}
function closeBiosPop() {
  const p = $("#bpop");
  if (p) p.remove();
}
function biosInfoPop(pop) {
  biosPop(
    pop.t,
    pop.l
      .map(
        (l) =>
          `<div class="brow" style="cursor:default"><span class="k">${l.split(" : ")[0]}</span><span class="v">${l.split(" : ")[1] || ""}</span></div>`,
      )
      .join(""),
  );
}
function biosBootPopup() {
  syncOrder();
  const it = biosItems()[B.idx];
  if (!it || it.act !== "bootsel") return;
  const i = B.idx,
    o = B.bs.order;
  const opts = [{ d: "ssd", l: "VM-SSD 512GB" }];
  if (S.plugged) opts.push({ d: "usb", l: "UEFI: Voyager USB 3.0 64GB" });
  popIdx = opts.findIndex((x) => x.d === o[i]);
  if (S.plugged && o[0] !== "usb" && i === 0)
    popIdx = opts.findIndex((x) => x.d === "usb");
  if (popIdx < 0) popIdx = 0;
  let inner = opts
    .map(
      (op, n) =>
        `<div class="brow bopt ${n === popIdx ? "cur" : ""}" data-d="${op.d}"><span class="k">${op.l}</span><span class="v">[${o[i] === op.d ? "Current" : "Select"}]</span></div>`,
    )
    .join("");
  if (!S.plugged)
    inner += `<div class="brow" style="cursor:default"><span class="k" style="color:#ffe9a8">USB device not found \u2014 pasang flashdisk installer (klik/seret ke port USB di bezel). Daftar ini diperbarui otomatis.</span><span class="v"></span></div>`;
  biosPop("Select boot device for Boot Option #" + (i + 1), inner, () => {
    $$(".bopt", screenEl).forEach((r) =>
      r.addEventListener("click", () => {
        const d = r.dataset.d,
          from = o.indexOf(d);
        if (from >= 0) o.splice(from, 1);
        o.splice(i, 0, d);
        B.bs.boot1 = o[0];
        closeBiosPop();
        tone(1300, 0.04, "square", 0.07);
        renderBios();
      }),
    );
  });
}
function biosConfirm(save) {
  popIdx = 0;
  biosPop(
    "Setup Confirmation",
    `<div class="bconfirm">${save ? "Save configuration changes and exit now?" : "Discard changes and exit setup?"}</div>
     <div class="bbtns"><div class="bpbtn on" id="byes">Yes</div><div class="bpbtn" id="bno">No</div></div>`,
    () => {
      const btns = $$(".bpbtn", screenEl);
      const markBtn = () =>
        btns.forEach((b, i) => b.classList.toggle("on", i === popIdx));
      btns.forEach((b, i) =>
        b.addEventListener("mouseenter", () => {
          popIdx = i;
          markBtn();
        }),
      );
      $("#byes").addEventListener("click", () => {
        closeBiosPop();
        if (save) {
          syncOrder();
          S.boot1 = B.bs.order[0];
          saveBeep();
          screenOffFlash(() => runPost());
        } else screenOffFlash(() => runPost());
      });
      $("#bno").addEventListener("click", closeBiosPop);
    },
  );
  const foot = $("#bpop .bpopfoot");
  if (foot)
    foot.innerHTML =
      "&larr;/&rarr; pilih &middot; Enter konfirmasi &middot; Y/N cepat &middot; Esc batal";
}
function biosKeys(e) {
  if ($("#bpop")) {
    if (e.key === "Escape") {
      e.preventDefault();
      closeBiosPop();
      return;
    }
    const btns = $$(".bpbtn", screenEl);
    if (btns.length) {
      if (
        ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Tab"].includes(
          e.key,
        )
      ) {
        e.preventDefault();
        const dir = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1;
        popIdx = (popIdx + dir + btns.length) % btns.length;
        btns.forEach((b, i) => b.classList.toggle("on", i === popIdx));
        tone(1100, 0.03, "square", 0.05);
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (btns[popIdx]) btns[popIdx].click();
        return;
      }
      if (e.key === "y" || e.key === "Y") {
        e.preventDefault();
        const y = $("#byes");
        if (y) y.click();
        return;
      }
      if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        const n = $("#bno");
        if (n) n.click();
        return;
      }
      return;
    }
    const opts = $$(".bopt", screenEl);
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (opts.length && opts[popIdx]) opts[popIdx].click();
      else closeBiosPop();
      return;
    }
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && opts.length) {
      e.preventDefault();
      popIdx =
        (popIdx + (e.key === "ArrowDown" ? 1 : -1) + opts.length) % opts.length;
      opts.forEach((o, i) => o.classList.toggle("cur", i === popIdx));
      tone(1100, 0.03, "square", 0.05);
    }
    return;
  }
  switch (e.key) {
    case "ArrowLeft":
      e.preventDefault();
      biosTabNav(-1);
      break;
    case "ArrowRight":
      e.preventDefault();
      biosTabNav(1);
      break;
    case "ArrowUp":
      e.preventDefault();
      biosNav(-1);
      break;
    case "ArrowDown":
      e.preventDefault();
      biosNav(1);
      break;
    case "Enter":
      e.preventDefault();
      biosActivate();
      break;
    case "Escape":
      e.preventDefault();
      biosConfirm(false);
      break;
    case "F5":
    case "-":
      e.preventDefault();
      if (moveBoot("down")) {
        tone(1500, 0.05, "square", 0.07);
        renderBios();
      } else tone(300, 0.07, "square", 0.05);
      break;
    case "F6":
    case "+":
    case "=":
      e.preventDefault();
      if (moveBoot("up")) {
        tone(1500, 0.05, "square", 0.07);
        renderBios();
      } else tone(300, 0.07, "square", 0.05);
      break;
    case "F10":
      e.preventDefault();
      biosConfirm(true);
      break;
  }
}

/* ================= BOOT MENU (F8) ================= */
let BM = { idx: 0, items: [] };
function bmMark() {
  const rows = $$(".bmi", screenEl);
  rows.forEach((r, i) => r.classList.toggle("bmsel", i === BM.idx));
}
function bmBoot(d) {
  tone(1300, 0.04, "square", 0.07);
  if (d === "usb") bootToSetup();
  else S.installed ? bootToWindows() : noBoot();
}
function bootMenu() {
  if (document.activeElement && document.activeElement.blur)
    document.activeElement.blur();
  newPhase("bootmenu");
  BM.items = [{ d: "ssd", l: "VM-SSD 512GB" }];
  if (S.plugged) BM.items.push({ d: "usb", l: "UEFI: Voyager USB 3.0 64GB" });
  BM.idx =
    S.boot1 === "usb" && S.plugged && !S.installed ? BM.items.length - 1 : 0;
  setScreen(
    `<div class="bootmenu"><h5>Boot Menu &mdash; pilih perangkat boot</h5>
    ${BM.items.map((i) => `<div class="bmi" data-d="${i.d}">${i.l}</div>`).join("")}
    <div class="bmfoot"><b>&uarr;/&darr;</b> pilih &nbsp;&middot;&nbsp; <b>1&ndash;${BM.items.length}</b> cepat &nbsp;&middot;&nbsp; <b>Enter</b> boot &nbsp;&middot;&nbsp; <b>Esc</b> keluar</div>
  </div>`,
    "t-bios dark",
  );
  bmMark();
  $$(".bmi", screenEl).forEach((m, i) => {
    m.addEventListener("click", () => {
      BM.idx = i;
      bmMark();
      bmBoot(m.dataset.d);
    });
    m.addEventListener("mouseenter", () => {
      BM.idx = i;
      bmMark();
    });
  });
  hint(
    "Boot Menu: gunakan \u2191/\u2193 lalu Enter (atau klik / tombol 1\u20132). Esc untuk kembali ke POST.",
  );
}

/* ================= WINDOWS 11 24H2 SETUP ================= */
const SETUP_STEPS = ["Setup", "License", "Disk", "Install"];
function showSetup(opts) {
  const step = opts.step || 1;
  const stepper = `<div class="setup-progbar">${SETUP_STEPS.map((name, i) => {
    const num = i + 1,
      cls = num < step ? "done" : num === step ? "cur" : "";
    return `${i ? '<div class="sp-sep"></div>' : ""}<div class="sp-step ${cls}"><div class="sp-dot">${num < step ? "&#10003;" : num}</div><span>${name}</span></div>`;
  }).join("")}</div>`;
  setScreen(
    `<div class="setup">
    <div class="setup-win ${opts.wide ? "wide" : ""}">
      <div class="setup-tb">
        <div class="setup-tb-l">${wlogo(14, "#0078D4", true)}<span>Windows 11 Setup</span></div>
        <div class="setup-tb-r">
          <button class="stb-btn dis" tabindex="-1">${ICON.wmin}</button>
          <button class="stb-btn x" id="setupClose" title="Exit Windows Setup">${ICON.wclose}</button>
        </div>
      </div>
      ${opts.hideBar ? "" : stepper}
      <div class="setup-main">
        ${opts.title ? `<div class="setup-top">${opts.back ? '<button class="setup-back" id="setupBack" title="Back">' + ICON.back + "</button>" : ""}<div class="stitle">${opts.title}</div></div>` : ""}
        <div class="sbody">${opts.body}</div>
      </div>
      ${opts.foot ? `<div class="sfoot">${opts.foot}</div>` : ""}
    </div></div>`,
    "t-ui t-setup",
  );
  const clsBtn = $("#setupClose");
  if (clsBtn)
    clsBtn.addEventListener("click", () => {
      cardConfirm(
        "Are you sure you want to cancel Windows 11 Setup? Your computer will restart.",
        () => restartPC(),
        "Yes",
      );
    });
  if (opts.back && $("#setupBack"))
    $("#setupBack").addEventListener("click", opts.back);
}
function cardConfirm(text, onOk, okLabel, noCancel) {
  const win = $(".setup-win", screenEl);
  if (!win) return;
  const old = $(".cmodal", win);
  if (old) old.remove();
  win.insertAdjacentHTML(
    "beforeend",
    `<div class="cmodal"><div class="cbox"><div>${text}</div>
    <div class="cbbtns"><button class="wbtn" id="cok">${okLabel || "OK"}</button>${noCancel ? "" : '<button class="wbtn sec" id="ccancel">Cancel</button>'}</div></div></div>`,
  );
  $("#cok").addEventListener("click", () => {
    const m = $(".cmodal", win);
    if (m) m.remove();
    if (onOk) onOk();
  });
  const cc = $("#ccancel");
  if (cc)
    cc.addEventListener("click", () => {
      const m = $(".cmodal", win);
      if (m) m.remove();
    });
}

function startSetupLang() {
  newPhase("setup");
  showSetup({
    step: 1,
    title: "Select language & keyboard settings",
    body: `
      <p class="sdesc">Confirm the language, regional format, and keyboard layout to use during Windows 11 Setup.</p>
      <label class="slabel">Language to install</label>
      <select class="winput" id="selLang">
        <option ${S.lang === "English (United States)" ? "selected" : ""}>English (United States)</option>
        <option ${S.lang === "English (United Kingdom)" ? "selected" : ""}>English (United Kingdom)</option>
      </select>
      <label class="slabel">Time and currency format</label>
      <select class="winput" id="selTime">
        <option ${S.timeFmt === "Indonesian (Indonesia)" ? "selected" : ""}>Indonesian (Indonesia)</option>
        <option ${S.timeFmt === "English (United States)" ? "selected" : ""}>English (United States)</option>
      </select>
      <label class="slabel">Keyboard or input method</label>
      <select class="winput" id="selKbd">
        <option ${S.kbd === "US" ? "selected" : ""}>US</option>
        <option ${S.kbd === "United Kingdom" ? "selected" : ""}>United Kingdom</option>
      </select>`,
    foot: `<span class="mut">Windows 11 24H2 (Build 26100)</span><div class="sfoot-r"><button class="wbtn" id="next">Next</button></div>`,
  });
  $("#next").addEventListener("click", () => {
    S.lang = $("#selLang").value;
    S.timeFmt = $("#selTime").value;
    S.kbd = $("#selKbd").value;
    setupOption();
  });
  hint("Tahap 1: Periksa bahasa, format waktu, dan keyboard lalu klik Next.");
}

function setupOption() {
  let choice = "install";
  showSetup({
    step: 1,
    back: startSetupLang,
    title: "Select setup option",
    body: `
      <p class="sdesc">Choose whether you want to perform a clean installation of Windows 11 or repair an existing system.</p>
      <div class="insrow sel" id="optInst">
        <div class="ins-ico">${ICON.setupInstall}</div>
        <div><b>Install Windows 11</b><span>Install a fresh copy of Windows 11 on this PC.</span></div>
      </div>
      <div class="insrow" id="optRep">
        <div class="ins-ico">${ICON.setupRepair}</div>
        <div><b>Repair my PC</b><span>Open Windows Recovery Environment (WinRE) to troubleshoot startup issues.</span></div>
      </div>
      <label class="scheck" id="agreeWrap"><input type="checkbox" id="agreeDel"> I agree everything will be deleted including files, apps, and settings.</label>`,
    foot: `<span></span><div class="sfoot-r"><button class="wbtn" id="next" disabled>Next</button></div>`,
  });
  const sync = () => {
    $("#optInst").classList.toggle("sel", choice === "install");
    $("#optRep").classList.toggle("sel", choice === "repair");
    $("#agreeWrap").style.display = choice === "install" ? "flex" : "none";
    $("#next").disabled = choice === "install" && !$("#agreeDel").checked;
  };
  $("#optInst").addEventListener("click", () => {
    choice = "install";
    sync();
  });
  $("#optRep").addEventListener("click", () => {
    choice = "repair";
    sync();
  });
  $("#agreeDel").addEventListener("change", sync);
  $("#next").addEventListener("click", () => {
    if (choice === "repair") {
      repairScreen();
      return;
    }
    showSetup({
      step: 1,
      hideBar: true,
      body: `<div class="starting">${ring(38, "#0067C0")}<div>Setup is starting&hellip;</div></div>`,
    });
    after(1700, goActivate);
  });
  hint(
    'Tampilan khas Windows 11 24H2: pilih "Install Windows 11", centang persetujuan hapus data, lalu klik Next.',
  );
}

function repairScreen() {
  setScreen(
    `<div class="winre"><div class="wrtitle">Choose an option</div>
    <div class="wrrow" id="wrCont"><b>Continue</b><span>Exit and continue to Windows 11 Setup</span></div>
    <div class="wrrow" id="wrTrouble"><b>Troubleshoot</b><span>Reset your PC or see advanced options</span></div>
    <div class="wrrow" id="wrOff"><b>Turn off your PC</b><span></span></div>
  </div>`,
    "t-ui t-setup",
  );
  hint(
    'Layar WinRE. Klik "Continue" untuk kembali ke Setup (atau coba Startup Repair).',
  );
  $("#wrCont").addEventListener("click", setupOption);
  $("#wrOff").addEventListener("click", shutdownPC);
  $("#wrTrouble").addEventListener("click", () => {
    $(".winre").innerHTML = `<div class="wrtitle">Troubleshoot</div>
      <div class="wrrow" id="wrSR"><b>Startup Repair</b><span>Fix problems that keep Windows from loading</span></div>
      <div class="wrrow" id="wrBack"><b>Go back to Choose an option</b><span></span></div>`;
    $("#wrBack").addEventListener("click", repairScreen);
    $("#wrSR").addEventListener("click", () => {
      setScreen(
        `<div class="srrep">${ring(38, "#fff")}<div>Diagnosing your PC&hellip;</div></div>`,
        "t-black",
      );
      after(3600, () => {
        setScreen(
          `<div class="srrep"><div>Startup Repair couldn't repair your PC</div>
          <div class="mut">Log file: C:\\Windows\\System32\\Logfiles\\Srt\\SrtTrail.txt</div>
          <div class="dtool" id="srBack" style="margin-top:14px">Advanced options</div></div>`,
          "t-black",
        );
        $("#srBack").addEventListener("click", repairScreen);
      });
    });
  });
}

function goActivate() {
  showSetup({
    step: 2,
    back: setupOption,
    title: "Product key",
    body: `
      <p class="sdesc">If you're reinstalling Windows, select "I don't have a product key". Your copy of Windows will be automatically activated later.</p>
      <div class="serr" id="keyerr"></div>
      <input class="winput mono" id="pkey" maxlength="29" placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX" autocomplete="off">`,
    foot: `<a class="wlink" id="nokey">I don't have a product key</a><div class="sfoot-r"><button class="wbtn" id="next">Next</button></div>`,
  });
  const inp = $("#pkey");
  inp.addEventListener("input", () => {
    let v = inp.value
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 25);
    const p = [];
    for (let i = 0; i < v.length; i += 5) p.push(v.slice(i, i + 5));
    inp.value = p.join("-");
  });
  inp.addEventListener("keydown", (e) => {
    if (e.key === "Enter") $("#next").click();
  });
  $("#nokey").addEventListener("click", goEdition);
  $("#next").addEventListener("click", () => {
    if (inp.value.replace(/-/g, "").length === 25) {
      S.edition = "Windows 11 Pro";
      goLicense();
    } else {
      errBeep();
      $("#keyerr").textContent =
        "The product key entered appears to be invalid. Please try again.";
    }
  });
  hint(
    'Tidak punya product key? Klik "I don\'t have a product key" di kiri bawah.',
  );
}

function goEdition() {
  const E = [
    [
      "Windows 11 Home",
      "For home use, with essential security and productivity features.",
    ],
    [
      "Windows 11 Education",
      "Designed for schools, teachers, and academic labs.",
    ],
    ["Windows 11 Pro", "BitLocker, Remote Desktop, Group Policy, and Hyper-V."],
    [
      "Windows 11 Pro for Workstations",
      "For high-end hardware and server-grade workloads.",
    ],
  ];
  showSetup({
    step: 2,
    back: goActivate,
    title: "Select image",
    body: `
      <p class="sdesc">Choose the Windows 11 edition you want to install from this installation media.</p>
      ${E.map((e, i) => `<div class="edrow ${S.edition === e[0] ? "sel" : ""}" data-i="${i}"><div><b>${e[0]}</b><span>${e[1]}</span></div><span class="arch">x64</span></div>`).join("")}`,
    foot: `<span></span><div class="sfoot-r"><button class="wbtn" id="next">Next</button></div>`,
  });
  $$(".edrow", screenEl).forEach((r) =>
    r.addEventListener("click", () => {
      $$(".edrow", screenEl).forEach((x) => x.classList.remove("sel"));
      r.classList.add("sel");
      S.edition = E[+r.dataset.i][0];
    }),
  );
  $("#next").addEventListener("click", goLicense);
  hint('Pilih edisi Windows (mis. "Windows 11 Pro"), lalu klik Next.');
}

function goLicense() {
  showSetup({
    step: 2,
    back: goEdition,
    title: "Applicable notices and license terms",
    body: `
      <div class="eula">MICROSOFT SOFTWARE LICENSE TERMS \u2014 WINDOWS OPERATING SYSTEM

This agreement describes your rights and the conditions upon which you may use the Windows software. You should review the entire agreement, including any supplemental license terms that accompany the software.

1. INSTALLATION AND USE RIGHTS. You may install and use one copy of the software on one device. The device may permit the software to run in a virtual machine environment.

2. UPDATES. The software periodically checks for system and app updates, and downloads and installs them for you. You may obtain updates only from Microsoft or authorized sources.

3. PRIVACY. Windows offers you privacy controls described in the product documentation. You can adjust those controls at any time, both during setup and afterward.

By selecting Accept, you agree to all of these terms for ${S.edition} (24H2).</div>`,
    foot: `<button class="wbtn sec" id="decline">Decline</button><div class="sfoot-r"><button class="wbtn" id="next">Accept</button></div>`,
  });
  $("#decline").addEventListener("click", () =>
    cardConfirm(
      "You must accept the license terms to install Windows 11.",
      null,
      "OK",
      true,
    ),
  );
  $("#next").addEventListener("click", goDisk);
  hint(
    'Klik "Accept" untuk menyetujui lisensi dan lanjut ke pengelolaan partisi disk.',
  );
}

/* ================= PARTISI DISK (511.9 GB REALISTIS) ================= */
let DK = { parts: [], sel: 0, busy: null };
const fmtSize = (mb) =>
  mb >= 1024 ? (mb / 1024).toFixed(1) + " GB" : Math.round(mb) + " MB";
function mkDisk() {
  return { parts: [{ ty: "unalloc", size: 524185 }], sel: 0, busy: null };
}

function snapshotDrives(osIdx) {
  const list = [];
  const osPart = DK.parts[osIdx];
  const osSize = osPart ? osPart.size : 523289;
  list.push({
    letter: "C",
    label: "Local Disk (C:) \u2014 Windows",
    totalMB: osSize,
    usedMB: Math.min(17203, Math.round(osSize * 0.85)),
  });
  let code = "D".charCodeAt(0);
  DK.parts.forEach((p, idx) => {
    if (p.ty === "primary" && idx !== osIdx) {
      const ltr = String.fromCharCode(code++);
      list.push({
        letter: ltr,
        label: `New Volume (${ltr}:)`,
        totalMB: p.size,
        usedMB: Math.max(64, Math.round(p.size * 0.005)),
      });
    }
  });
  S.drives = list;
}
function usbLetter() {
  const used = new Set(S.drives.map((d) => d.letter));
  for (let c = "D".charCodeAt(0); c <= "Z".charCodeAt(0); c++) {
    const l = String.fromCharCode(c);
    if (!used.has(l)) return l;
  }
  return "U";
}
function diskBanner(p) {
  const P = DK.parts;
  if (!p) return "";
  if (p.ty === "unalloc") {
    return `<div class="dwarn ok">${ICON.ok}<span>Ruang kosong siap dipakai. Klik <b>Create Partition</b> untuk membagi drive (mis. C: &amp; D:), atau langsung klik <b>Next</b> agar Windows mempartisi otomatis.</span></div>`;
  }
  if (p.ty === "primary") {
    if (!P.some((x) => x.ty === "sys"))
      return `<div class="dwarn">${ICON.warn}<span>Partisi sistem UEFI (System Reserved) tidak ditemukan. Hapus partisi yang ada lalu buat ulang.</span></div>`;
    if (p.size < 20480)
      return `<div class="dwarn">${ICON.warn}<span>Ukuran partisi kurang dari 20 GB (minimal 20480 MB) untuk menginstal Windows 11.</span></div>`;
    return `<div class="dwarn ok">${ICON.ok}<span>Windows 11 dapat diinstal pada partisi Primary ini (${fmtSize(p.size)}). Klik <b>Next</b> untuk melanjutkan.</span></div>`;
  }
  return `<div class="dwarn">${ICON.warn}<span>Windows tidak dapat diinstal pada partisi sistem/cadangan (${p.ty.toUpperCase()}). Pilih partisi <b>Primary</b> atau ruang kosong.</span></div>`;
}

function goDisk() {
  if (!DK.parts.length) DK = mkDisk();
  renderDisk();
}
function renderDisk() {
  const P = DK.parts;
  let pnum = 0;
  const rows = P.map((p, i) => {
    let n, ty;
    if (p.ty === "unalloc") {
      n = "Disk 0 Unallocated Space";
      ty = "";
    } else {
      pnum++;
      if (p.ty === "sys") {
        n = "Disk 0 Partition " + pnum + ": System Reserved";
        ty = "System (EFI)";
      } else if (p.ty === "msr") {
        n = "Disk 0 Partition " + pnum;
        ty = "MSR (Reserved)";
      } else if (p.ty === "primary") {
        n = "Disk 0 Partition " + pnum + ": Primary";
        ty = "Primary";
      } else {
        n = "Disk 0 Partition " + pnum + ": Recovery";
        ty = "Recovery";
      }
    }
    const busy = DK.busy && !DK.busy.scan && DK.busy.i === i;
    return {
      n: n,
      t: fmtSize(p.size),
      f: busy ? DK.busy.t : fmtSize(p.size),
      ty: ty,
    };
  });
  const scanning = DK.busy && DK.busy.scan;
  const selP = P[DK.sel] || P[0];
  const isReal = selP.ty !== "unalloc";
  const idle = !DK.busy;
  const canNew = !isReal && idle;
  const canDel = isReal && idle;
  const canExt =
    isReal && idle && P[DK.sel + 1] && P[DK.sel + 1].ty === "unalloc";

  showSetup({
    step: 3,
    wide: true,
    back: goLicense,
    title: "Select location to install Windows 11",
    body: `
      <div class="dtoolbar" style="margin:0 0 10px">
        <div class="dtool" id="tRefresh">Refresh</div>
        <div class="dtool" id="tLoad">Load Driver</div>
        <div class="dtool ${canNew ? "" : "dis"}" id="tNew">Create Partition</div>
        <div class="dtool ${canDel ? "" : "dis"}" id="tDelete">Delete Partition</div>
        <div class="dtool ${canDel ? "" : "dis"}" id="tFormat">Format Partition</div>
        <div class="dtool ${canExt ? "" : "dis"}" id="tExtend">Extend Partition</div>
      </div>
      <div class="disktable"><div class="drow head"><span>Name</span><span>Total Size</span><span>Free Space</span><span>Type</span></div>
      ${
        scanning
          ? `<div class="drow scanning"><span>Please wait while Setup scans storage devices&hellip;</span><span></span><span></span><span></span></div>`
          : rows
              .map(
                (r, i) =>
                  `<div class="drow ${i === DK.sel ? "sel" : ""}" data-i="${i}"><span>${r.n}</span><span>${r.t}</span><span>${r.f}</span><span>${r.ty || "&nbsp;"}</span></div>`,
              )
              .join("")
      }
      </div>
      ${diskBanner(selP)}
      <div id="sizedlg" class="sizebox" hidden>
        <label class="slabel">Size (MB)</label>
        <input class="winput" id="sz" type="number" style="width:150px">
        <span id="szerr"></span>
        <div class="dtool" id="szApply">Apply</div>
        <div class="dtool" id="szCancel">Cancel</div>
      </div>`,
    foot: `<span class="mut">Drive 0: VM-SSD-512GB (GPT / UEFI)</span><div class="sfoot-r"><button class="wbtn" id="next">Next</button></div>`,
  });

  $$(".drow:not(.head):not(.scanning)", screenEl).forEach((r) =>
    r.addEventListener("click", () => {
      if (DK.busy) return;
      DK.sel = +r.dataset.i;
      renderDisk();
    }),
  );
  hint(
    "Kelola partisi SSD 511.9 GB (Create, Format, Extend, Delete) lalu pilih partisi Primary atau Unallocated Space dan klik Next.",
  );

  $("#tRefresh").addEventListener("click", () => {
    if (DK.busy) return;
    DK.busy = { scan: true };
    renderDisk();
    $("#ledDisk").classList.add("busy");
    after(750, () => {
      $("#ledDisk").classList.remove("busy");
      DK.busy = null;
      renderDisk();
    });
  });

  $("#tLoad").addEventListener("click", () => {
    if (DK.busy) return;
    const win = $(".setup-win", screenEl);
    if (!win) return;
    win.insertAdjacentHTML(
      "beforeend",
      `<div class="cmodal"><div class="cbox">
      <div>Insert the installation media that contains the storage driver package, then type the folder path.</div>
      <input class="winput mono" id="drvpath" style="margin-top:12px" value="E:\\Drivers">
      <div class="cbbtns"><button class="wbtn" id="drvok">OK</button><button class="wbtn sec" id="drvc">Cancel</button></div>
    </div></div>`,
    );
    const m = $(".cmodal", win);
    $("#drvc").addEventListener("click", () => m.remove());
    $("#drvok").addEventListener("click", () => {
      m.remove();
      after(650, () =>
        cardConfirm(
          "No signed device drivers were found. Make sure that the installation media contains the proper drivers.",
          null,
          "OK",
          true,
        ),
      );
    });
  });

  $("#tDelete").addEventListener("click", () => {
    if (!canDel) return;
    const i = DK.sel;
    cardConfirm(
      "The partition might contain system files needed by Windows. Deleting it merges the space with adjacent unallocated space.",
      () => deletePart(i),
      "Delete",
    );
  });

  $("#tFormat").addEventListener("click", () => {
    if (!canDel) return;
    cardConfirm(
      "Format will erase all data on this partition. Continue?",
      () => {
        DK.busy = { i: DK.sel, t: "Formatting\u2026" };
        renderDisk();
        $("#ledDisk").classList.add("busy");
        after(1200, () => {
          $("#ledDisk").classList.remove("busy");
          DK.busy = null;
          renderDisk();
          tone(1400, 0.05, "square", 0.06);
        });
      },
      "OK",
    );
  });

  $("#tNew").addEventListener("click", () => {
    if (canNew) sizeDlg("new");
  });
  $("#tExtend").addEventListener("click", () => {
    if (canExt) sizeDlg("extend");
  });

  function sizeDlg(mode) {
    const box = $("#sizedlg");
    box.hidden = false;
    const inp = $("#sz"),
      err = $("#szerr"),
      ap = $("#szApply");
    let min, max;
    if (mode === "new") {
      const M = P[DK.sel].size;
      const needSys = !P.some((x) => x.ty === "sys");
      min = needSys && M >= 376 ? 376 : 100;
      max = M;
    } else {
      const i = DK.sel;
      min = P[i].size;
      max = P[i].size + P[i + 1].size;
    }
    inp.value = max;
    inp.min = min;
    inp.max = max;
    const check = () => {
      const v = Math.floor(+inp.value || 0);
      const ok = v >= min && v <= max;
      ap.classList.toggle("dis", !ok);
      err.textContent = ok
        ? ""
        : v > max
          ? "Maximum size is " + max + " MB."
          : "Minimum size is " + min + " MB.";
    };
    check();
    inp.oninput = check;
    inp.onkeydown = (e) => {
      if (e.key === "Enter" && !ap.classList.contains("dis")) ap.click();
    };
    $("#szCancel").onclick = () => {
      box.hidden = true;
    };
    ap.onclick = () => {
      if (ap.classList.contains("dis")) return;
      const v = Math.floor(+inp.value);
      box.hidden = true;
      if (mode === "new") applyNew(v);
      else {
        const i = DK.sel,
          u = P[i + 1],
          comb = P[i].size + u.size;
        P[i].size = v;
        u.size = comb - v;
        if (u.size <= 0) P.splice(i + 1, 1);
        renderDisk();
      }
    };
    inp.focus();
    if (inp.select) inp.select();
  }

  function applyNew(X, silent) {
    const i = DK.sel,
      M = P[i].size,
      full = X === M;
    const needSys = !P.some((x) => x.ty === "sys") && M >= 376;
    const run = () => {
      const ins = [];
      if (needSys) {
        ins.push({ ty: "sys", size: 260 }, { ty: "msr", size: 16 });
        if (full) {
          const rem = M - 276;
          if (rem - 620 >= 100)
            ins.push(
              { ty: "primary", size: rem - 620 },
              { ty: "recovery", size: 620 },
            );
          else ins.push({ ty: "primary", size: rem });
        } else {
          ins.push(
            { ty: "primary", size: X - 276 },
            { ty: "unalloc", size: M - X },
          );
        }
      } else {
        ins.push({ ty: "primary", size: X });
        if (!full) ins.push({ ty: "unalloc", size: M - X });
      }
      P.splice(i, 1, ...ins);
      let sel = i;
      for (let k = i; k < i + ins.length; k++)
        if (P[k].ty === "primary") {
          sel = k;
          break;
        }
      DK.sel = sel;
      if (!silent) renderDisk();
    };
    if (needSys && !silent)
      cardConfirm(
        "Windows will create additional partitions for system files (EFI System 260 MB & MSR 16 MB).",
        run,
        "OK",
        true,
      );
    else run();
  }

  function deletePart(i) {
    const size = P[i].size;
    P[i] = { ty: "unalloc", size: size };
    let j = i;
    if (j > 0 && P[j - 1].ty === "unalloc") {
      P[j - 1].size += size;
      P.splice(j, 1);
      j--;
    }
    if (j + 1 < P.length && P[j + 1].ty === "unalloc") {
      P[j].size += P[j + 1].size;
      P.splice(j + 1, 1);
    }
    DK.sel = j;
    renderDisk();
  }

  $("#next").addEventListener("click", () => {
    if (DK.busy) return;
    const p = P[DK.sel];
    if (!p) return;
    if (p.ty === "unalloc") {
      applyNew(P[DK.sel].size, true);
      const target = P[DK.sel];
      if (!P.some((x) => x.ty === "sys")) {
        renderDisk();
        errBeep();
        cardConfirm(
          "Setup was unable to create a new system partition or locate an existing system partition.",
          null,
          "OK",
          true,
        );
      } else if (!target || target.size < 20480) {
        renderDisk();
        errBeep();
        cardConfirm(
          "Windows cannot be installed to this partition. Minimum required size is 20 GB (20480 MB).",
          null,
          "OK",
          true,
        );
      } else {
        snapshotDrives(DK.sel);
        goReadyInstall();
      }
    } else if (p.ty === "primary") {
      if (!P.some((x) => x.ty === "sys")) {
        errBeep();
        cardConfirm(
          "Setup was unable to locate a system partition (EFI System Reserved). Delete partitions and recreate them.",
          null,
          "OK",
          true,
        );
      } else if (p.size < 20480) {
        errBeep();
        cardConfirm(
          "Windows cannot be installed to this partition. Minimum required size is 20 GB (20480 MB).",
          null,
          "OK",
          true,
        );
      } else {
        snapshotDrives(DK.sel);
        goReadyInstall();
      }
    } else {
      errBeep();
      cardConfirm(
        "Windows cannot be installed to this partition. Select a Primary partition, then click Next.",
        null,
        "OK",
        true,
      );
    }
  });
}

function goReadyInstall() {
  const osDrive = S.drives[0];
  showSetup({
    step: 4,
    back: renderDisk,
    title: "Ready to install",
    body: `
      <p class="sdesc">You won't be able to use your PC while Windows installs. Save and close your files before you begin.</p>
      <div class="ready-box">
        <div class="ready-item"><div class="ready-chk">&#10003;</div><span>Install <b>${esc(S.edition)}</b> (x64, Version 24H2)</span></div>
        <div class="ready-item"><div class="ready-chk">&#10003;</div><span>Target disk: <b>Drive 0 — Primary (${fmtSize(osDrive.totalMB)})</b></span></div>
        <div class="ready-item"><div class="ready-chk">&#10003;</div><span>Keep nothing (clean installation)</span></div>
      </div>`,
    foot: `<span class="mut">Your PC will restart several times during installation.</span><div class="sfoot-r"><button class="wbtn big" id="doInstall">Install</button></div>`,
  });
  $("#doInstall").addEventListener("click", goInstall);
  hint(
    'Konfirmasi terakhir sebelum menyalin sistem ke SSD — klik "Install" untuk memulai.',
  );
}

/* ================= FULL-SCREEN INSTALLING WINDOWS 11 ================= */
const INST_STEPS = [
  "Copying Windows files",
  "Getting files ready for installation",
  "Installing features",
  "Installing updates",
  "Finishing up",
];

function renderInstallScreen(overallPct, phaseText, stepStates, restartBox) {
  setScreen(
    `<div class="win11-inst">
    <div class="inst-top">
      ${ring(42, "#fff")}
      <div class="inst-title">Installing Windows 11</div>
      <div class="inst-sub">Your PC will restart several times. Sit back and relax.</div>
      <div class="inst-pct" id="instPct">${overallPct}%</div>
      <div class="inst-phase" id="instPhase">${phaseText}</div>
    </div>
    <div class="inst-steps">
      ${INST_STEPS.map((label, i) => {
        const st = stepStates[i] || { cls: "", txt: "Pending" };
        return `<div class="inst-step ${st.cls}" data-i="${i}"><span>${label}</span><span class="st">${st.txt}</span></div>`;
      }).join("")}
    </div>
    ${
      restartBox
        ? `<div class="inst-restart-box">
      <b>Windows needs to restart to continue</b>
      <p id="cdText">Restarting in 10 seconds&hellip;</p>
      <div class="inst-cdbar"><i id="cdFill" style="width:100%"></i></div>
      <div style="display:flex;justify-content:flex-end"><button class="wbtn" id="btnRestartNow">Restart now</button></div>
    </div>`
        : ""
    }
  </div>`,
    "t-ui",
  );
}

function ramp(sec, from, to, cb, irr) {
  const g = S.gen;
  return new Promise((res) => {
    let v = from;
    const span = Math.max(1, to - from);
    const step = () => {
      if (g !== S.gen) {
        res();
        return;
      }
      const inc = irr
        ? Math.random() < 0.16
          ? 0
          : 0.6 + (Math.random() * span) / (sec * 3.1)
        : span / (sec * 4);
      v = Math.min(to, v + inc);
      cb(Math.floor(v));
      if (v >= to) res();
      else after(250, step);
    };
    step();
  });
}

function waitRestartCountdown(g, seconds) {
  return new Promise((res) => {
    let left = seconds,
      done = false;
    const finish = () => {
      if (done) return;
      done = true;
      res();
    };
    const btn = $("#btnRestartNow");
    if (btn) btn.addEventListener("click", finish);
    const tick = () => {
      if (done || g !== S.gen) {
        finish();
        return;
      }
      const txt = $("#cdText"),
        fill = $("#cdFill");
      if (txt)
        txt.textContent = `Restarting in ${left} second${left === 1 ? "" : "s"}\u2026`;
      if (fill) fill.style.width = Math.max(0, (left / seconds) * 100) + "%";
      if (left <= 0) {
        finish();
        return;
      }
      left--;
      after(1000, tick);
    };
    tick();
  });
}

async function goInstall() {
  const g = S.gen;
  hint(
    "Instalasi Windows 11 berlangsung layar penuh — LED disk menyala saat penyalinan file.",
  );
  $("#ledDisk").classList.add("busy");

  const states = INST_STEPS.map(() => ({ cls: "", txt: "Pending" }));
  const updateUI = (pct, phaseText, showRestart) => {
    const pEl = $("#instPct"),
      phEl = $("#instPhase");
    if (!pEl || showRestart) {
      renderInstallScreen(pct, phaseText, states, showRestart);
      return;
    }
    pEl.textContent = pct + "%";
    if (phEl) phEl.textContent = phaseText;
    states.forEach((st, i) => {
      const row = $(`.inst-step[data-i="${i}"]`, screenEl);
      if (!row) return;
      row.className = "inst-step " + st.cls;
      const s = $(".st", row);
      if (s) s.textContent = st.txt;
    });
  };

  renderInstallScreen(0, "Preparing files\u2026", states, false);

  // Tahap 0: Copying Windows files (0 -> 14%)
  states[0] = { cls: "act", txt: "0%" };
  await ramp(4.5, 0, 100, (v) => {
    states[0].txt = v + "%";
    updateUI(Math.round(v * 0.14), "Copying Windows files (" + v + "%)", false);
  });
  if (g !== S.gen) return;
  states[0] = { cls: "done", txt: "Done" };

  // Tahap 1: Getting files ready (14 -> 62%)
  states[1] = { cls: "act", txt: "0%" };
  await ramp(
    14,
    0,
    100,
    (v) => {
      states[1].txt = v + "%";
      updateUI(
        14 + Math.round(v * 0.48),
        "Getting files ready for installation (" + v + "%)",
        false,
      );
    },
    true,
  );
  if (g !== S.gen) return;
  states[1] = { cls: "done", txt: "Done" };

  // Tahap 2: Installing features (62 -> 76%)
  states[2] = { cls: "act", txt: "0%" };
  await ramp(4.5, 0, 100, (v) => {
    states[2].txt = v + "%";
    updateUI(
      62 + Math.round(v * 0.14),
      "Installing features (" + v + "%)",
      false,
    );
  });
  if (g !== S.gen) return;
  states[2] = { cls: "done", txt: "Done" };

  // Tahap 3: Installing updates (76 -> 92%)
  states[3] = { cls: "act", txt: "0%" };
  await ramp(
    5.5,
    0,
    100,
    (v) => {
      states[3].txt = v + "%";
      updateUI(
        76 + Math.round(v * 0.16),
        "Installing updates (" + v + "%)",
        false,
      );
    },
    true,
  );
  if (g !== S.gen) return;
  states[3] = { cls: "done", txt: "Done" };

  // Tahap 4: Finishing up (92 -> 100%)
  states[4] = { cls: "act", txt: "0%" };
  await ramp(3.5, 0, 100, (v) => {
    states[4].txt = v + "%";
    updateUI(92 + Math.round(v * 0.08), "Finishing up (" + v + "%)", false);
  });
  if (g !== S.gen) return;
  states[4] = { cls: "done", txt: "Done" };
  $("#ledDisk").classList.remove("busy");

  // Kotak hitung mundur Restart 10 detik
  hint(
    'Penyalinan selesai! Klik "Restart now" atau tunggu hitung mundur selesai.',
  );
  updateUI(100, "Ready to restart", true);
  await waitRestartCountdown(g, 10);
  if (g !== S.gen) return;

  // Restart 1: Boot + Getting devices ready
  hint(
    "PC sedang restart untuk konfigurasi perangkat dan layanan sistem\u2026",
  );
  setScreen(
    `<div class="restartingwrap">${ring(34, "#fff")}<div>Restarting&hellip;</div></div>`,
    "t-black",
  );
  await wait(1600);
  if (g !== S.gen) return;
  setScreen(bootScreen("Starting services"), "t-black");
  await wait(2000);
  if (g !== S.gen) return;
  setScreen(bootScreen("Getting devices ready 0%"), "t-black");
  $("#ledDisk").classList.add("busy");
  await ramp(
    6.5,
    0,
    100,
    (v) => {
      const el = $(".bootlabel", screenEl);
      if (el) el.textContent = "Getting devices ready " + v + "%";
    },
    true,
  );
  if (g !== S.gen) return;
  $("#ledDisk").classList.remove("busy");
  setScreen(bootScreen("Getting ready"), "t-black");
  await wait(2400);
  if (g !== S.gen) return;

  // Restart 2: Masuk OOBE
  setScreen(
    `<div class="restartingwrap">${ring(34, "#fff")}<div>Restarting&hellip;</div></div>`,
    "t-black",
  );
  await wait(1500);
  if (g !== S.gen) return;
  setScreen(bootScreen("Just a moment&hellip;"), "t-black");
  await wait(2400);
  if (g !== S.gen) return;
  oobeRegion();
}

/* ================= OOBE (KARTU MICA 2-KOLOM WINDOWS 11) ================= */
const OC = {
  chevL: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M10 2.5L4.5 8l5.5 5.5" stroke="#1b1b1b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  eye: `<svg width="18" height="18" viewBox="0 0 20 20" fill="none"><path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10z" stroke="#5c6b7a" stroke-width="1.6"/><circle cx="10" cy="10" r="2.6" fill="#5c6b7a"/></svg>`,
  eyeOff: `<svg width="18" height="18" viewBox="0 0 20 20" fill="none"><path d="M2 10s3-5.5 8-5.5c1.8 0 3.3.7 4.5 1.6M18 10s-3 5.5-8 5.5c-1.8 0-3.3-.7-4.5-1.6" stroke="#5c6b7a" stroke-width="1.6" stroke-linecap="round"/><path d="M3.5 16.5l13-13" stroke="#C42B1C" stroke-width="1.7" stroke-linecap="round"/></svg>`,
  errIc: `<svg width="16" height="16" viewBox="0 0 16 16" style="flex:0 0 auto"><circle cx="8" cy="8" r="7" fill="#C42B1C"/><path d="M8 4.4v4.2M8 11.2v.6" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  cloudOff: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" style="flex:0 0 auto;margin-top:1px"><path d="M7 18.2a4.6 4.6 0 1 1 .9-9.1A6.1 6.1 0 0 1 19.4 11a3.6 3.6 0 0 1-1.2 7.2H7z" fill="#8A97A3"/><path d="M4 20L20 4" stroke="#C42B1C" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  person: `<svg width="42" height="42" viewBox="0 0 48 48"><circle cx="24" cy="17.5" r="8.5" fill="#fff"/><path d="M8.5 43c1.3-9.6 7.7-13.8 15.5-13.8s14.2 4.2 15.5 13.8c-4.8 2.1-10.1 3.1-15.5 3.1s-10.7-1-15.5-3.1z" fill="#fff"/></svg>`,
  pin: `<svg width="18" height="18" viewBox="0 0 24 24"><path d="M12 2.2c-3.8 0-6.8 3-6.8 6.8 0 5.1 6.1 12.2 6.4 12.5.2.3.6.3.8 0 .3-.3 6.4-7.4 6.4-12.5 0-3.8-3-6.8-6.8-6.8z" fill="#0078D4"/><circle cx="12" cy="9" r="2.5" fill="#fff"/></svg>`,
  mon: `<svg width="18" height="18" viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="12.5" rx="2" fill="#107C10"/><rect x="5.2" y="6.7" width="13.6" height="8.1" rx="1" fill="#fff" opacity=".92"/><rect x="10.2" y="18" width="3.6" height="2.6" fill="#107C10"/><rect x="7.5" y="20.6" width="9" height="1.8" rx=".9" fill="#107C10"/></svg>`,
  pulse: `<svg width="18" height="18" viewBox="0 0 24 24"><path d="M20.8 8.7c0 4.5-8.4 11.2-8.8 11.5-.4-.3-8.8-7-8.8-11.5 0-2.8 2.2-5 4.8-5 1.7 0 3.2.9 4 2.2.8-1.3 2.3-2.2 4-2.2 2.6 0 4.8 2.2 4.8 5z" fill="#7765B8"/><path d="M6.6 8.8h2.8l1-1.9 2 4.1 1-2.2h2.8" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  pen: `<svg width="18" height="18" viewBox="0 0 24 24"><path d="M4.2 19.8l1.1-4.1L16.6 4.4a2 2 0 0 1 2.8 0l.2.2a2 2 0 0 1 0 2.8L8.3 18.7l-4.1 1.1z" fill="#C78A1E"/><path d="M14.7 6.3l3 3" stroke="#fff" stroke-width="1.4"/></svg>`,
  spark: `<svg width="18" height="18" viewBox="0 0 24 24"><path d="M12 3l1.8 4.9 4.9 1.8-4.9 1.8L12 16.4l-1.8-4.9-4.9-1.8 4.9-1.8L12 3z" fill="#0E8A8A"/><path d="M18.6 14.6l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" fill="#0E8A8A" opacity=".65"/></svg>`,
  artGlobe: `<svg width="180" height="180" viewBox="0 0 200 200">
   <circle cx="100" cy="100" r="82" fill="#0078D4" opacity=".1"/>
   <circle cx="100" cy="100" r="58" fill="#fff" stroke="#0078D4" stroke-width="4.5"/>
   <ellipse cx="100" cy="100" rx="26" ry="58" fill="none" stroke="#0078D4" stroke-width="3.5" opacity=".75"/>
   <path d="M42 100h116M52 70q48 20 96 0M52 130q48-20 96 0" stroke="#0078D4" stroke-width="3" fill="none" opacity=".6"/>
 </svg>`,
  artKbd: `<svg width="180" height="180" viewBox="0 0 200 200">
   <circle cx="100" cy="100" r="82" fill="#0078D4" opacity=".1"/>
   <rect x="34" y="66" width="132" height="72" rx="12" fill="#fff" stroke="#0078D4" stroke-width="4.5"/>
   <g fill="#7CC0F5"><rect x="48" y="80" width="16" height="14" rx="3"/><rect x="70" y="80" width="16" height="14" rx="3"/><rect x="92" y="80" width="16" height="14" rx="3"/><rect x="114" y="80" width="16" height="14" rx="3"/><rect x="136" y="80" width="16" height="14" rx="3"/>
   <rect x="54" y="100" width="16" height="14" rx="3"/><rect x="76" y="100" width="16" height="14" rx="3"/><rect x="98" y="100" width="16" height="14" rx="3"/><rect x="120" y="100" width="26" height="14" rx="3"/></g>
   <rect x="64" y="120" width="72" height="10" rx="4" fill="#0078D4"/>
 </svg>`,
  artNet: `<svg width="180" height="180" viewBox="0 0 200 200">
   <circle cx="100" cy="100" r="82" fill="#0078D4" opacity=".1"/>
   <path d="M46 88Q100 36 154 88" stroke="#0078D4" stroke-width="8" fill="none" stroke-linecap="round"/>
   <path d="M66 112Q100 78 134 112" stroke="#369CE8" stroke-width="8" fill="none" stroke-linecap="round"/>
   <circle cx="100" cy="138" r="11" fill="#0078D4"/>
 </svg>`,
  artUser: `<svg width="180" height="180" viewBox="0 0 200 200">
   <circle cx="100" cy="100" r="82" fill="#0078D4" opacity=".1"/>
   <circle cx="100" cy="100" r="56" fill="#0078D4"/>
   <circle cx="100" cy="84" r="19" fill="#fff"/>
   <path d="M66 138c5-20 18-28 34-28s29 8 34 28a56 56 0 0 1-68 0z" fill="#fff"/>
 </svg>`,
  artShield: `<svg width="180" height="180" viewBox="0 0 200 200">
   <circle cx="100" cy="100" r="82" fill="#0078D4" opacity=".1"/>
   <path d="M100 40l52 20v38c0 34-22 54-52 64-30-10-52-30-52-64V60l52-20z" fill="#fff" stroke="#0078D4" stroke-width="5"/>
   <path d="M80 100l14 14 28-30" stroke="#0078D4" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
 </svg>`,
};
function wifiSig(lv) {
  const on = "#2b2b2b",
    off = "#C3CDD7";
  return `<svg class="sig" width="18" height="18" viewBox="0 0 20 20" fill="none">
    <path d="M2.2 7.4Q10 1.2 17.8 7.4" stroke="${lv >= 3 ? on : off}" stroke-width="1.9" stroke-linecap="round"/>
    <path d="M4.9 10.6Q10 5.8 15.1 10.6" stroke="${lv >= 2 ? on : off}" stroke-width="1.9" stroke-linecap="round"/>
    <circle cx="10" cy="13.8" r="1.9" fill="${lv >= 1 ? on : off}"/></svg>`;
}

let oobeHistory = [],
  oobeGen = 0;
function oobeTimer(ms, fn) {
  const g = oobeGen;
  after(ms, () => {
    if (g === oobeGen) fn();
  });
}
function oobeShell(title, sub, inner, opts) {
  opts = opts || {};
  oobeGen++;
  const hasBack = oobeHistory.length > 1;
  setScreen(
    `<div class="oobe2">
    <div class="bgwall">${WALL}</div>
    <div class="bgtint"></div>
    <div class="oobe-card">
      <div class="oobe-left">
        ${hasBack ? `<div class="oobe-back" id="obk" title="Kembali">${OC.chevL}</div>` : ""}
        ${opts.art || OC.artGlobe}
      </div>
      <div class="oobe-right">
        <div class="oobe-content">
          <h1>${title}</h1>
          ${sub ? `<div class="sub">${sub}</div>` : ""}
          ${inner || ""}
        </div>
        <div class="oobe-foot"><div>${opts.footL || ""}</div><div>${opts.footR || ""}</div></div>
      </div>
    </div>
  </div>`,
    "t-ui t-oobe2",
  );
  if (hasBack)
    $("#obk").addEventListener("click", (e) => {
      e.stopPropagation();
      oobeBack();
    });
}
function bindEye(btn, inp) {
  if (!btn || !inp) return;
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const show = inp.type === "password";
    inp.type = show ? "text" : "password";
    btn.innerHTML = show ? OC.eyeOff : OC.eye;
  });
}

function oobeRegion() {
  newPhase("oobe");
  oobeHistory = ["region"];
  const C = [
    "Indonesia",
    "United States",
    "United Kingdom",
    "Australia",
    "Canada",
    "India",
    "Japan",
    "Malaysia",
    "New Zealand",
    "Philippines",
    "Singapore",
    "Thailand",
    "Vietnam",
    "Germany",
    "France",
    "Netherlands",
    "Spain",
    "Italy",
    "Brazil",
    "Mexico",
  ];
  oobeShell(
    "Is this the right country or region?",
    "Choose the country or region for your device.",
    `<div class="oobe-list">${C.map((c) => `<div class="obitem ${c === "Indonesia" ? "sel" : ""}">${c}</div>`).join("")}</div>`,
    { art: OC.artGlobe, footR: '<button class="bnext" id="ok">Yes</button>' },
  );
  $$(".obitem", screenEl).forEach((o) =>
    o.addEventListener("click", () => {
      $$(".obitem", screenEl).forEach((x) => x.classList.remove("sel"));
      o.classList.add("sel");
    }),
  );
  $("#ok").addEventListener("click", () => oobeGo("keyboard"));
  hint("OOBE Windows 11: Pilih negara (default: Indonesia) lalu klik Yes.");
}
function oobeKeyboard() {
  const K = [
    "US",
    "United Kingdom",
    "Indonesian",
    "Australian",
    "Canadian French",
    "Japanese",
    "Korean",
  ];
  oobeShell(
    "Is this the right keyboard layout?",
    "You can add a second keyboard layout later in Settings.",
    `<div class="oobe-list">${K.map((k, i) => `<div class="obitem ${i === 0 ? "sel" : ""}">${k}</div>`).join("")}</div>`,
    {
      art: OC.artKbd,
      footL: '<a class="wlink" id="skip">Skip</a>',
      footR: '<button class="bnext" id="ok">Yes</button>',
    },
  );
  $$(".obitem", screenEl).forEach((o) =>
    o.addEventListener("click", () => {
      $$(".obitem", screenEl).forEach((x) => x.classList.remove("sel"));
      o.classList.add("sel");
    }),
  );
  $("#ok").addEventListener("click", () => oobeGo("network"));
  $("#skip").addEventListener("click", () => oobeGo("network"));
  hint('Layout "US" sudah sesuai \u2014 klik Yes (atau Skip).');
}
function oobeNetwork() {
  const W = [
    ["LabKomputer_5G", 3],
    ["HomeNet", 3],
    ["INDOHOME-4A71", 2],
    ["MiFi-Andi", 1],
  ];
  oobeShell(
    "Let's connect you to a network",
    "Connect to Wi-Fi to continue setup, or skip if no network driver is available yet.",
    `<div class="oobe-list" style="max-height:none">
      ${W.map((w) => `<div class="wifirow2">${wifiSig(w[1])}<span class="nm">${w[0]}</span>${ICON.lock}</div>`).join("")}
      <div id="netstat" class="netstat2"></div>
      <div id="pwdbox" class="pwdexp" hidden>
        <div style="font-size:12.5px;color:#5f5f5f;margin-bottom:8px">Enter the network security key</div>
        <div class="pwbox"><input class="winput" id="wpass" type="password" placeholder="Network security key" autocomplete="off"><button class="pweye" id="weye" tabindex="-1">${OC.eye}</button></div>
        <div style="display:flex;gap:10px;margin-top:10px">
          <button class="bnext" id="wconn">Connect</button>
          <button class="wbtn sec" id="wcancel">Cancel</button>
        </div>
      </div>
    </div>`,
    {
      art: OC.artNet,
      footL: `<a class="wlink" id="noint" style="visibility:hidden">I don't have internet</a>`,
      footR: `<button class="bnext" id="ok" disabled title="Aktif setelah terhubung ke internet">Next</button>`,
    },
  );
  let connecting = false,
    revealed = false,
    connSeq = 0;
  const reveal = () => {
    if (revealed) return;
    revealed = true;
    const n = $("#noint");
    if (n) {
      n.style.visibility = "visible";
      tone(950, 0.06, "sine", 0.06);
    }
  };
  oobeTimer(4000, reveal);
  bindEye($("#weye"), $("#wpass"));
  $$(".wifirow2", screenEl).forEach((r) =>
    r.addEventListener("click", () => {
      if (connecting) return;
      $$(".wifirow2", screenEl).forEach((x) => x.classList.remove("sel"));
      r.classList.add("sel");
      $("#pwdbox").hidden = false;
      $("#netstat").textContent = "";
      after(60, () => {
        const w = $("#wpass");
        if (w) w.focus();
      });
    }),
  );
  $("#wcancel").addEventListener("click", () => {
    connSeq++;
    connecting = false;
    $$(".wifirow2", screenEl).forEach((x) => x.classList.remove("sel"));
    $("#pwdbox").hidden = true;
    $("#netstat").textContent = "";
  });
  const tryConn = () => {
    if (connecting) return;
    connecting = true;
    const my = ++connSeq;
    $("#netstat").className = "netstat2";
    $("#netstat").textContent = "Checking network requirements\u2026";
    oobeTimer(2200, () => {
      if (my !== connSeq || !$("#netstat")) return;
      $("#netstat").className = "netstat2 err";
      $("#netstat").innerHTML =
        `${OC.errIc}<span>Connect was unsuccessful \u2014 no working network driver on this device.</span>`;
      errBeep();
      connecting = false;
      reveal();
    });
  };
  $("#wconn").addEventListener("click", tryConn);
  $("#wpass").addEventListener("keydown", (e) => {
    if (e.key === "Enter") tryConn();
  });
  $("#noint").addEventListener("click", () => oobeGo("limited"));
  hint(
    'Klik Wi-Fi \u2192 Connect (driver belum ada), atau tunggu 4 detik hingga link "I don\u2019t have internet" muncul.',
  );
}
function oobeLimited() {
  oobeShell(
    "Connect now to save time later",
    "You can download updates and sign in with a Microsoft account later after installing network drivers.",
    `<div class="offnote">${OC.cloudOff}<span>This PC doesn\u2019t have a working network driver yet, so Setup will create an offline local user account instead.</span></div>`,
    {
      art: OC.artGlobe,
      footL: '<a class="wlink" id="cont">Continue with limited setup</a>',
      footR: '<button class="bnext" id="retry">Connect now</button>',
    },
  );
  $("#cont").addEventListener("click", () => oobeGo("account"));
  $("#retry").addEventListener("click", () => oobeGo("network"));
  hint(
    'Klik "Continue with limited setup" di kiri bawah untuk membuat akun lokal.',
  );
}
function oobeAccount() {
  oobeShell(
    "Who's going to use this device?",
    "Enter a name for your local Windows 11 account.",
    `<div class="acc-ava">${OC.person}</div>
     <div class="serr" id="aerr"></div>
     <input class="winput" id="uname" placeholder="Name" maxlength="20" autocomplete="off">`,
    { art: OC.artUser, footR: '<button class="bnext" id="ok">Next</button>' },
  );
  after(60, () => {
    const u = $("#uname");
    if (u) u.focus();
  });
  $("#ok").addEventListener("click", () => {
    const n = $("#uname").value.trim();
    if (!n) {
      errBeep();
      $("#aerr").textContent = "Please enter a name.";
      return;
    }
    S.user.name = n;
    oobeGo("password");
  });
  hint('Masukkan nama pengguna (mis. "Siswa" atau nama Anda) lalu klik Next.');
}
function oobePassword() {
  const pf = (id, ph) =>
    `<div class="pwbox" style="margin-bottom:10px"><input class="winput" id="${id}" type="password" placeholder="${ph}" autocomplete="off"><button class="pweye" data-t="${id}" tabindex="-1">${OC.eye}</button></div>`;
  oobeShell(
    "Create a super memorable password",
    "Leave both fields blank if you prefer to sign in without a password.",
    `${pf("p1", "Password")}${pf("p2", "Confirm password")}<div class="serr" id="perr"></div>`,
    { art: OC.artShield, footR: '<button class="bnext" id="ok">Next</button>' },
  );
  $$(".pweye", screenEl).forEach((b) => bindEye(b, $("#" + b.dataset.t)));
  after(60, () => {
    const p = $("#p1");
    if (p) p.focus();
  });
  $("#ok").addEventListener("click", () => {
    const a = $("#p1").value,
      b = $("#p2").value;
    if (a !== b) {
      errBeep();
      $("#perr").textContent =
        "The passwords you entered don't match. Try again.";
      return;
    }
    S.user.password = a;
    a ? oobeGo("sq") : oobeGo("privacy");
  });
  hint(
    "Isi password dua kali atau kosongkan keduanya untuk masuk tanpa password, lalu klik Next.",
  );
}
function oobeSQ() {
  const Qs = [
    "What was your childhood nickname?",
    "What's the name of your first pet?",
    "What city were you born in?",
    "What was your first car?",
    "What's your mother's maiden name?",
  ];
  oobeShell(
    "Add security questions for this account",
    "In case you forget your password, these questions help recover your local account.",
    [0, 1, 2]
      .map(
        () =>
          `<div class="sqrow2"><select class="winput">${Qs.map((q) => `<option>${q}</option>`).join("")}</select><input class="winput sqin" placeholder="Your answer"></div>`,
      )
      .join(""),
    { art: OC.artShield, footR: '<button class="bnext" id="ok">Next</button>' },
  );
  $("#ok").addEventListener("click", () => {
    const ok = $$(".sqin", screenEl).every((i) => i.value.trim());
    if (!ok) {
      errBeep();
      $$(".sqin", screenEl).forEach(
        (i) => (i.style.borderColor = i.value.trim() ? "" : "#C42B1C"),
      );
      return;
    }
    oobeGo("privacy");
  });
  hint("Isi jawaban bebas untuk 3 pertanyaan keamanan lalu klik Next.");
}
function oobePrivacy() {
  const P = [
    [
      "Location",
      "Let apps use your precise location and location history.",
      "pin",
      "b",
    ],
    ["Find my device", "Track your device if you lose it.", "mon", "g"],
    [
      "Diagnostic data",
      "Send optional diagnostic data to Microsoft.",
      "pulse",
      "p",
    ],
    [
      "Inking & typing",
      "Improve language recognition and suggestions.",
      "pen",
      "o",
    ],
    [
      "Tailored experiences",
      "Get personalized tips and recommendations.",
      "spark",
      "t",
    ],
  ];
  oobeShell(
    "Choose privacy settings for your device",
    "Select your preferred privacy toggles before finishing setup.",
    P.map(
      (p, i) =>
        `<div class="prow2"><div class="picon ${p[3]}">${OC[p[2]]}</div><div style="flex:1"><div class="pn2">${p[0]}</div><div class="pd2">${p[1]}</div></div><div class="tog ${i >= 2 ? "on" : ""}" role="switch" aria-checked="${i >= 2 ? "true" : "false"}"></div></div>`,
    ).join(""),
    {
      art: OC.artShield,
      footR: '<button class="bnext" id="ok">Accept</button>',
    },
  );
  $$(".tog", screenEl).forEach((t) =>
    t.addEventListener("click", () => {
      const on = t.classList.toggle("on");
      t.setAttribute("aria-checked", String(on));
      tone(1200, 0.03, "square", 0.05);
    }),
  );
  $("#ok").addEventListener("click", oobeFinal);
  hint("Atur switch privasi sesuai keinginan lalu klik Accept.");
}
async function oobeFinal() {
  newPhase("final");
  const g = S.gen;
  S.installed = true;
  S.instDate = new Date();
  const blue = (txt, sub) =>
    setScreen(
      `<div class="readyblue">${ring(42, "#fff")}<div class="rbtxt">${txt}</div>${sub ? `<div class="rbsub">${sub}</div>` : ""}</div>`,
      "t-ui t-oobe2",
    );
  blue("Hi", "");
  hint(
    "Sebentar lagi \u2014 Windows 11 sedang menyiapkan desktop untuk Anda\u2026",
  );
  const msgs = [
    ["Getting things ready for you", "Don't turn off your PC", 2400],
    ["This might take a few minutes", "Don't turn off your PC", 2400],
    ["Almost there", "Leave everything to us", 2000],
    ["Welcome, " + esc(S.user.name), "", 2000],
  ];
  for (const m of msgs) {
    await wait(m[2]);
    if (g !== S.gen) return;
    blue(m[0], m[1]);
  }
  await wait(2000);
  if (g !== S.gen) return;
  showDesktop(true);
}

const OOBE_FN = {
  region: oobeRegion,
  keyboard: oobeKeyboard,
  network: oobeNetwork,
  limited: oobeLimited,
  account: oobeAccount,
  password: oobePassword,
  sq: oobeSQ,
  privacy: oobePrivacy,
};
function oobeGo(n) {
  oobeHistory.push(n);
  const f = OOBE_FN[n];
  if (f) f();
}
function oobeBack() {
  if (oobeHistory.length > 1) {
    oobeHistory.pop();
    const f = OOBE_FN[oobeHistory[oobeHistory.length - 1]];
    if (f) f();
  }
}

screenEl.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || S.phase !== "oobe") return;
  const t = e.target;
  if (t && t.tagName === "SELECT") return;
  if (t && t.id === "p1" && $("#p2") && $("#p1").value && !$("#p2").value) {
    e.preventDefault();
    $("#p2").focus();
    return;
  }
  const b = $("#ok");
  if (b && !b.disabled) {
    e.preventDefault();
    b.click();
  }
});

/* ================= DESKTOP WINDOWS 11 ================= */
const STARTFILES = {
  "welcome.txt":
    'Selamat! Instalasi Windows 11 selesai.\n\nCoba buka Start menu, klik kanan desktop, cek partisi di This PC, atau ketik "help" di Terminal.\n',
  "getting-started.txt":
    'Panduan singkat Windows 11:\n\n- Start menu : klik logo Windows di taskbar\n- Widgets & Task view : tombol di sebelahnya\n- Quick Settings : klik ikon jaringan di kanan bawah (slider mengatur volume suara simulasi)\n- Start > Power : Sleep / Restart / Shut down\n- Terminal : ketik "help" atau "systeminfo"\n',
};

function deskHTML() {
  return `<div class="desk">
    <div class="wall ${S.wall === "solid" ? "solidbg" : ""}" id="wall">${S.wall === "solid" ? "" : WALL}</div>
    <div class="icons" id="icons"></div>
    <div class="winlayer" id="winlayer"></div>
    <div class="wpanel" id="wg">
      <div class="wcard"><div class="wt">Sukabumi</div><div class="ww">26&deg;C</div><div>Cerah berawan &middot; kelembapan 74%</div></div>
      <div class="wcard"><div class="wt" id="wgclock">&mdash;</div><div>Waktu lokal &middot; ${esc(S.user.name || "")}</div></div>
      <div class="wcard"><b>Info Sistem</b>
        <div style="margin-top:4px">${esc(S.edition)} 24H2 terinstal pada VM-SSD 512GB.</div></div>
    </div>
    <div class="qpanel" id="qs">
      <div id="qnetSlot"></div>
      <div class="qvol">${ICON.vol}<input type="range" id="qslider" min="0" max="100" value="${Math.round(VOL * 50)}"></div>
      <div class="qfoot">Battery 88% &middot; about 4 hr 12 min (estimated)</div>
    </div>
    <div class="cpanel" id="calFlyout"></div>
    ${startHTML()}
    <div class="taskbar">
      <div class="tcenter">
        <button class="tk" id="btnStart" title="Start">${wlogo(22, "#0078D4", true)}</button>
        <div class="tksearch" id="btnSearch" title="Search">${ICON.magnify}<span>Search</span></div>
        <button class="tk" id="btnTV" title="Task view">${AI.taskview}</button>
        <button class="tk" id="btnWG" title="Widgets">${AI.widgets}</button>
        <button class="tk" data-app="explorer" title="File Explorer">${AI.explorer}</button>
        <button class="tk" data-app="edge" title="Microsoft Edge">${AI.edge}</button>
        <button class="tk" data-app="terminal" title="Terminal">${AI.terminal}</button>
      </div>
      <div class="tray">
        <div class="trbtn" id="trNet" title="Network">${ICON.chev}${ICON.wifi}${ICON.vol}</div>
        <div class="trbtn" id="trBat" title="Battery">${ICON.batt}</div>
        <div class="trbtn clock" id="trClock" title="Calendar"><div><div id="tbTime"></div><div id="tbDate"></div></div></div>
      </div>
    </div>
    <div class="toasts" id="toasts"></div>
  </div>`;
}
function startHTML() {
  const apps = [
    ["edge", "Edge", AI.edge],
    ["mail", "Mail", AI.mail],
    ["calendar", "Calendar", AI.calendar(new Date().getDate())],
    ["store", "Store", AI.store],
    ["photos", "Photos", AI.photos],
    ["settings", "Settings", AI.settings],
    ["devmgmt", "Device Mgr", AI.devmgmt],
    ["notepad", "Notepad", AI.notepad],
    ["terminal", "Terminal", AI.terminal],
  ];
  return `<div class="start" id="start">
    <div class="search">${ICON.magnify}<input class="sinput" id="sinput" placeholder="Type here to search"></div>
    <h6>Pinned</h6>
    <div class="pinned">${apps.map((a) => `<div class="papp" data-app="${a[0]}"><div class="pic">${a[2]}</div><div class="n">${a[1]}</div></div>`).join("")}</div>
    <h6>Recommended</h6>
    <div class="reco">
      <div class="rapp" data-file="welcome.txt">${AI.txt}<div><b>Welcome to Windows 11.txt</b><span>Recently added</span></div></div>
      <div class="rapp" data-file="getting-started.txt">${AI.txt}<div><b>Getting started.txt</b><span>Recently added</span></div></div>
    </div>
    <div class="startfoot">
      <div class="user">${avatarHTML(28)}<span>${esc(S.user.name || "User")}</span></div>
      <div class="pwrbtn" id="pwr" title="Power">${ICON.power}</div>
      <div class="pmenu" id="pmenu">
        <div class="pmi" data-a="sleep">Sleep</div>
        <div class="pmi" data-a="restart">Restart</div>
        <div class="pmi" data-a="shutdown">Shut down</div>
      </div>
    </div>
  </div>`;
}
function showDesktop(first) {
  newPhase("desktop");
  if (first || (!Object.keys(DF.files).length && !DF.folders.length))
    DF = { files: Object.assign({}, STARTFILES), folders: [] };
  openApps = new Set();
  setScreen(deskHTML(), "t-ui t-desktop");
  initDesktop(first);
}
function deskModel() {
  return [
    {
      id: "recycle",
      label: "Recycle Bin",
      icon: AI.recycle,
      open: () => openApp("recycle"),
    },
    {
      id: "pc",
      label: "This PC",
      icon: AI.pc,
      open: () => openApp("explorer"),
    },
    ...DF.folders.map((f, i) => ({
      id: "f" + i,
      label: f,
      icon: AI.folder,
      open: () => openFolder(f),
    })),
    ...Object.keys(DF.files).map((k) => ({
      id: "t" + k,
      label: k,
      icon: AI.txt,
      open: () => openNotepad(k, DF.files[k]),
    })),
  ];
}
function renderIcons() {
  const m = deskModel();
  $("#icons").innerHTML = m
    .map(
      (it, i) =>
        `<div class="dicon" data-id="${it.id}" style="left:${18 + Math.floor(i / 6) * 94}px;top:${14 + (i % 6) * 92}px"><div class="ic">${it.icon}</div><div class="lb">${esc(it.label)}</div></div>`,
    )
    .join("");
  $$(".dicon").forEach((d) => {
    d.addEventListener("click", (e) => {
      e.stopPropagation();
      $$(".dicon").forEach((x) => x.classList.remove("sel"));
      d.classList.add("sel");
    });
    d.addEventListener("dblclick", () => {
      const it = deskModel().find((m) => m.id === d.dataset.id);
      if (it) it.open();
    });
    d.addEventListener("contextmenu", (e) => iconContext(e, d.dataset.id));
  });
}
function initDesktop(first) {
  renderIcons();
  const fmtT = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const fmtD = new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const tick = () => {
    const n = new Date();
    if ($("#tbTime")) $("#tbTime").textContent = fmtT.format(n);
    if ($("#tbDate")) $("#tbDate").textContent = fmtD.format(n);
    if ($("#wgclock")) $("#wgclock").textContent = fmtT.format(n);
    if ($("#cpLiveTime"))
      $("#cpLiveTime").textContent = new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }).format(n);
  };
  tick();
  every(1000, tick);

  // Start menu (klik kiri) & menu Win+X (klik kanan)
  $("#btnStart").addEventListener("click", (e) => {
    e.stopPropagation();
    toggleStart();
  });
  $("#btnStart").addEventListener("contextmenu", (e) => {
    e.preventDefault();
    e.stopPropagation();
    closeStart();
    const r = screenEl.getBoundingClientRect();
    showCtx(
      [
        { t: "Device Manager", a: "devmgmt" },
        { t: "Settings", a: "settings" },
        { t: "File Explorer", a: "explorer" },
        { t: "Terminal", a: "terminal" },
        "-",
        { t: "Shut down", a: "shutdown" },
      ],
      e.clientX - r.left,
      r.height - 240,
      (a) => {
        if (a === "shutdown") shutdownPC();
        else openApp(a);
      },
    );
  });

  $("#btnSearch").addEventListener("click", (e) => {
    e.stopPropagation();
    toggleStart(true);
  });
  $("#btnTV").addEventListener("click", (e) => {
    e.stopPropagation();
    cycleWindows();
  });
  $("#btnWG").addEventListener("click", (e) => {
    e.stopPropagation();
    togglePanel("wg");
  });
  $$(".tk[data-app]").forEach((b) =>
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      openApp(b.dataset.app);
    }),
  );

  // Tray kanan bawah
  $("#trNet").addEventListener("click", (e) => {
    e.stopPropagation();
    closeCalFlyout();
    closeStart();
    togglePanel("qs");
  });
  $("#trBat").addEventListener("click", (e) => {
    e.stopPropagation();
    toast("Battery", "88% remaining \u2014 about 4 hours 12 minutes left.");
  });
  $("#trClock").addEventListener("click", (e) => {
    e.stopPropagation();
    toggleCalFlyout();
  });
  $("#calFlyout").addEventListener("click", (e) => e.stopPropagation());

  // Pencarian & aplikasi di Start menu
  $("#sinput").addEventListener("input", () => {
    const q = $("#sinput").value.toLowerCase();
    $$(".papp").forEach(
      (p) =>
        (p.style.display = p.textContent.toLowerCase().includes(q)
          ? ""
          : "none"),
    );
  });
  $$(".papp").forEach((p) =>
    p.addEventListener("click", () => {
      openApp(p.dataset.app);
      closeStart();
    }),
  );
  $$(".rapp").forEach((p) =>
    p.addEventListener("click", () => {
      openNotepad(p.dataset.file, DF.files[p.dataset.file] || "");
      closeStart();
    }),
  );
  $("#pwr").addEventListener("click", (e) => {
    e.stopPropagation();
    $("#pmenu").classList.toggle("open");
  });
  $$(".pmi").forEach((m) =>
    m.addEventListener("click", () => {
      const a = m.dataset.a;
      closeStart();
      if (a === "sleep") lockScreen();
      if (a === "restart") restartPC();
      if (a === "shutdown") shutdownPC();
    }),
  );

  // Quick Settings: volume + sinkronisasi Wi-Fi/Tray
  $("#qslider").addEventListener("input", (e) => {
    VOL = e.target.value / 50;
  });
  $("#qs").addEventListener("click", (e) => e.stopPropagation());
  syncNetworkUI();

  if (first) {
    screenEl.classList.add("firstboot");
    after(900, () => screenEl.classList.remove("firstboot"));
    chime();
    after(1500, () =>
      toast(
        "Welcome to Windows 11",
        "Instalasi " +
          esc(S.edition) +
          " selesai! Cek This PC, Settings, atau Device Manager.",
      ),
    );
  }
  if (S.plugged && S.boot1 === "usb")
    hint(
      "Instalasi selesai! Cabut flashdisk di port USB sebelum restart agar PC tidak kembali masuk installer.",
    );
  else
    hint(
      "Instalasi selesai! Buka Device Manager untuk menginstal driver Wi-Fi, lalu uji koneksi di Quick Settings & Edge.",
    );
}

/* --- SINKRONISASI QUICK SETTINGS & TRAY --- */
const LAB_WIFIS = [
  { ssid: "LabKomputer_5G", sig: 3, ip: "192.168.10.24" },
  { ssid: "HomeNet", sig: 3, ip: "192.168.1.18" },
  { ssid: "INDOHOME-4A71", sig: 2, ip: "192.168.100.42" },
];

function renderQuickNet() {
  const slot = $("#qnetSlot");
  if (!slot) return;
  const hasDrv = S.netDriver;
  const wifiLabel = !hasDrv
    ? "No Wi-Fi"
    : S.wifiOn
      ? S.wifiSSID || "Wi-Fi On"
      : "Wi-Fi Off";

  let extra = "";
  if (!hasDrv) {
    extra = `<div class="qnet-msg">Driver Wi-Fi belum terinstal. <a id="qOpenDM">Buka Device Manager</a> untuk menginstal driver <b>Network Controller</b>.</div>`;
  } else if (S.wifiOn) {
    extra = `<div class="qnet-list">${LAB_WIFIS.map((w) => {
      const conn = S.wifiSSID === w.ssid;
      return `<div class="qnet-row ${conn ? "conn" : ""}" data-ssid="${w.ssid}">${wifiSig(w.sig)}<span>${w.ssid}</span><span class="qst">${conn ? "Connected" : "Connect"}</span></div>`;
    }).join("")}</div>`;
  }

  slot.innerHTML = `
    <div class="qrow">
      <div class="qbtn ${hasDrv && S.wifiOn ? "on" : ""} ${hasDrv ? "" : "dis"}" id="qwifi">${ICON.wifi}<span>${esc(wifiLabel)}</span></div>
      <div class="qbtn ${S.btOn ? "on" : ""}" id="qbt">${ICON.bt}<span>Bluetooth</span></div>
    </div>
    ${extra}`;

  const qOpen = $("#qOpenDM", slot);
  if (qOpen)
    qOpen.addEventListener("click", () => {
      const q = $("#qs");
      if (q) q.classList.remove("open");
      openApp("devmgmt");
    });

  $("#qwifi", slot).addEventListener("click", () => {
    if (!S.netDriver) {
      errBeep();
      toast(
        "Wi-Fi Tidak Tersedia",
        "Instal driver Network Controller melalui Device Manager terlebih dahulu.",
      );
      return;
    }
    S.wifiOn = !S.wifiOn;
    if (S.wifiOn && !S.wifiSSID) S.wifiSSID = LAB_WIFIS[0].ssid;
    tone(S.wifiOn ? 1350 : 900, 0.04, "sine", 0.06);
    syncNetworkUI();
  });

  $("#qbt", slot).addEventListener("click", () => {
    S.btOn = !S.btOn;
    renderQuickNet();
  });

  $$(".qnet-row", slot).forEach((r) =>
    r.addEventListener("click", () => {
      const target = r.dataset.ssid;
      if (S.wifiSSID === target) {
        S.wifiSSID = "";
        toast("Wi-Fi", "Terputus dari " + target + ".");
      } else {
        S.wifiSSID = target;
        tone(1400, 0.05, "sine", 0.06);
        toast(
          "Wi-Fi Terhubung",
          "PC sekarang terhubung ke " + target + " (Local Network).",
        );
      }
      syncNetworkUI();
    }),
  );
}

function syncNetworkUI() {
  renderQuickNet();
  const tr = $("#trNet");
  if (tr) {
    tr.style.opacity = isOnline() ? "1" : "0.42";
    tr.title = isOnline()
      ? "Connected to " + S.wifiSSID + " (AXM Wi-Fi 6 AX200)"
      : S.netDriver
        ? "Wi-Fi terputus \u2014 klik untuk menghubungkan"
        : "Driver jaringan belum terinstal";
  }
  refreshSettingsIfOpen();
  refreshEdgeBadge();
}
function deskGlobalClick(e) {
  if (
    !e.target.closest(".start") &&
    !e.target.closest("#btnStart") &&
    !e.target.closest("#btnSearch")
  )
    closeStart();
  if (!e.target.closest(".wpanel") && !e.target.closest("#btnWG")) {
    const w = $("#wg");
    if (w) w.classList.remove("open");
  }
  if (!e.target.closest(".qpanel") && !e.target.closest("#trNet")) {
    const q = $("#qs");
    if (q) q.classList.remove("open");
  }
  if (!e.target.closest(".startfoot")) {
    const pm = $("#pmenu");
    if (pm) pm.classList.remove("open");
  }
  if (!e.target.closest(".cmenu")) hideCtx();
  if (!e.target.closest(".dicon"))
    $$(".dicon").forEach((d) => d.classList.remove("sel"));
  if (!e.target.closest(".cpanel") && !e.target.closest("#trClock"))
    closeCalFlyout();
}
function toggleStart(focus) {
  const s = $("#start");
  if (!s) return;
  s.classList.toggle("open");
  if (s.classList.contains("open") && focus)
    after(60, () => $("#sinput").focus());
}
function closeStart() {
  const s = $("#start");
  if (s) s.classList.remove("open");
}
function togglePanel(id) {
  const p = $("#" + id);
  if (!p) return;
  p.classList.toggle("open");
}
function cycleWindows() {
  const ws = $$(".win");
  if (!ws.length) {
    toast("Task view", "Tidak ada jendela terbuka.");
    return;
  }
  bringFront(ws[0]);
  ws[0].style.display = "flex";
}
function toast(title, body) {
  const c = $("#toasts");
  if (!c) return;
  c.insertAdjacentHTML(
    "beforeend",
    `<div class="toast"><b>${title}</b><p>${body}</p></div>`,
  );
  const t = c.lastElementChild;
  after(5200, () => t.remove());
}

/* --- context menu desktop --- */
function hideCtx() {
  const c = $("#ctx");
  if (c) c.remove();
}
function showCtx(items, x, y, handler) {
  hideCtx();
  const c = document.createElement("div");
  c.id = "ctx";
  c.className = "cmenu";
  c.innerHTML = items
    .map((it) =>
      it === "-"
        ? '<div class="csep"></div>'
        : it.sub
          ? `<div class="cmi csub">${it.t}<span style="margin-left:auto">&rsaquo;</span><div class="sub">${it.sub.map((s) => `<div class="cmi" data-a="${s.a}">${s.t}</div>`).join("")}</div></div>`
          : `<div class="cmi ${it.dis ? "dis" : ""}" data-a="${it.a || ""}">${it.t}</div>`,
    )
    .join("");
  $(".desk").appendChild(c);
  const r = screenEl.getBoundingClientRect();
  c.style.left = Math.min(x, r.width - 250) + "px";
  c.style.top = Math.min(y, r.height - c.offsetHeight - 70) + "px";
  $$(".cmi[data-a]", c).forEach((m) => {
    if (m.classList.contains("dis")) return;
    m.addEventListener("click", (ev) => {
      ev.stopPropagation();
      handler(m.dataset.a);
      hideCtx();
    });
  });
  c.addEventListener("click", (e) => e.stopPropagation());
  c.addEventListener("contextmenu", (e) => e.preventDefault());
}
function deskContext(e) {
  const ic = $("#icons");
  showCtx(
    [
      {
        t: "View",
        sub: [
          { t: "Large icons", a: "viewL" },
          { t: "Medium icons", a: "viewM" },
          { t: "Small icons", a: "viewS" },
        ],
      },
      { t: "Sort by", sub: [{ t: "Name", a: "sortN" }] },
      { t: "Refresh", a: "refresh" },
      "-",
      { t: "Paste", dis: 1 },
      "-",
      { t: "Open in Terminal", a: "terminal" },
      {
        t: "New",
        sub: [
          { t: "Folder", a: "newfolder" },
          { t: "Text Document", a: "newtxt" },
        ],
      },
      "-",
      { t: "Display settings", a: "display" },
      { t: "Personalize", a: "personalize" },
    ],
    e.clientX - screenEl.getBoundingClientRect().left,
    e.clientY - screenEl.getBoundingClientRect().top,
    (a) => {
      if (a === "refresh") renderIcons();
      else if (a === "viewL") {
        ic.className = "icons big";
      } else if (a === "viewM") {
        ic.className = "icons";
      } else if (a === "viewS") {
        ic.className = "icons small";
      } else if (a === "sortN") {
        DF.folders.sort();
        DF.files = Object.keys(DF.files)
          .sort()
          .reduce((o, k) => ((o[k] = DF.files[k]), o), {});
        renderIcons();
      } else if (a === "terminal") openApp("terminal");
      else if (a === "newfolder") {
        let n = "New folder",
          i = 2;
        while (DF.folders.includes(n)) n = "New folder (" + i++ + ")";
        DF.folders.push(n);
        renderIcons();
      } else if (a === "newtxt") {
        let n = "New Text Document.txt",
          i = 2;
        while (DF.files[n] != null) n = "New Text Document (" + i++ + ").txt";
        DF.files[n] = "";
        renderIcons();
      } else if (a === "display") openSettings("system");
      else if (a === "personalize") openSettings("personalize");
    },
  );
}
function iconContext(e, id) {
  e.preventDefault();
  e.stopPropagation();
  const userItem = id.startsWith("f") || id.startsWith("t");
  showCtx(
    [{ t: "Open", a: "open" }, "-", { t: "Delete", a: "del", dis: !userItem }],
    e.clientX - screenEl.getBoundingClientRect().left,
    e.clientY - screenEl.getBoundingClientRect().top,
    (a) => {
      if (a === "open") {
        const it = deskModel().find((m) => m.id === id);
        if (it) it.open();
      }
      if (a === "del") {
        if (id.startsWith("f")) {
          DF.folders.splice(+id.slice(1), 1);
          renderIcons();
        } else if (id.startsWith("t")) {
          delete DF.files[id.slice(1)];
          renderIcons();
        }
      }
    },
  );
}

/* --- window manager --- */
function openWin(id, title, icon, bodyHTML, opts) {
  const sid = "win-" + String(id).replace(/[^a-zA-Z0-9_-]/g, "_");
  let existing = document.getElementById(sid);
  if (existing) {
    existing.style.display = "flex";
    bringFront(existing);
    return existing;
  }
  const layer = $("#winlayer");
  if (!layer) return;
  const r = screenEl.getBoundingClientRect();
  const ww = Math.min((opts && opts.w) || 640, r.width - 24);
  const wh = Math.min((opts && opts.h) || 440, r.height - 130);
  const n = layer.children.length;
  const w = document.createElement("div");
  w.className = "win";
  w.id = sid;
  w.style.width = ww + "px";
  w.style.height = wh + "px";
  w.style.left = Math.max(8, Math.min(50 + n * 26, r.width - ww - 8)) + "px";
  w.style.top = Math.max(8, Math.min(30 + n * 22, r.height - wh - 58)) + "px";
  w.style.zIndex = ++zTop;
  w.innerHTML = `<div class="winbar"><div class="t">${icon}<span>${title}</span></div>
    <div class="winctl"><button class="wc" data-a="min" title="Minimize">${ICON.wmin}</button>
    <button class="wc" data-a="max" title="Maximize">${ICON.wmax}</button>
    <button class="wc close" data-a="close" title="Close">${ICON.wclose}</button></div></div>
    <div class="winbody">${bodyHTML}</div>`;
  layer.appendChild(w);
  w.addEventListener("pointerdown", () => bringFront(w));
  $$(".wc", w).forEach((b) =>
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      if (b.dataset.a === "close") {
        w.remove();
        openApps.delete(id);
        updTaskbarInd();
      }
      if (b.dataset.a === "min") w.style.display = "none";
      if (b.dataset.a === "max") w.classList.toggle("max");
    }),
  );
  const bar = $(".winbar", w);
  bar.addEventListener("pointerdown", (ev) => {
    if (ev.target.closest(".wc") || w.classList.contains("max")) return;
    const sx = ev.clientX - w.offsetLeft,
      sy = ev.clientY - w.offsetTop;
    const move = (e2) => {
      w.style.left =
        Math.max(-ww + 140, Math.min(e2.clientX - sx, r.width - 60)) + "px";
      w.style.top =
        Math.max(0, Math.min(e2.clientY - sy, r.height - 60)) + "px";
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  });
  openApps.add(id);
  updTaskbarInd();
  return w;
}
function bringFront(w) {
  w.style.zIndex = ++zTop;
}
function updTaskbarInd() {
  $$(".tk[data-app]").forEach((b) =>
    b.classList.toggle("open", openApps.has(b.dataset.app)),
  );
}

/* --- aplikasi --- */
function openApp(id) {
  switch (id) {
    case "devmgmt":
      openDevMgmt();
      break;
    case "explorer":
      openExplorer();
      break;
    case "edge":
      openEdge();
      break;
    case "terminal":
      openCmd();
      break;
    case "notepad":
      openNotepad("Untitled.txt", "");
      break;
    case "settings":
      openSettings("system");
      break;
    case "mail":
      openMail();
      break;
    case "calendar":
      openCalendar(0);
      break;
    case "store":
      openStore();
      break;
    case "photos":
      openWin(
        "photos",
        "Photos",
        AI.photos,
        `<div class="empty"><div class="big">${AI.photos}</div><p>Nothing to see here yet.</p><p class="mut">Import photos from a device or connect to the cloud \u2014 this PC is offline.</p></div>`,
        { w: 640, h: 420 },
      );
      break;
    case "recycle":
      openWin(
        "recycle",
        "Recycle Bin",
        AI.recycle,
        `<div class="empty"><div class="big">${AI.recycle}</div><p>This folder is empty.</p></div>`,
        { w: 620, h: 400 },
      );
      break;
  }
}
function explorerHTML() {
  const usb = S.plugged,
    uLtr = usbLetter();
  const sideDrives = S.drives
    .map(
      (d) =>
        `<div class="es" data-d="${d.letter}">${esc(d.letter === "C" ? "Local Disk (C:)" : "New Volume (" + d.letter + ":)")}</div>`,
    )
    .join("");
  const mainDrives = S.drives
    .map((d) => {
      const freeMB = Math.max(0, d.totalMB - d.usedMB);
      const pct = Math.max(
        1,
        Math.min(100, Math.round((d.usedMB / d.totalMB) * 100)),
      );
      return `<div class="drive" data-d="${d.letter}">${AI.drive}<div style="flex:1"><div class="dn">${esc(d.label)}</div><div class="dbart"><i style="width:${pct}%"></i></div></div><div class="df">${fmtSize(freeMB)} free of ${fmtSize(d.totalMB)}</div></div>`;
    })
    .join("");
  return `<div class="exp"><div class="expside">
    <div class="es on" data-d="all">This PC</div>
    ${sideDrives}
    ${usb ? `<div class="es" data-d="usb">Voyager (${uLtr}:)</div>` : ""}
  </div><div class="expm"><h4>This PC &mdash; Devices and drives</h4>
    ${mainDrives}
    ${usb ? `<div class="drive" data-d="usb">${AI.usbd}<div style="flex:1"><div class="dn">Voyager (${uLtr}:)</div><div class="dbart"><i style="width:9%"></i></div></div><div class="df">56.8 GB free of 62.4 GB</div></div>` : ""}
  </div></div>`;
}
function bindExplorer(w) {
  $$(".es", w).forEach((s) =>
    s.addEventListener("click", () => {
      $$(".es", w).forEach((x) => x.classList.remove("on"));
      s.classList.add("on");
      $$(".drive", w).forEach(
        (d) =>
          (d.style.display =
            s.dataset.d === "all" || d.dataset.d === s.dataset.d ? "" : "none"),
      );
    }),
  );
}
function openExplorer() {
  const w = openWin("explorer", "This PC", AI.explorer, explorerHTML(), {
    w: 760,
    h: 460,
  });
  const b = $(".winbody", w);
  if (b) b.innerHTML = explorerHTML();
  bindExplorer(w);
}
function refreshExplorerIfOpen() {
  const w = document.getElementById("win-explorer");
  if (!w) return;
  const b = $(".winbody", w);
  if (b) b.innerHTML = explorerHTML();
  bindExplorer(w);
}
function openFolder(name) {
  openWin(
    "fld-" + name,
    esc(name),
    AI.folder,
    `<div class="empty"><div class="big">${AI.folder}</div><p>This folder is empty.</p></div>`,
    { w: 600, h: 380 },
  );
}
function openNotepad(name, content) {
  const w = openWin(
    "np-" + name,
    esc(name) + " \u2014 Notepad",
    AI.notepad,
    `<div style="display:flex;flex-direction:column;height:100%"><textarea class="np" id="npbody"></textarea>
     <div class="npbar"><span id="npstat">Ln 1, Col 1</span><div class="dtool" id="npsave">Save</div></div></div>`,
    { w: 560, h: 420 },
  );
  const ta = $("#npbody", w);
  ta.value = content;
  ta.addEventListener("input", () => {
    const ls = ta.value.split("\n");
    const st = $("#npstat", w);
    if (st)
      st.textContent =
        "Ln " + ls.length + ", Col " + (ls[ls.length - 1].length + 1);
  });
  $("#npsave", w).addEventListener("click", () => {
    DF.files[name] = ta.value;
    renderIcons();
    toast("Notepad", esc(name) + " disimpan ke Desktop.");
  });
  return w;
}
function openCmd() {
  const uname = S.user.name || "User";
  const w = openWin(
    "terminal",
    "Command Prompt",
    AI.terminal,
    `<div class="cmd"><div class="out" id="cmdout">Microsoft Windows [Version 10.0.26100.2454]\n(c) Microsoft Corporation. All rights reserved.\n\n</div>
     <div class="cmdline"><span class="ps" id="cmdps">C:\\Users\\${esc(uname)}&gt;&nbsp;</span><input id="cmdin" autocomplete="off"></div></div>`,
    { w: 660, h: 420 },
  );
  const out = $("#cmdout", w),
    inp = $("#cmdin", w),
    ps = $("#cmdps", w);
  const print = (t) => {
    out.textContent += t + "\n";
    out.scrollTop = out.scrollHeight;
  };
  inp.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const c = inp.value;
    inp.value = "";
    print(ps.textContent.replace(/\u00a0/g, " ") + c);
    const parts = c.trim().split(/\s+/),
      cmd = (parts.shift() || "").toLowerCase(),
      arg = parts.join(" ");
    switch (cmd) {
      case "":
        break;
      case "ipconfig": {
        if (!S.netDriver) {
          print(
            "\nWindows IP Configuration\n\nNo operational network adapters found (driver not installed).",
          );
          break;
        }
        const info =
          LAB_WIFIS.find((x) => x.ssid === S.wifiSSID) || LAB_WIFIS[0];
        print(
          "\nWindows IP Configuration\n\nWireless LAN adapter Wi-Fi:\n" +
            (isOnline()
              ? `   Connection-specific DNS Suffix  . : lab.local\n   IPv4 Address. . . . . . . . . . . : ${info.ip}\n   Subnet Mask . . . . . . . . . . . : 255.255.255.0\n   Default Gateway . . . . . . . . . : 192.168.10.1`
              : "   Media State . . . . . . . . . . . : Media disconnected"),
        );
        break;
      }
      case "ping": {
        const host = arg || "portal.lab.local";
        if (!isOnline()) {
          print(
            `Ping request could not find host ${host}. Please check the name and try again.`,
          );
          break;
        }
        print(
          `\nPinging ${host} [192.168.10.1] with 32 bytes of data:\nReply from 192.168.10.1: bytes=32 time=3ms TTL=64\nReply from 192.168.10.1: bytes=32 time=4ms TTL=64\nReply from 192.168.10.1: bytes=32 time=3ms TTL=64\n\nPackets: Sent = 3, Received = 3, Lost = 0 (0% loss)`,
        );
        break;
      }
      case "devmgmt.msc":
        openDevMgmt();
        print("Opening Device Manager...");
        break;
      case "help":
        print(
          "Commands: HELP DIR CD CLS VER DATE TIME ECHO WHOAMI SYSTEMINFO EXIT",
        );
        break;
      case "dir": {
        print(
          " Volume in drive C is Windows\n Directory of C:\\Users\\" +
            uname +
            "\n",
        );
        print("11/21/2026  10:24 AM    <DIR>          .");
        DF.folders.forEach((f) =>
          print("11/21/2026  10:24 AM    <DIR>          " + f),
        );
        Object.keys(DF.files).forEach((f) =>
          print(
            "11/21/2026  10:24 AM        " +
              String(DF.files[f].length).padStart(8) +
              " " +
              f,
          ),
        );
        print(
          "               " +
            (DF.folders.length + Object.keys(DF.files).length) +
            " File(s)",
        );
        break;
      }
      case "cd":
        print("C:\\Users\\" + uname);
        break;
      case "cls":
        out.textContent = "";
        break;
      case "ver":
        print("\nMicrosoft Windows [Version 10.0.26100.2454]");
        break;
      case "echo":
        print(arg || "ECHO is on.");
        break;
      case "date":
        print("The current date is: " + new Date().toLocaleDateString("en-US"));
        break;
      case "time":
        print("The current time is: " + new Date().toLocaleTimeString("en-US"));
        break;
      case "whoami":
        print(S.devName.toLowerCase() + "\\" + uname.toLowerCase());
        break;
      case "systeminfo":
        print(
          [
            "Host Name:            " + S.devName,
            "OS Name:              Microsoft " + S.edition,
            "OS Version:           10.0.26100 N/A Build 26100",
            "System Manufacturer:  AXIOM Corp.",
            "System Model:         VPC-11",
            "Processor:            AXM VX-8 Eight-Core 3.60GHz",
            "Total Physical Memory: 16,384 MB",
          ].join("\n"),
        );
        break;
      case "exit":
        w.remove();
        openApps.delete("terminal");
        updTaskbarInd();
        break;
      default:
        print(
          "'" +
            cmd +
            "' is not recognized as an internal or external command,\noperable program or batch file.",
        );
    }
  });
  after(80, () => inp.focus());
  return w;
}
const SETTINGS_TABS = [
  ["system", "System"],
  ["network", "Network &amp; internet"],
  ["personalize", "Personalization"],
  ["update", "Windows Update"],
];
function settingsBody(page) {
  const side = SETTINGS_TABS.map(
    (t) =>
      `<div class="si ${t[0] === page ? "on" : ""}" data-p="${t[0]}">${t[1]}</div>`,
  ).join("");
  const wrap = (inner) =>
    `<div class="setwrap"><div class="eside">${side}</div><div class="setp">${inner}</div></div>`;
  const row = (a, b) =>
    `<div class="srow"><span>${a}</span><span>${b}</span></div>`;
  if (page === "network")
    return wrap(`<h3>Network &amp; internet</h3>
    <div class="stat"><b>Status:</b> ${isOnline() ? "Connected (" + esc(S.wifiSSID) + " &mdash; AXM Wi-Fi 6 AX200)" : S.netDriver ? "Disconnected (Wi-Fi Off)" : "Not connected (No driver)"}</div>
    ${
      isOnline()
        ? `<p class="mut">IPv4 Address: <b>${(LAB_WIFIS.find((x) => x.ssid === S.wifiSSID) || LAB_WIFIS[0]).ip}</b> &middot; DNS: 192.168.10.1 (Local Lab Intranet). Microsoft Edge siap membuka halaman lokal.</p>`
        : `<p class="mut">${
            S.netDriver
              ? "Driver aktif, tetapi Wi-Fi sedang dimatikan. Nyalakan melalui Quick Settings di kanan bawah taskbar."
              : "Driver Wi-Fi belum terinstal. Buka <b>Device Manager</b> &rarr; <b>Other devices</b> &rarr; <b>Network Controller</b> &rarr; <b>Update driver</b>."
          }</p>`
    }`);
  if (page === "personalize")
    return wrap(`<h3>Personalization &mdash; Background</h3>
    <div class="wpick ${S.wall === "bloom" ? "cur" : ""}" data-w="bloom"><div class="wprev">${WALL}</div><span>Windows Bloom${S.wall === "bloom" ? " (current)" : ""}</span></div>
    <div class="wpick ${S.wall === "solid" ? "cur" : ""}" data-w="solid"><div class="wprev solid"></div><span>Solid color${S.wall === "solid" ? " (current)" : ""}</span></div>
    <p class="mut">Klik untuk mengganti wallpaper desktop.</p>`);
  if (page === "update")
    return wrap(`<h3>Windows Update</h3>
    <div class="stat"><b>You're up to date.</b> Last checked: today.</div>
    <p class="mut">Updates are unavailable while the device is offline.</p>`);
  return wrap(`<h3>System &mdash; About</h3>
    ${row("Device name", esc(S.devName))}
    ${row("Processor", "AXM VX-8 Eight-Core 3.60 GHz")}
    ${row("Installed RAM", "16.0 GB")}
    ${row("System type", "64-bit operating system, x64-based processor")}
    <h3 style="margin-top:18px">Windows specifications</h3>
    ${row("Edition", esc(S.edition))}
    ${row("Version", "24H2")}
    ${row("Installed on", S.instDate ? S.instDate.toLocaleDateString("en-US") : "-")}
    ${row("OS build", "26100.2454")}`);
}
function openSettings(initialPage) {
  const startPage = initialPage || "system";
  const w = openWin(
    "settings",
    "Settings",
    AI.settings,
    settingsBody(startPage),
    { w: 780, h: 520 },
  );
  const renderTab = (page) => {
    w.dataset.tab = page;
    const b = $(".winbody", w);
    if (b) b.innerHTML = settingsBody(page);
    $$(".si", w).forEach((s) =>
      s.addEventListener("click", () => renderTab(s.dataset.p)),
    );
    $$(".wpick", w).forEach((p) =>
      p.addEventListener("click", () => {
        const wall = $("#wall");
        if (!wall) return;
        S.wall = p.dataset.w;
        if (S.wall === "solid") {
          wall.innerHTML = "";
          wall.classList.add("solidbg");
        } else {
          wall.innerHTML = WALL;
          wall.classList.remove("solidbg");
        }
        renderTab("personalize");
      }),
    );
  };
  w._renderTab = renderTab;
  renderTab(startPage);
}
function refreshSettingsIfOpen() {
  const w = document.getElementById("win-settings");
  if (w && w._renderTab) w._renderTab(w.dataset.tab || "system");
}
function refreshEdgeBadge() {
  const w = document.getElementById("win-edge");
  if (!w) return;
  const b = $("#ebadge", w);
  if (b) {
    b.className = "ebadge" + (isOnline() ? " on" : "");
    b.innerHTML = `<i></i>${isOnline() ? esc(S.wifiSSID) : "Offline"}`;
  }
  const sub = $("#enewsub", w);
  if (sub) {
    sub.textContent = isOnline()
      ? "Terhubung ke " +
        S.wifiSSID +
        " \u2014 pilih halaman lokal atau masukkan alamat"
      : "Tidak ada koneksi jaringan \u2014 instal driver Wi-Fi atau aktifkan Wi-Fi di Quick Settings";
  }
}

function openEdge() {
  const w = openWin(
    "edge",
    "Microsoft Edge",
    AI.edge,
    `
    <div class="edge">
      <div class="edgetop">
        <div class="ehome" id="ehome" title="New Tab">&#8962;</div>
        <input id="eurl" placeholder="Cari atau ketik alamat lokal (mis. portal.lab.local)" autocomplete="off">
        <div class="ego" id="ego" title="Go">${ICON.magnify}</div>
        <div class="ebadge ${isOnline() ? "on" : ""}" id="ebadge"><i></i>${isOnline() ? esc(S.wifiSSID) : "Offline"}</div>
      </div>
      <div class="edgepage" id="epage"></div>
    </div>`,
    { w: 820, h: 520 },
  );

  const pg = $("#epage", w),
    urlInp = $("#eurl", w);

  const showHome = () => {
    urlInp.value = "";
    pg.innerHTML = `
      <div class="enewt">${wlogo(58, "#0078D4", true)}</div>
      <div class="esub" id="enewsub">${
        isOnline()
          ? "Terhubung ke " +
            esc(S.wifiSSID) +
            " \u2014 pilih halaman lokal atau masukkan alamat"
          : "Tidak ada koneksi jaringan \u2014 instal driver Wi-Fi atau aktifkan Wi-Fi di Quick Settings"
      }</div>
      <div class="etiles">
        <div class="et" data-u="http://portal.lab.local"><span>Portal Lab</span><small>portal.lab.local</small></div>
        <div class="et" data-u="http://docs.lab.local"><span>Docs Win11</span><small>docs.lab.local</small></div>
        <div class="et" data-u="http://weather.lab.local"><span>Cuaca</span><small>weather.lab.local</small></div>
        <div class="et" data-u="http://speedtest.lab.local"><span>Speedtest</span><small>speedtest.lab.local</small></div>
      </div>`;
    $$(".et", pg).forEach((t) =>
      t.addEventListener("click", () => navigate(t.dataset.u)),
    );
  };

  const showOffline = (u) => {
    const msg = !S.netDriver
      ? "Adapter Wi-Fi belum memiliki driver. Buka Device Manager lalu lakukan Update Driver pada Network Controller."
      : "Wi-Fi sedang dimatikan atau belum terhubung ke SSID. Aktifkan lewat ikon jaringan di kanan bawah taskbar.";
    pg.innerHTML = `<div class="eoffline">
      <div class="eox"></div>
      <h3>Hmmm&hellip; can't reach this page</h3>
      <p>${esc(u || "portal.lab.local")}</p>
      <div>${msg}</div>
      <div style="margin-top:16px;display:flex;gap:8px;justify-content:center">
        <button class="wbtn" id="eRetry">Try again</button>
        ${!S.netDriver ? '<button class="wbtn sec" id="eOpenDM">Buka Device Manager</button>' : ""}
      </div>
    </div>`;
    $("#eRetry", pg).addEventListener("click", () => navigate(u));
    const dmBtn = $("#eOpenDM", pg);
    if (dmBtn) dmBtn.addEventListener("click", () => openApp("devmgmt"));
  };

  const navigate = (raw) => {
    const u = (raw || "").trim();
    if (!u) {
      showHome();
      return;
    }
    urlInp.value = u;
    if (!isOnline()) {
      showOffline(u);
      return;
    }

    const q = u.toLowerCase();
    const netInfo =
      LAB_WIFIS.find((x) => x.ssid === S.wifiSSID) || LAB_WIFIS[0];

    if (q.includes("portal")) {
      pg.innerHTML = `<div class="epage-wrap">
        <div class="epage-hero">
          <h3>Portal Intranet Lab Komputer</h3>
          <p>Selamat datang, <b>${esc(S.user.name || "User")}</b>! Perangkat Anda berhasil terhubung ke jaringan lokal <b>${esc(S.wifiSSID)}</b>.</p>
        </div>
        <div class="epage-grid">
          <div class="epage-box"><b>Identitas Perangkat</b>Host: ${esc(S.devName)}<br>OS: ${esc(S.edition)} 24H2</div>
          <div class="epage-box"><b>Konfigurasi Jaringan</b>IPv4: ${netInfo.ip}<br>Adapter: AXM Wi-Fi 6 AX200</div>
          <div class="epage-box"><b>Status Penyimpanan</b>Drive aktif: ${S.drives.map((d) => d.letter + ": (" + fmtSize(d.totalMB) + ")").join(", ")}</div>
        </div>
        <div class="epage-box"><b>Checklist Praktik Instalasi Windows 11</b>
          1. Boot via UEFI USB &amp; atur urutan BIOS &#10003;<br>
          2. Partisi disk GPT &amp; instalasi Windows 11 &#10003;<br>
          3. Konfigurasi akun lokal OOBE &#10003;<br>
          4. Instalasi driver jaringan di Device Manager &#10003;
        </div>
      </div>`;
    } else if (q.includes("docs")) {
      pg.innerHTML = `<div class="epage-wrap">
        <div class="epage-hero">
          <h3>Dokumentasi Singkat Windows 11 &amp; UEFI</h3>
          <p>Referensi cepat pasca-instalasi untuk siswa di jaringan lokal.</p>
        </div>
        <div class="epage-box" style="margin-bottom:10px"><b>Struktur Partisi GPT/UEFI</b>
          &bull; <b>System Reserved (EFI — 260 MB):</b> Menyimpan bootloader UEFI.<br>
          &bull; <b>MSR (16 MB):</b> Partisi cadangan manajemen partisi Microsoft.<br>
          &bull; <b>Primary (C:):</b> Lokasi utama sistem operasi Windows dan aplikasi.<br>
          &bull; <b>Recovery (620 MB):</b> Menyimpan Windows Recovery Environment (WinRE).
        </div>
        <div class="epage-box"><b>Perintah Terminal Berguna</b>
          Ketik <code>devmgmt.msc</code> untuk membuka Device Manager, <code>ipconfig</code> untuk cek IP, <code>ping portal.lab.local</code> untuk uji koneksi, dan <code>systeminfo</code> untuk spesifikasi perangkat.
        </div>
      </div>`;
    } else if (q.includes("weather")) {
      pg.innerHTML = `<div class="epage-wrap">
        <div class="epage-hero">
          <h3>Prakiraan Cuaca Lokal — Jawa Barat</h3>
          <p>Diperbarui secara lokal melalui jaringan ${esc(S.wifiSSID)}.</p>
        </div>
        <div class="epage-grid">
          <div class="epage-box"><b>Hari Ini</b><span style="font-size:24px;font-weight:600;color:#0067C0">26&deg;C</span><br>Cerah berawan &middot; Angin 9 km/j</div>
          <div class="epage-box"><b>Besok</b><span style="font-size:24px;font-weight:600;color:#0067C0">25&deg;C</span><br>Berawan &middot; Peluang hujan 30%</div>
          <div class="epage-box"><b>Kelembapan</b><span style="font-size:24px;font-weight:600;color:#0067C0">74%</span><br>Indeks UV: Sedang</div>
        </div>
      </div>`;
    } else if (q.includes("speed")) {
      pg.innerHTML = `<div class="epage-wrap">
        <div class="epage-hero">
          <h3>Local Network Speedtest</h3>
          <p>Uji koneksi ke server lokal melalui <b>${esc(S.wifiSSID)}</b> (${netInfo.ip}).</p>
        </div>
        <div class="espd-grid">
          <div class="espd-card"><span>PING</span><div class="espd-val" id="spPing">-- ms</div></div>
          <div class="espd-card"><span>DOWNLOAD</span><div class="espd-val" id="spDown">-- Mbps</div></div>
          <div class="espd-card"><span>UPLOAD</span><div class="espd-val" id="spUp">-- Mbps</div></div>
        </div>
        <button class="wbtn" id="spRun">Mulai Uji Kecepatan</button>
      </div>`;
      const runTest = () => {
        const btn = $("#spRun", pg);
        if (!btn) return;
        btn.disabled = true;
        btn.textContent = "Mengukur\u2026";
        $("#spPing", pg).textContent = "...";
        $("#spDown", pg).textContent = "...";
        $("#spUp", pg).textContent = "...";
        after(500, () => {
          if ($("#spPing", pg)) $("#spPing", pg).textContent = "4 ms";
        });
        after(1200, () => {
          if ($("#spDown", pg))
            $("#spDown", pg).textContent =
              (netInfo.sig === 3 ? "148.6" : "72.4") + " Mbps";
        });
        after(1900, () => {
          if ($("#spUp", pg))
            $("#spUp", pg).textContent =
              (netInfo.sig === 3 ? "94.2" : "41.8") + " Mbps";
          if (btn) {
            btn.disabled = false;
            btn.textContent = "Uji Ulang";
          }
        });
      };
      $("#spRun", pg).addEventListener("click", runTest);
      runTest();
    } else {
      pg.innerHTML = `<div class="epage-wrap">
        <div class="epage-hero">
          <h3>Pencarian Intranet Lab</h3>
          <p>Hasil untuk: <b>${esc(u)}</b> (Jaringan lokal ${esc(S.wifiSSID)})</p>
        </div>
        <div class="epage-box" style="margin-bottom:10px;cursor:pointer" data-go="http://portal.lab.local">
          <b>Portal Intranet Lab Komputer &mdash; portal.lab.local</b>
          Lihat status perangkat ${esc(S.devName)}, IPv4 lokal, dan ringkasan praktik instalasi Windows 11.
        </div>
        <div class="epage-box" style="margin-bottom:10px;cursor:pointer" data-go="http://docs.lab.local">
          <b>Dokumentasi Windows 11 &amp; Partisi GPT &mdash; docs.lab.local</b>
          Penjelasan partisi EFI, MSR, Primary, Recovery, serta perintah Command Prompt.
        </div>
        <div class="epage-box" style="cursor:pointer" data-go="http://speedtest.lab.local">
          <b>Local Network Speedtest &mdash; speedtest.lab.local</b>
          Uji latensi dan kecepatan transfer pada adapter AXM Wi-Fi 6 AX200.
        </div>
      </div>`;
      $$("[data-go]", pg).forEach((el) =>
        el.addEventListener("click", () => navigate(el.dataset.go)),
      );
    }
  };

  urlInp.addEventListener("keydown", (e) => {
    if (e.key === "Enter") navigate(urlInp.value);
  });
  $("#ego", w).addEventListener("click", () => navigate(urlInp.value));
  $("#ehome", w).addEventListener("click", showHome);
  showHome();
  return w;
}
function openMail() {
  const M = [
    [
      "Microsoft Rewards",
      "Earn points just by searching the web\u2026 (but you\u2019re offline)",
    ],
    [
      "Windows Tips",
      "5 keyboard shortcuts you should know \u2014 Win+E opens File Explorer, Win+D shows the desktop.",
    ],
    [
      "Security",
      "Local account setup completed successfully on " + S.devName + ".",
    ],
  ];
  const w = openWin(
    "mail",
    "Mail",
    AI.mail,
    `
    <div class="mailw"><div class="mailL">${M.map((m, i) => `<div class="mrow ${i === 0 ? "on" : ""}" data-i="${i}"><b>${m[0]}</b><span>${m[1].slice(0, 38)}\u2026</span></div>`).join("")}</div>
    <div class="mailR"><h5>${M[0][0]}</h5><p>${M[0][1]}</p></div></div>`,
    { w: 720, h: 440 },
  );
  $$(".mrow", w).forEach((r) =>
    r.addEventListener("click", () => {
      $$(".mrow", w).forEach((x) => x.classList.remove("on"));
      r.classList.add("on");
      const mr = $(".mailR", w);
      if (mr)
        mr.innerHTML = `<h5>${M[+r.dataset.i][0]}</h5><p>${M[+r.dataset.i][1]}</p>`;
    }),
  );
}
/* --- CALENDAR (RAPI & INTERAKTIF) --- */
let calState = { off: 0, selKey: "" };

function fmtDateKey(y, m, d) {
  return `${y}-${pad2(m + 1)}-${pad2(d)}`;
}
function calendarBody() {
  const now = new Date();
  const todayKey = fmtDateKey(now.getFullYear(), now.getMonth(), now.getDate());
  if (!calState.selKey) calState.selKey = todayKey;

  const base = new Date(now.getFullYear(), now.getMonth() + calState.off, 1);
  const y = base.getFullYear(),
    m = base.getMonth();
  const firstDow = base.getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const prevDays = new Date(y, m, 0).getDate();
  const monthTitle = base.toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });
  const todayText = now.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const timeText = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(now);

  const cells = [];
  for (let i = firstDow - 1; i >= 0; i--) {
    const d = prevDays - i,
      dt = new Date(y, m - 1, d);
    cells.push({
      d,
      key: fmtDateKey(dt.getFullYear(), dt.getMonth(), d),
      other: true,
      sun: dt.getDay() === 0,
    });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(y, m, d);
    cells.push({
      d,
      key: fmtDateKey(y, m, d),
      other: false,
      sun: dt.getDay() === 0,
    });
  }
  const rem = (7 - (cells.length % 7)) % 7;
  for (let d = 1; d <= rem; d++) {
    const dt = new Date(y, m + 1, d);
    cells.push({
      d,
      key: fmtDateKey(dt.getFullYear(), dt.getMonth(), d),
      other: true,
      sun: dt.getDay() === 0,
    });
  }

  const [sy, sm, sd] = calState.selKey.split("-").map(Number);
  const selObj = new Date(sy, sm - 1, sd);
  const selText = selObj.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return `<div class="cal">
    <div class="cal-banner">
      <div>
        <div class="cal-bigtime" id="calLiveTime">${timeText}</div>
        <div class="cal-todaylink" id="calGoToday">${todayText}</div>
      </div>
      <button class="cal-btn-today" id="calBtnToday">Today</button>
    </div>
    <div class="calh">
      <div class="cm">${monthTitle}</div>
      <div class="cal-navs">
        <div class="cnav" id="calPrev" title="Previous month">&lsaquo;</div>
        <div class="cnav" id="calNext" title="Next month">&rsaquo;</div>
      </div>
    </div>
    <div class="cal-dow"><div>Su</div><div>Mo</div><div>Tu</div><div>We</div><div>Th</div><div>Fr</div><div>Sa</div></div>
    <div class="calgrid">
      ${cells
        .map((c) => {
          const cls = [
            "cd",
            c.other ? "other" : "",
            c.sun ? "sun" : "",
            c.key === calState.selKey ? "sel" : "",
            c.key === todayKey ? "today" : "",
          ]
            .filter(Boolean)
            .join(" ");
          return `<div class="${cls}" data-k="${c.key}">${c.d}</div>`;
        })
        .join("")}
    </div>
    <div class="cal-foot"><span>Dipilih: <b>${selText}</b></span><span>WIB (UTC+7)</span></div>
  </div>`;
}

function openCalendar(off) {
  calState.off = off || 0;
  const now = new Date();
  calState.selKey = fmtDateKey(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const w = openWin(
    "calendar",
    "Calendar",
    AI.calendar(now.getDate()),
    `<div id="calbody" style="height:100%"></div>`,
    { w: 440, h: 480 },
  );
  const render = () => {
    const nb = $("#calbody", w);
    if (!nb) return;
    nb.innerHTML = calendarBody();
    $("#calPrev", w).addEventListener("click", () => {
      calState.off--;
      render();
    });
    $("#calNext", w).addEventListener("click", () => {
      calState.off++;
      render();
    });
    const jumpToday = () => {
      const t = new Date();
      calState.off = 0;
      calState.selKey = fmtDateKey(t.getFullYear(), t.getMonth(), t.getDate());
      render();
    };
    $("#calBtnToday", w).addEventListener("click", jumpToday);
    $("#calGoToday", w).addEventListener("click", jumpToday);
    $$(".cd", w).forEach((el) =>
      el.addEventListener("click", () => {
        calState.selKey = el.dataset.k;
        const [sy, sm] = el.dataset.k.split("-").map(Number);
        const t = new Date();
        calState.off = (sy - t.getFullYear()) * 12 + (sm - 1 - t.getMonth());
        render();
      }),
    );
  };
  render();
  every(1000, () => {
    const el = $("#calLiveTime", w);
    if (el && document.body.contains(w))
      el.textContent = new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }).format(new Date());
  });
}

/* --- TASKBAR CALENDAR FLYOUT (TEPAT DI ATAS TANGGAL) --- */
let flyCal = { off: 0, selKey: "" };

function closeCalFlyout() {
  const p = $("#calFlyout");
  if (p) p.classList.remove("open");
  const b = $("#trClock");
  if (b) b.classList.remove("active");
}

function toggleCalFlyout() {
  const p = $("#calFlyout");
  if (!p) return;
  const willOpen = !p.classList.contains("open");
  closeStart();
  const q = $("#qs");
  if (q) q.classList.remove("open");
  const w = $("#wg");
  if (w) w.classList.remove("open");
  if (willOpen) {
    const now = new Date();
    flyCal.off = 0;
    flyCal.selKey = fmtDateKey(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    renderCalFlyout();
    p.classList.add("open");
    const b = $("#trClock");
    if (b) b.classList.add("active");
  } else {
    closeCalFlyout();
  }
}

function renderCalFlyout() {
  const p = $("#calFlyout");
  if (!p) return;
  const now = new Date();
  const todayKey = fmtDateKey(now.getFullYear(), now.getMonth(), now.getDate());
  if (!flyCal.selKey) flyCal.selKey = todayKey;

  const base = new Date(now.getFullYear(), now.getMonth() + flyCal.off, 1);
  const y = base.getFullYear(),
    m = base.getMonth();
  const firstDow = base.getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const prevDays = new Date(y, m, 0).getDate();
  const monthTitle = base.toLocaleString("id-ID", {
    month: "long",
    year: "numeric",
  });
  const topDate = now.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const liveTime = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(now);

  const cells = [];
  for (let i = firstDow - 1; i >= 0; i--) {
    const d = prevDays - i,
      dt = new Date(y, m - 1, d);
    cells.push({
      d,
      key: fmtDateKey(dt.getFullYear(), dt.getMonth(), d),
      other: true,
      sun: dt.getDay() === 0,
    });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(y, m, d);
    cells.push({
      d,
      key: fmtDateKey(y, m, d),
      other: false,
      sun: dt.getDay() === 0,
    });
  }
  while (cells.length < 42) {
    const d = cells.length - (firstDow + daysInMonth) + 1;
    const dt = new Date(y, m + 1, d);
    cells.push({
      d,
      key: fmtDateKey(dt.getFullYear(), dt.getMonth(), d),
      other: true,
      sun: dt.getDay() === 0,
    });
  }

  const [sy, sm, sd] = flyCal.selKey.split("-").map(Number);
  const selLabel = new Date(sy, sm - 1, sd).toLocaleDateString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  p.innerHTML = `
    <div class="cp-top">
      <div>
        <div class="cp-date" id="cpTopDate" title="Kembali ke hari ini">${topDate}</div>
        <div class="cp-time" id="cpLiveTime">${liveTime} WIB</div>
      </div>
      <button class="cp-today" id="cpToday">Hari ini</button>
    </div>
    <div class="cp-body" id="cpBody">
      <div class="cp-head">
        <div class="cp-month">${monthTitle}</div>
        <div class="cp-navs">
          <button class="cp-nav" id="cpPrev" title="Bulan sebelumnya">&#9652;</button>
          <button class="cp-nav" id="cpNext" title="Bulan berikutnya">&#9662;</button>
        </div>
      </div>
      <div class="cp-dow"><div>Mg</div><div>Sn</div><div>Sl</div><div>Rb</div><div>Km</div><div>Jm</div><div>Sb</div></div>
      <div class="cp-grid">
        ${cells
          .map((c) => {
            const cls = [
              "cp-day",
              c.other ? "other" : "",
              c.sun ? "sun" : "",
              c.key === flyCal.selKey ? "sel" : "",
              c.key === todayKey ? "today" : "",
            ]
              .filter(Boolean)
              .join(" ");
            return `<div class="${cls}" data-k="${c.key}">${c.d}</div>`;
          })
          .join("")}
      </div>
    </div>
    <div class="cp-foot">
      <span>Dipilih: <b>${selLabel}</b></span>
      <span class="cp-openapp" id="cpOpenApp">Buka Kalender</span>
    </div>`;

  const goToday = () => {
    const t = new Date();
    flyCal.off = 0;
    flyCal.selKey = fmtDateKey(t.getFullYear(), t.getMonth(), t.getDate());
    renderCalFlyout();
  };
  $("#cpTopDate", p).addEventListener("click", goToday);
  $("#cpToday", p).addEventListener("click", goToday);
  $("#cpPrev", p).addEventListener("click", () => {
    flyCal.off--;
    renderCalFlyout();
  });
  $("#cpNext", p).addEventListener("click", () => {
    flyCal.off++;
    renderCalFlyout();
  });
  $("#cpOpenApp", p).addEventListener("click", () => {
    closeCalFlyout();
    openCalendar(flyCal.off);
  });

  $$(".cp-day", p).forEach((el) =>
    el.addEventListener("click", () => {
      flyCal.selKey = el.dataset.k;
      const [ny, nm] = el.dataset.k.split("-").map(Number);
      const t = new Date();
      flyCal.off = (ny - t.getFullYear()) * 12 + (nm - 1 - t.getMonth());
      renderCalFlyout();
    }),
  );

  // Ganti bulan dengan scroll roda mouse seperti Windows 11 asli
  $("#cpBody", p).addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      flyCal.off += e.deltaY > 0 ? 1 : -1;
      renderCalFlyout();
    },
    { passive: false },
  );
}

/* --- DEVICE MANAGER --- */
let dmState = {
  openCats: new Set(["other", "disk", "net", "disp"]),
  selId: null,
};

function dmModel() {
  const cats = [
    {
      id: "comp",
      name: "Computer",
      items: [
        {
          id: "acpi",
          name: "ACPI x64-based PC",
          provider: "Microsoft",
          ver: "10.0.26100.2454",
          date: "06/21/2025",
          status: "This device is working properly.",
        },
      ],
    },
    {
      id: "disk",
      name: "Disk drives",
      items: [
        {
          id: "ssd0",
          name: "VM-SSD-512GB",
          provider: "AXIOM Storage",
          ver: "10.0.26100.1",
          date: "08/14/2025",
          status: "This device is working properly.",
        },
        ...(S.plugged
          ? [
              {
                id: "usb0",
                name: "Voyager USB 3.0 64GB USB Device",
                provider: "Voyager Flash",
                ver: "3.0.14.0",
                date: "03/11/2025",
                status: "This device is working properly.",
              },
            ]
          : []),
      ],
    },
    {
      id: "disp",
      name: "Display adapters",
      items: [
        {
          id: "gpu0",
          name: "AXIOM Virtual Graphics Adapter",
          provider: "AXIOM Corp.",
          ver: "31.0.15.4620",
          date: "10/02/2025",
          status: "This device is working properly.",
        },
      ],
    },
    {
      id: "fw",
      name: "Firmware",
      items: [
        {
          id: "uefi",
          name: "AXIOM VPC-11 UEFI Firmware (R3.02.AXM)",
          provider: "AXIOM Corp.",
          ver: "3.02.0.0",
          date: "11/07/2025",
          status: "This device is working properly.",
        },
      ],
    },
    {
      id: "kbd",
      name: "Keyboards",
      items: [
        {
          id: "kbd0",
          name: "Standard PS/2 Keyboard",
          provider: "Microsoft",
          ver: "10.0.26100.1",
          date: "06/21/2025",
          status: "This device is working properly.",
        },
      ],
    },
    {
      id: "mouse",
      name: "Mice and other pointing devices",
      items: [
        {
          id: "mou0",
          name: "HID-compliant mouse",
          provider: "Microsoft",
          ver: "10.0.26100.1",
          date: "06/21/2025",
          status: "This device is working properly.",
        },
      ],
    },
    {
      id: "net",
      name: "Network adapters",
      items: [
        ...(S.netDriver
          ? [
              {
                id: "wifi0",
                name: "AXM Wi-Fi 6 AX200 160MHz",
                provider: "AXIOM Wireless",
                ver: "23.40.1.2",
                date: "10/18/2025",
                status: "This device is working properly.",
              },
            ]
          : []),
        {
          id: "wan0",
          name: "WAN Miniport (IP)",
          provider: "Microsoft",
          ver: "10.0.26100.1",
          date: "06/21/2025",
          status: "This device is working properly.",
        },
      ],
    },
    ...(!S.netDriver
      ? [
          {
            id: "other",
            name: "Other devices",
            items: [
              {
                id: "neterr",
                name: "Network Controller",
                warn: true,
                provider: "Unknown",
                ver: "Not installed",
                date: "-",
                status:
                  "The drivers for this device are not installed. (Code 28)",
              },
            ],
          },
        ]
      : []),
    {
      id: "cpu",
      name: "Processors",
      items: Array.from({ length: 8 }, (_, i) => ({
        id: "cpu" + i,
        name: "AXM VX-8 Eight-Core 3.60 GHz",
        provider: "AXIOM Semiconductor",
        ver: "10.0.26100.1",
        date: "06/21/2025",
        status: "This device is working properly.",
      })),
    },
    {
      id: "stor",
      name: "Storage controllers",
      items: [
        {
          id: "ahci",
          name: "Standard SATA AHCI Controller",
          provider: "Microsoft",
          ver: "10.0.26100.1",
          date: "06/21/2025",
          status: "This device is working properly.",
        },
      ],
    },
    {
      id: "usb",
      name: "Universal Serial Bus controllers",
      items: [
        {
          id: "xhci",
          name: "USB xHCI Compliant Host Controller",
          provider: "Microsoft",
          ver: "10.0.26100.1",
          date: "06/21/2025",
          status: "This device is working properly.",
        },
        ...(S.plugged
          ? [
              {
                id: "usbmass",
                name: "USB Mass Storage Device",
                provider: "Microsoft",
                ver: "10.0.26100.1",
                date: "06/21/2025",
                status: "This device is working properly.",
              },
            ]
          : []),
      ],
    },
  ];
  return cats;
}

function findDmItem(cats, id) {
  for (const c of cats) {
    for (const it of c.items) {
      if (it.id === id) return { cat: c, item: it };
    }
  }
  return null;
}

function renderDevMgmt(w) {
  const cats = dmModel();
  const found = dmState.selId ? findDmItem(cats, dmState.selId) : null;
  if (!found) dmState.selId = null;
  const selItem = found ? found.item : null;
  const warnCount = S.netDriver ? 0 : 1;

  const treeHTML = cats
    .map((c) => {
      const open = dmState.openCats.has(c.id);
      return `<div class="dm-cat">
      <div class="dm-crow" data-cat="${c.id}">
        <span class="dm-caret">${open ? "&#9662;" : "&#9656;"}</span>
        <span>${esc(c.name)}</span>
      </div>
      ${
        open
          ? `<div class="dm-items">${c.items
              .map(
                (it) => `
        <div class="dm-item ${dmState.selId === it.id ? "sel" : ""}" data-id="${it.id}">
          <span class="dm-badge ${it.warn ? "" : "ok"}">${it.warn ? "!" : "&#10003;"}</span>
          <span>${esc(it.name)}</span>
        </div>`,
              )
              .join("")}</div>`
          : ""
      }
    </div>`;
    })
    .join("");

  const body = $(".winbody", w);
  if (!body) return;
  body.innerHTML = `<div class="dm">
    <div class="dm-menu"><span>File</span><span>Action</span><span>View</span><span>Help</span></div>
    <div class="dm-bar">
      <button class="dm-btn ${selItem ? "" : "dis"}" id="dmUpdate">Update driver</button>
      <button class="dm-btn ${selItem ? "" : "dis"}" id="dmProps">Properties</button>
      <button class="dm-btn" id="dmScan">Scan for hardware changes</button>
    </div>
    <div class="dm-tree">
      <div class="dm-root">${AI.pc.replace("<svg", '<svg width="16" height="16"')}<span>${esc(S.devName)}</span></div>
      ${treeHTML}
    </div>
    <div class="dm-stat">
      <span>${selItem ? esc(selItem.name) + " &mdash; " + esc(selItem.status) : "Pilih perangkat untuk melihat properti atau memperbarui driver."}</span>
      <span>${warnCount ? "1 driver bermasalah" : "Semua perangkat normal"}</span>
    </div>
  </div>`;

  $$(".dm-crow", w).forEach((r) =>
    r.addEventListener("click", () => {
      const id = r.dataset.cat;
      if (dmState.openCats.has(id)) dmState.openCats.delete(id);
      else dmState.openCats.add(id);
      renderDevMgmt(w);
    }),
  );
  $$(".dm-item", w).forEach((r) => {
    r.addEventListener("click", () => {
      dmState.selId = r.dataset.id;
      renderDevMgmt(w);
    });
    r.addEventListener("dblclick", () => {
      dmState.selId = r.dataset.id;
      showDmProps(w, findDmItem(cats, r.dataset.id).item);
    });
  });
  $("#dmScan", w).addEventListener("click", () => {
    $("#ledDisk").classList.add("busy");
    const st = $(".dm-stat span", w);
    if (st) st.textContent = "Scanning Plug and Play compliant hardware\u2026";
    after(750, () => {
      $("#ledDisk").classList.remove("busy");
      tone(1300, 0.04, "square", 0.05);
      renderDevMgmt(w);
    });
  });
  $("#dmProps", w).addEventListener("click", () => {
    if (selItem) showDmProps(w, selItem);
  });
  $("#dmUpdate", w).addEventListener("click", () => {
    if (selItem) showDmUpdate(w, selItem);
  });
}

function showDmModal(w, title, bodyHTML, footHTML, bind) {
  const dm = $(".dm", w);
  if (!dm) return;
  const old = $(".dm-modal", dm);
  if (old) old.remove();
  dm.insertAdjacentHTML(
    "beforeend",
    `<div class="dm-modal"><div class="dm-box">
    <div class="dm-box-h"><span>${title}</span></div>
    <div class="dm-box-b">${bodyHTML}</div>
    <div class="dm-box-f">${footHTML}</div>
  </div></div>`,
  );
  if (bind) bind($(".dm-modal", dm));
}

function showDmProps(w, item) {
  showDmModal(
    w,
    esc(item.name) + " Properties",
    `
    <div class="dm-kv"><span>Device status</span><span style="color:${item.warn ? "#C42B1C" : "#15803D"}">${esc(item.status)}</span></div>
    <div class="dm-kv"><span>Driver provider</span><span>${esc(item.provider)}</span></div>
    <div class="dm-kv"><span>Driver version</span><span>${esc(item.ver)}</span></div>
    <div class="dm-kv"><span>Driver date</span><span>${esc(item.date)}</span></div>
    <div class="dm-kv"><span>Location</span><span>PCI bus 0, device 20, function 0</span></div>`,
    `${item.warn ? '<button class="wbtn" id="dmPropUpd">Update Driver</button>' : ""}<button class="wbtn sec" id="dmClose">Close</button>`,
    (m) => {
      $("#dmClose", m).addEventListener("click", () => m.remove());
      const u = $("#dmPropUpd", m);
      if (u)
        u.addEventListener("click", () => {
          m.remove();
          showDmUpdate(w, item);
        });
    },
  );
}

function showDmUpdate(w, item) {
  if (!item.warn) {
    showDmModal(
      w,
      "Update Drivers — " + esc(item.name),
      `<p><b>The best drivers for your device are already installed.</b></p><p class="mut" style="margin-top:6px">Windows has determined that the best driver for this device (${esc(item.ver)}) is already installed.</p>`,
      `<button class="wbtn" id="dmClose">Close</button>`,
      (m) => $("#dmClose", m).addEventListener("click", () => m.remove()),
    );
    return;
  }
  const runInstall = (sourceLabel) => {
    showDmModal(
      w,
      "Installing driver…",
      `<p>Installing driver software from <b>${sourceLabel}</b>&hellip;</p><div class="dm-pbar"><i id="dmFill"></i></div><div class="mut" id="dmProgTxt">Extracting AXM_WiFi6_x64.inf&hellip;</div>`,
      `<button class="wbtn sec" disabled>Cancel</button>`,
      (m) => {
        $("#ledDisk").classList.add("busy");
        const fill = $("#dmFill", m),
          txt = $("#dmProgTxt", m);
        after(350, () => {
          if (fill) fill.style.width = "38%";
          if (txt)
            txt.textContent = "Copying axmwifi6.sys to System32\\drivers\u2026";
        });
        after(950, () => {
          if (fill) fill.style.width = "78%";
          if (txt) txt.textContent = "Registering network interface\u2026";
        });
        after(1550, () => {
          $("#ledDisk").classList.remove("busy");
          S.netDriver = true;
          S.wifiOn = true;
          S.wifiSSID = LAB_WIFIS[0].ssid;
          dmState.openCats.add("net");
          dmState.selId = "wifi0";
          saveBeep();
          m.remove();
          renderDevMgmt(w);
          syncNetworkUI();
          toast(
            "Device Manager",
            "Driver AXM Wi-Fi 6 AX200 terinstal dan otomatis terhubung ke " +
              S.wifiSSID +
              "!",
          );
        });
      },
    );
  };
  showDmModal(
    w,
    "Update Drivers — " + esc(item.name),
    `<p>How do you want to search for drivers?</p>
     <div class="dm-opt" id="optAuto"><b>Search automatically for drivers</b><span>Windows will search local driver store on this computer.</span></div>
     <div class="dm-opt" id="optBrowse"><b>Browse my computer for drivers</b><span>Locate driver package in C:\\Drivers\\AXIOM_Net.</span></div>`,
    `<button class="wbtn sec" id="dmClose">Cancel</button>`,
    (m) => {
      $("#dmClose", m).addEventListener("click", () => m.remove());
      $("#optAuto", m).addEventListener("click", () =>
        runInstall("Windows Driver Store"),
      );
      $("#optBrowse", m).addEventListener("click", () =>
        runInstall("C:\\Drivers\\AXIOM_Net"),
      );
    },
  );
}

function openDevMgmt() {
  const w = openWin("devmgmt", "Device Manager", AI.devmgmt, "", {
    w: 680,
    h: 470,
  });
  renderDevMgmt(w);
}
function refreshDevMgmtIfOpen() {
  const w = document.getElementById("win-devmgmt");
  if (w) renderDevMgmt(w);
}
function openStore() {
  const cols = ["#0F92E8", "#12A5B0", "#E8A33D", "#8C77D6"];
  const A = ["Calculator", "Paint", "Solitaire Collection", "Media Player"];
  const w = openWin(
    "store",
    "Microsoft Store",
    AI.store,
    `
    <h4 style="margin-bottom:12px">Apps &mdash; for you</h4>
    ${A.map((a, i) => `<div class="scard"><div class="sic" style="background:${cols[i]}">${a[0]}</div><div class="sn">${a}</div><span class="mut">Free</span><div class="sget" data-a="${a}">Get</div></div>`).join("")}`,
    { w: 640, h: 460 },
  );
  $$(".sget", w).forEach((g) =>
    g.addEventListener("click", () => {
      g.textContent = "Installing\u2026";
      after(1800, () => {
        g.textContent = "Owned";
        toast("Microsoft Store", esc(g.dataset.a) + " berhasil diinstal.");
      });
    }),
  );
}

/* --- lock / login --- */
function lockScreen() {
  newPhase("lock");
  setScreen(
    `<div class="lock"><div class="lockbg">${WALL}</div>
    <div class="lockt" id="lkTime"></div><div class="lockd" id="lkDate"></div>
    <div class="lockhint">Klik layar atau tekan sembarang tombol untuk masuk</div></div>`,
    "t-ui t-desktop",
  );
  const tick = () => {
    const n = new Date();
    if ($("#lkTime"))
      $("#lkTime").textContent = new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      }).format(n);
    if ($("#lkDate"))
      $("#lkDate").textContent = n.toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
  };
  tick();
  every(1000, tick);
  $(".lock", screenEl).addEventListener("click", loginScreen);
  hint("PC terkunci \u2014 klik layar untuk melanjutkan ke login.");
}
function loginScreen() {
  newPhase("login");
  const pw = S.user.password;
  setScreen(
    `<div class="login"><div class="lockbg dim">${WALL}</div>
    <div class="lgbox">
      <div class="avatar lg">${esc((S.user.name || "U")[0].toUpperCase())}</div>
      <div class="lgname">${esc(S.user.name || "User")}</div>
      ${
        pw
          ? `<div class="lgrow"><input type="password" id="lgpw" class="winput" placeholder="Password"><button class="lggo" id="lggo">${ICON.go}</button></div><div class="serr" id="lgerr"></div>`
          : `<button class="bnext" id="lggo2">Sign in</button>`
      }
    </div></div>`,
    "t-ui t-desktop",
  );
  const go = () => showDesktop(false);
  if (pw) {
    const tryPw = () => {
      if ($("#lgpw").value === S.user.password) go();
      else {
        errBeep();
        $("#lgerr").textContent = "The password is incorrect. Try again.";
        $("#lgpw").value = "";
      }
    };
    $("#lggo").addEventListener("click", tryPw);
    $("#lgpw").addEventListener("keydown", (e) => {
      if (e.key === "Enter") tryPw();
    });
    after(80, () => $("#lgpw").focus());
  } else $("#lggo2").addEventListener("click", go);
  hint(
    "Masukkan password untuk masuk (atau klik Sign in jika tidak memakai password).",
  );
}

/* ================= FLASHDISK (DRAG / KLIK / HOT-PLUG) ================= */
(function () {
  const usb = $("#usb"),
    slot = $("#usbSlot"),
    port = $("#port");
  let drag = null;
  usb.addEventListener("pointerdown", (e) => {
    if (S.plugged) return;
    e.preventDefault();
    audio();
    const r = usb.getBoundingClientRect();
    document.body.appendChild(usb);
    usb.classList.add("fixed");
    usb.style.left = r.left + "px";
    usb.style.top = r.top + "px";
    drag = {
      dx: e.clientX - r.left,
      dy: e.clientY - r.top,
      moved: 0,
      x0: e.clientX,
      y0: e.clientY,
    };
    usb.setPointerCapture(e.pointerId);
  });
  usb.addEventListener("pointermove", (e) => {
    if (!drag) return;
    if (Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) > 6)
      drag.moved = 1;
    usb.style.left = e.clientX - drag.dx + "px";
    usb.style.top = e.clientY - drag.dy + "px";
  });
  usb.addEventListener("pointerup", () => {
    if (!drag) return;
    const wasClick = !drag.moved;
    drag = null;
    if (wasClick) {
      plug();
      return;
    }
    const pr = port.getBoundingClientRect();
    const cx = pr.left + pr.width / 2,
      cy = pr.top + pr.height / 2;
    const ux = parseFloat(usb.style.left),
      uy = parseFloat(usb.style.top);
    if (Math.hypot(cx - (ux + 47), cy - (uy + 18)) < 110)
      flyTo(cx - 47, cy - 9);
    else flyBack();
  });
  function flyTo(x, y) {
    usb.classList.add("anim");
    usb.style.left = x + "px";
    usb.style.top = y + "px";
    after(430, () => {
      usb.classList.remove("anim");
      plug();
    });
  }
  function flyBack() {
    const r = slot.getBoundingClientRect();
    usb.classList.add("anim");
    usb.style.left = r.left + "px";
    usb.style.top = r.top + "px";
    after(430, () => {
      usb.classList.remove("anim");
      restore();
    });
  }
  function restore() {
    usb.classList.remove("fixed");
    usb.style.left = "";
    usb.style.top = "";
    slot.appendChild(usb);
  }
  function plug() {
    if (S.plugged) return;
    S.plugged = true;
    restore();
    usb.classList.add("hidden");
    $("#usbStub").hidden = false;
    plugSnd();
    syncPort();
    if (S.phase === "bios") {
      renderBios();
      tone(1500, 0.06, "square", 0.08);
    } else if (S.phase === "bootmenu") bootMenu();
    else if (S.phase === "post") {
      addPostLine("Detecting USB ... Voyager USB 3.0 64GB");
      postHint();
    } else if (S.phase === "noboot") {
      hint(
        "USB terpasang \u2014 PC akan restart otomatis. Setelah itu tekan F8 (Boot Menu) atau DEL (BIOS).",
      );
      after(1500, () => {
        if (S.phase === "noboot") restartPC();
      });
    } else if (S.phase === "desktop") {
      refreshExplorerIfOpen();
      refreshDevMgmtIfOpen();
      toast(
        "Voyager (" + usbLetter() + ":)",
        "Flashdisk USB terhubung dan siap digunakan di File Explorer.",
      );
    }
  }
  function unplug() {
    if (!S.plugged) return;
    S.plugged = false;
    $("#usbStub").hidden = true;
    usb.classList.remove("hidden");
    unplugSnd();
    syncPort();
    if (S.phase === "bios") {
      if (B.bs.boot1 === "usb") B.bs.boot1 = "ssd";
      renderBios();
    } else if (S.phase === "bootmenu") bootMenu();
    else if (S.phase === "post") postHint();
    else if (S.phase === "desktop") {
      refreshExplorerIfOpen();
      refreshDevMgmtIfOpen();
      toast("USB Ejected", "Flashdisk Voyager telah dicabut dari PC.");
    } else hint("Flashdisk dicabut. Pasang kembali (klik/seret) kapan saja.");
  }
  $("#usbStub").addEventListener("click", (e) => {
    e.stopPropagation();
    unplug();
  });
})();

/* ================= KEYBOARD GLOBAL ================= */
window.addEventListener("keydown", (e) => {
  const tag = (e.target && e.target.tagName) || "";
  const inInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
  if (e.ctrlKey && e.altKey && e.key === "Delete") {
    e.preventDefault();
    restartPC();
    return;
  }
  if (S.phase === "desktop" || S.phase === "login") return;
  if (S.phase === "lock") {
    if (!inInput) {
      e.preventDefault();
      loginScreen();
    }
    return;
  }
  if (
    (["F1", "F2", "F8", "F10", "F12"].includes(e.key) ||
      ((e.key === "F5" || e.key === "F6") && S.phase === "bios")) &&
    !inInput
  )
    e.preventDefault();
  switch (S.phase) {
    case "off":
      if (e.key === "p" || e.key === "P") powerOn();
      break;
    case "post":
      if (e.key === "Delete" || e.key === "F2") enterBios();
      else if (e.key === "F8") bootMenu();
      break;
    case "bios":
      if (!inInput) biosKeys(e);
      break;
    case "bootmenu": {
      const n = BM.items.length;
      if (e.key === "Escape") {
        runPost();
        break;
      }
      if (!n) break;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        BM.idx = (BM.idx + 1) % n;
        bmMark();
        tone(1100, 0.03, "square", 0.05);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        BM.idx = (BM.idx - 1 + n) % n;
        bmMark();
        tone(1100, 0.03, "square", 0.05);
      } else if (e.key === "Enter") {
        e.preventDefault();
        bmBoot(BM.items[BM.idx].d);
      } else if (/^[1-9]$/.test(e.key)) {
        const i = +e.key - 1;
        if (i < n) {
          BM.idx = i;
          bmMark();
          bmBoot(BM.items[i].d);
        }
      }
      break;
    }
    case "noboot":
      if (!["Control", "Alt", "Shift", "Meta", "Dead"].includes(e.key))
        restartPC();
      break;
  }
});

/* klik & klik-kanan pada monitor */
screenEl.onclick = (e) => {
  if (S.phase === "noboot") {
    restartPC();
    return;
  }
  if (S.phase !== "desktop") return;
  deskGlobalClick(e);
};
screenEl.oncontextmenu = (e) => {
  e.preventDefault();
  if (S.phase !== "desktop") return;
  if (
    e.target.closest(".win") ||
    e.target.closest(".taskbar") ||
    e.target.closest(".start") ||
    e.target.closest(".cmenu") ||
    e.target.closest(".wpanel") ||
    e.target.closest(".qpanel") ||
    e.target.closest(".cpanel")
  )
    return;
  deskContext(e);
};

/* ================= BEZEL & INIT ================= */
$("#btnPower").innerHTML = ICON.power;
$("#btnRestart").innerHTML = ICON.restart;
$("#btnPower").addEventListener("click", (e) => {
  e.currentTarget.blur();
  audio();
  S.phase === "off" ? powerOn() : shutdownPC();
});
$("#btnRestart").addEventListener("click", (e) => {
  e.currentTarget.blur();
  restartPC();
});
$("#btnReset").addEventListener("click", (e) => {
  e.currentTarget.blur();
  location.reload();
});

(function init() {
  setScreen("", "t-black");
  syncPort();
  hint(
    "Selamat datang di AXIOM VirtualPC. Tekan tombol Power di bezel (atau tombol P) untuk menyalakan PC \u2014 dan pasang flashdisk installer kapan saja: cukup KLIK sekali atau seret ke port USB yang menyala hijau.",
  );
})();
