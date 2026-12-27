import { withStorageFeedback } from "../../storageFeedback.js";
/**
 * Fuel Frame Map
 *
 * - users/{uid}/meta/fuelFrame        aktueller Entwurf (ein Dokument, wird überschrieben)
 * - users/{uid}/fuel_frames/{id}      festgehaltene Stände (Verlauf, nie überschrieben)
 *
 * AlphaOS-Frame-Map-Konzept (~/aos/game/gas-frame-map), aber nur die
 * Domain "Fuel" statt aller vier (Body/Being/Balance/Business) — 5 feste
 * Reflexionsfragen. Beide Pfade liegen unter users/{uid}/…, die deployten
 * Rules (owner || coach) greifen; kein Rules-Deploy nötig.
 */

import {
  collection,
  doc,
  serverTimestamp,
} from "firebase/firestore";
import { getDoc, getDocs, setDoc as firestoreSetDoc } from "./offline.js";
import { db } from "../../firebase.js";
import { getUid } from "./core.js";
import { FRAME_SCHEMA_VERSION, pickAnswers, snapshotId, sortSnapshots } from "../../fuelFrameLogic.js";
const setDoc = (...args) => withStorageFeedback("Fuel Frame", () => firestoreSetDoc(...args));

const snapshotsCol = () => collection(db, "users", getUid(), "fuel_frames");

export async function getFuelFrame() {
  const snap = await getDoc(doc(db, "users", getUid(), "meta", "fuelFrame"));
  return snap.exists() ? snap.data() : null;
}

export async function saveFuelFrame(answers) {
  await setDoc(doc(db, "users", getUid(), "meta", "fuelFrame"), {
    ...pickAnswers(answers),
    updated_at: serverTimestamp(),
  });
}

/** Hält den aktuellen Stand als eigenen, unveränderlichen Verlaufseintrag fest. */
export async function saveFuelFrameSnapshot(answers) {
  const uid = getUid();
  const id = snapshotId();
  await setDoc(doc(db, "users", uid, "fuel_frames", id), {
    answers: pickAnswers(answers),
    version: FRAME_SCHEMA_VERSION,
    owner_uid: uid,
    created_at: serverTimestamp(),
    created_at_iso: new Date().toISOString(),
  });
  return id;
}

/** Verlauf, neueste zuerst. Fremde owner_uid werden verworfen. */
export async function listFuelFrameSnapshots(max = 24) {
  const uid = getUid();
  const snap = await getDocs(snapshotsCol());
  const rows = snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((s) => !s.owner_uid || s.owner_uid === uid);
  return sortSnapshots(rows).slice(0, max);
}
