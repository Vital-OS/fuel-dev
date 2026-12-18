"use strict";
// Signierter Aktions-Token für Supplement-Erinnerungen. Die Push-Nachricht trägt ihn in meta.action_token.
// Damit kann der Service Worker "Ja, genommen" / "Später" ausführen, OHNE dass die App offen ist oder ein Login
// existiert. Der Token gilt nur für genau diese Erinnerung (uid, Datum, Items) und läuft nach ablauf ab.
const crypto = require("crypto");

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

function sign(body, secret) {
  return crypto.createHmac("sha256", secret).update(body).digest("base64url");
}

function signActionToken(payload, secret, nowMs = Date.now()) {
  if (!secret) return null; // ohne Secret kein Token → App-Fallback
  const body = Buffer.from(JSON.stringify({ ...payload, exp: nowMs + TOKEN_TTL_MS })).toString("base64url");
  return `${body}.${sign(body, secret)}`;
}

function verifyActionToken(token, secret, nowMs = Date.now()) {
  if (!secret || typeof token !== "string") return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = sign(body, secret);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  let payload;
  try { payload = JSON.parse(Buffer.from(body, "base64url").toString()); } catch { return null; }
  if (!payload?.uid || !payload?.date || !Array.isArray(payload.items) || !(payload.exp > nowMs)) return null;
  return payload;
}

module.exports = { signActionToken, verifyActionToken, TOKEN_TTL_MS };
