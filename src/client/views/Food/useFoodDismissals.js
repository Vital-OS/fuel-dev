import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { arrayUnion, doc } from "firebase/firestore";
import { db, getUidOrNull } from "../../lib/db/firestore/core.js";
import { getDoc, setDoc } from "../../lib/db/firestore/offline.js";
import { isCloudRuntime } from "../../lib/cloudEnv.js";
import { historyKey, readDismissed } from "../../lib/foodHistory.js";

const LEGACY_KEY = "fuel_verlauf_dismissed";

export function useFoodDismissals(enabled) {
  const uid = isCloudRuntime() || import.meta.env.VITE_APP_MODE === "client" ? getUidOrNull() : null;
  const localKey = `${LEGACY_KEY}:${uid || "local"}`;
  const qc = useQueryClient();
  const [warning, setWarning] = useState("");
  const key = ["food-dismissed", localKey];
  const { data: local = [] } = useQuery({
    queryKey: key,
    enabled,
    queryFn: () => [...readDismissed(localKey)],
    initialData: () => [...readDismissed(localKey)],
  });
  const { data: remote = [], isError } = useQuery({
    queryKey: ["food-dismissed-cloud", uid],
    enabled: enabled && !!uid,
    queryFn: async () => {
      const snap = await getDoc(doc(db, "users", uid, "meta", "fuelInbox"));
      return snap.data()?.dismissed || [];
    },
  });
  const dismissed = new Set([...readDismissed(LEGACY_KEY), ...local, ...remote]);

  async function dismiss(meal) {
    const id = historyKey(meal);
    const next = [...new Set([...readDismissed(localKey), ...local, id])];
    try {
      localStorage.setItem(localKey, JSON.stringify(next));
      qc.setQueryData(key, next);
      setWarning("");
    } catch {
      setWarning("Verwerfen konnte auf diesem Gerät nicht gespeichert werden.");
      return;
    }
    if (!uid || !meal.id || getUidOrNull() !== uid) return;
    try {
      await setDoc(doc(db, "users", uid, "meta", "fuelInbox"), { dismissed: arrayUnion(id) }, { merge: true });
    } catch {
      setWarning("Nur auf diesem Gerät verworfen. Synchronisierung fehlgeschlagen.");
    }
  }

  return { dismissed, dismiss, warning: warning || (isError ? "Verworfene Einträge konnten nicht synchronisiert werden." : "") };
}
