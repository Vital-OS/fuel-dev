/**
 * Zutaten-Katalog (pro 100 g) — Firestore knowledge/ingredients/items/{id}
 *
 * Gespiegelt aus fuel-dev catalogs/nutrition/ingredients/*.json per `fuel ingredient sync` (CLI).
 * Lesen für angemeldete User (Regel knowledge/**), Schreiben nur per Admin/CLI.
 */

import { collection } from "firebase/firestore";
import { getDocs } from "./offline.js";
import { db } from "../../firebase.js";

export async function listIngredients() {
  const snap = await getDocs(collection(db, "knowledge", "ingredients", "items"));
  return snap.docs
    .map((d) => ({ ...d.data(), id: d.id }))
    .filter((i) => i.macros && i.name)
    .sort((a, b) => String(a.name).localeCompare(String(b.name), "de"));
}
