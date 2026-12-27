// Weiche "lokaler Server statt Firebase" für den Cloud-Build (nur Besitzer, nur wenn Firebase nicht erreichbar).
//
// Läuft die PWA auf demselben Gerät wie die coach-api (127.0.0.1:9150, /api/fuel/*) und gibt es kein
// Netz zu Firebase (WLAN weg, Firestore nicht erreichbar), gehen Lesen/Schreiben an den lokalen Server.
// Der Datenstand wandert später per fuel-sync (stündlich + beim Schreiben) zurück nach Firestore.
//
// Modus (localStorage "vos.fuel.localBridge"): "auto" (Standard) | "force" | "off".
//   auto  — lokal nur, wenn Firebase nicht erreichbar UND der lokale Server antwortet
//   force — lokal, sobald der lokale Server antwortet (Test / bewusst offline arbeiten)
//   off   — nie lokal
// Nur für Konten aus VITE_LOCAL_BRIDGE_EMAILS (Standard: Besitzer). Klienten-Konten nutzen die Weiche nie.
import { auth } from "./firebase.js";

const OWNER_EMAILS = String(import.meta.env?.VITE_LOCAL_BRIDGE_EMAILS || "nimmsel23@gmail.com,nimmdaniel@gmail.com")
  .split(",")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

// Reihenfolge: Laptop selbst, dann https im WLAN (fuel-lan-https, Handy). Zusätzliche Adresse: localStorage vos.fuel.localOrigin.
const DEFAULT_ORIGINS = ["http://127.0.0.1:9150", "https://alpha.local:9443"];
let activeOrigin = DEFAULT_ORIGINS[0];
const PROBE_TTL_MS = 15_000;
const PROBE_TIMEOUT_MS = 1_500;

let cloudProbe = { at: 0, ok: true };
let localProbe = { at: 0, ok: false };
let lastState = "cloud";

function read(key, fallback) {
  try {
    return window.localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

export function bridgeMode() {
  const m = read("vos.fuel.localBridge", "auto");
  return m === "force" || m === "off" ? m : "auto";
}

function origins() {
  const extra = read("vos.fuel.localOrigin", "").replace(/\/$/, "");
  return [...(extra ? [extra] : []), ...DEFAULT_ORIGINS];
}

function origin() {
  return activeOrigin;
}

function isOwner() {
  const email = String(auth?.currentUser?.email || "").toLowerCase();
  return !!email && OWNER_EMAILS.includes(email);
}

async function timedFetch(url, init = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), PROBE_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal, cache: "no-store" });
  } finally {
    clearTimeout(timer);
  }
}

async function cloudReachable() {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
  const now = Date.now();
  if (now - cloudProbe.at < PROBE_TTL_MS) return cloudProbe.ok;
  let ok = true;
  try {
    // no-cors: es zählt nur, ob eine Antwort ankommt (WLAN ohne Internet wirft hier).
    await timedFetch("https://firestore.googleapis.com/", { mode: "no-cors" });
  } catch {
    ok = false;
  }
  cloudProbe = { at: now, ok };
  return ok;
}

async function localReachable() {
  const now = Date.now();
  if (now - localProbe.at < PROBE_TTL_MS) return localProbe.ok;
  let ok = false;
  for (const o of origins()) {
    try {
      const res = await timedFetch(`${o}/health`);
      if (res.ok) {
        activeOrigin = o;
        ok = true;
        break;
      }
    } catch {
      // nächste Adresse
    }
  }
  localProbe = { at: now, ok };
  return ok;
}

function report(state) {
  if (state === lastState) return;
  lastState = state;
  try {
    window.dispatchEvent(new CustomEvent("fuel:data-source", { detail: { source: state } }));
  } catch { /* ignore */ }
}

/** "cloud" oder "local" — aktueller Datenweg (für Statusanzeige). */
export function dataSource() {
  return lastState;
}

async function useLocal() {
  const mode = bridgeMode();
  if (mode === "off" || !isOwner()) {
    report("cloud");
    return false;
  }
  if (mode === "auto" && (await cloudReachable())) {
    report("cloud");
    return false;
  }
  const local = await localReachable();
  report(local ? "local" : "cloud");
  return local;
}

async function call(method, path, body) {
  const url = `${origin()}/api/fuel${path.startsWith("/api/") ? path.slice(4) : path}`;
  const res = await fetch(url, {
    method,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch { /* Fallback-Text behalten */ }
    // Lokaler Server kaputt: Probe verwerfen, damit der nächste Aufruf neu prüft.
    localProbe = { at: 0, ok: false };
    throw new Error(message);
  }
  return res.json();
}

/**
 * Versucht den Aufruf lokal. Rückgabe { used: false }, wenn die Weiche nicht schaltet —
 * dann läuft der normale Cloud-Pfad. Antwortet der Server nicht (Netzfehler), fällt der Aufruf
 * ebenfalls auf den Cloud-Pfad zurück.
 */
export async function viaLocal(method, path, body) {
  if (!(await useLocal())) return { used: false };
  try {
    return { used: true, value: await call(method, path, body) };
  } catch (err) {
    if (err instanceof TypeError) {
      localProbe = { at: 0, ok: false };
      report("cloud");
      return { used: false };
    }
    throw err;
  }
}
