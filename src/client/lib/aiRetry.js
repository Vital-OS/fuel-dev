/**
 * Retry-Wrapper für Vertex AI Calls im Browser.
 *
 * Firebase/Vertex-Fehler bei Netzwerkausfall oder Timeout sind transient —
 * ein Retry mit kurzem Backoff löst die meisten davon. Andere Fehler
 * (Quota, ungültiger Prompt, kaputtes JSON) sind es nicht und sollen
 * sofort durchschlagen statt die Wartezeit unnötig zu verlängern.
 */

import { track } from "./analytics/posthog.js";
import { EVENTS } from "./analytics/events.js";

const RETRYABLE_CODES = new Set([
  "unavailable", "deadline-exceeded", "resource-exhausted", "internal", "cancelled",
]);
const AI_DEBUG_KEY = "fuel:ai-debug";

function debugAi(event, details = {}) {
  let enabled = import.meta.env?.DEV || import.meta.env?.VITE_DEBUG_AI === "true";
  if (!enabled) {
    try { enabled = globalThis.localStorage?.getItem(AI_DEBUG_KEY) === "1"; } catch { /* Debug darf nie die App brechen. */ }
  }
  if (enabled) console.debug(`[fuel-ai] ${event}`, details);
}

function isRetryableError(err) {
  const code = String(err?.code || "").toLowerCase().split("/").pop();
  if (RETRYABLE_CODES.has(code)) return true;

  const msg = String(err?.message || err || "").toLowerCase();
  return ["network", "timeout", "failed to fetch", "deadline", "unavailable", "429", "503", "502"]
    .some((needle) => msg.includes(needle));
}

export function friendlyAiError(err) {
  if (isRetryableError(err)) {
    return new Error("Verbindung zu Gemini fehlgeschlagen (Netzwerk/Timeout). Bitte erneut versuchen.");
  }
  const msg = String(err?.message || err || "");
  // Firebase AI erzwingt App Check (reCAPTCHA v3). Scheitert es (Domain nicht im Key,
  // zu niedriger Score z. B. in Safari-PWAs), kommt 401/403 "App Check" bzw. "attestation".
  if (/app ?check|attestation/i.test(msg)) {
    return new Error("KI-Freigabe für dieses Gerät fehlgeschlagen (App Check). Bitte App neu laden; bleibt es, liegt es an der reCAPTCHA-Einstellung.");
  }
  if (msg.toLowerCase().includes("json")) {
    return new Error("Gemini hat eine ungültige Antwort geliefert. Bitte erneut versuchen.");
  }
  return new Error(msg || "Unbekannter Fehler bei der KI-Anfrage.");
}

/**
 * Führt fn() aus und wiederholt bei transienten Fehlern (Netzwerk/Timeout/
 * Rate-Limit) mit exponentiellem Backoff. Nicht-transiente Fehler werden
 * sofort als user-freundliche Message durchgereicht.
 */
export async function withAiRetry(fn, { retries = 2, baseDelayMs = 800 } = {}) {
  let attempt = 0;
  for (;;) {
    const currentAttempt = attempt + 1;
    debugAi("request", { attempt: currentAttempt });
    track(EVENTS.ai_request_started, { attempt: currentAttempt });
    try {
      const result = await fn();
      debugAi("success", { attempt: currentAttempt });
      track(EVENTS.ai_request_succeeded, { attempt: currentAttempt });
      return result;
    } catch (err) {
      attempt += 1;
      const code = String(err?.code || "").toLowerCase().split("/").pop() || null;
      const retryable = isRetryableError(err);
      const isFinal = attempt > retries || !retryable;
      debugAi("error", { attempt, code, message: String(err?.message || err || "") });
      track(EVENTS.ai_request_failed, { attempt, code, retryable, final: isFinal });
      if (isFinal) {
        debugAi("failed", { attempt, code });
        const friendly = friendlyAiError(err);
        friendly.cause = err;
        throw friendly;
      }
      const delayMs = baseDelayMs * 2 ** (attempt - 1);
      debugAi("retry", { attempt, delayMs });
      track(EVENTS.ai_retry_scheduled, { attempt, delay_ms: delayMs });
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}
