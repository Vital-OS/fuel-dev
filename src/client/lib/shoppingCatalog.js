// Bring!-Benchmark für den Einkaufszettel: kuratierter Supermarkt-Katalog
// (DACH-Essentials) zum Antippen statt Tippen. Rein wie kitchenLogic — kein
// Firebase-/Vertex-Import, damit alles hier testbar bleibt. Die Kategorien
// sind die aus kitchenLogic (Regal-Logik); Produktbilder wie bei Bring! sind
// v1 bewusst nicht drin — die Kacheln bleiben Text im bestehenden Design-System.
import { matchKey, normalizeName, displayName } from "./kitchenLogic.js";

export const CATALOG = [
  // Obst & Gemüse
  { name: "Tomaten", category: "obst_gemuese" },
  { name: "Gurken", category: "obst_gemuese" },
  { name: "Paprika", category: "obst_gemuese" },
  { name: "Karotten", category: "obst_gemuese" },
  { name: "Zwiebeln", category: "obst_gemuese" },
  { name: "Knoblauch", category: "obst_gemuese" },
  { name: "Kartoffeln", category: "obst_gemuese" },
  { name: "Süßkartoffeln", category: "obst_gemuese" },
  { name: "Brokkoli", category: "obst_gemuese" },
  { name: "Champignons", category: "obst_gemuese" },
  { name: "Spinat", category: "obst_gemuese" },
  { name: "Salat", category: "obst_gemuese" },
  { name: "Avocados", category: "obst_gemuese" },
  { name: "Äpfel", category: "obst_gemuese" },
  { name: "Bananen", category: "obst_gemuese" },
  { name: "Orangen", category: "obst_gemuese" },
  { name: "Mandarinen", category: "obst_gemuese" },
  { name: "Zitronen", category: "obst_gemuese" },
  { name: "Birnen", category: "obst_gemuese" },
  { name: "Weintrauben", category: "obst_gemuese" },
  { name: "Erdbeeren", category: "obst_gemuese" },
  { name: "Heidelbeeren", category: "obst_gemuese" },
  { name: "Kiwis", category: "obst_gemuese" },
  { name: "Ingwer", category: "obst_gemuese" },
  { name: "Petersilie", category: "obst_gemuese" },
  { name: "Basilikum", category: "obst_gemuese" },
  // Milch, Käse & Eier
  { name: "Milch", category: "milch_eier" },
  { name: "Mandeldrink", category: "milch_eier" },
  { name: "Haferdrink", category: "milch_eier" },
  { name: "Butter", category: "milch_eier" },
  { name: "Sauerrahm", category: "milch_eier" },
  { name: "Schlagobers", category: "milch_eier" },
  { name: "Topfen", category: "milch_eier" },
  { name: "Joghurt", category: "milch_eier" },
  { name: "Eier", category: "milch_eier" },
  { name: "Gouda", category: "milch_eier" },
  { name: "Mozzarella", category: "milch_eier" },
  { name: "Parmesan", category: "milch_eier" },
  { name: "Emmentaler", category: "milch_eier" },
  { name: "Frischkäse", category: "milch_eier" },
  // Fleisch, Wurst & Fisch
  { name: "Faschiertes", category: "fleisch_fisch" },
  { name: "Hühnerbrust", category: "fleisch_fisch" },
  { name: "Putenbrust", category: "fleisch_fisch" },
  { name: "Rindfleisch", category: "fleisch_fisch" },
  { name: "Schnitzel", category: "fleisch_fisch" },
  { name: "Speck", category: "fleisch_fisch" },
  { name: "Schinken", category: "fleisch_fisch" },
  { name: "Salami", category: "fleisch_fisch" },
  { name: "Lachs", category: "fleisch_fisch" },
  { name: "Forelle", category: "fleisch_fisch" },
  // Reis, Nudeln & Brot
  { name: "Brot", category: "getreide" },
  { name: "Semmeln", category: "getreide" },
  { name: "Baguette", category: "getreide" },
  { name: "Toastbrot", category: "getreide" },
  { name: "Knäckebrot", category: "getreide" },
  { name: "Nudeln", category: "getreide" },
  { name: "Spaghetti", category: "getreide" },
  { name: "Reis", category: "getreide" },
  { name: "Basmatireis", category: "getreide" },
  { name: "Haferflocken", category: "getreide" },
  { name: "Müsli", category: "getreide" },
  { name: "Mehl", category: "getreide" },
  { name: "Couscous", category: "getreide" },
  { name: "Wraps", category: "getreide" },
  // Konserven & Vorrat
  { name: "Dosentomaten", category: "konserven" },
  { name: "Passierte Tomaten", category: "konserven" },
  { name: "Kokosmilch", category: "konserven" },
  { name: "Mais", category: "konserven" },
  { name: "Kidneybohnen", category: "konserven" },
  { name: "Kichererbsen", category: "konserven" },
  { name: "Linsen", category: "konserven" },
  { name: "Bohnen", category: "konserven" },
  { name: "Thunfisch", category: "konserven" },
  { name: "Oliven", category: "konserven" },
  { name: "Honig", category: "konserven" },
  { name: "Marmelade", category: "konserven" },
  { name: "Erdnussbutter", category: "konserven" },
  // Tiefkühl
  { name: "Pommes", category: "tiefkuehl" },
  { name: "Fischstäbchen", category: "tiefkuehl" },
  { name: "Tiefkühlpizza", category: "tiefkuehl" },
  { name: "Eis", category: "tiefkuehl" },
  { name: "Erbsen", category: "tiefkuehl" },
  { name: "Blumenkohl", category: "tiefkuehl" },
  { name: "TK-Beeren", category: "tiefkuehl" },
  { name: "Tiefkühlgemüse", category: "tiefkuehl" },
  // Öle, Gewürze & Soßen
  { name: "Olivenöl", category: "gewuerze" },
  { name: "Sonnenblumenöl", category: "gewuerze" },
  { name: "Kokosöl", category: "gewuerze" },
  { name: "Essig", category: "gewuerze" },
  { name: "Balsamico", category: "gewuerze" },
  { name: "Salz", category: "gewuerze" },
  { name: "Pfeffer", category: "gewuerze" },
  { name: "Zucker", category: "gewuerze" },
  { name: "Vanillezucker", category: "gewuerze" },
  { name: "Zimt", category: "gewuerze" },
  { name: "Paprikapulver", category: "gewuerze" },
  { name: "Knoblauchpulver", category: "gewuerze" },
  { name: "Curry", category: "gewuerze" },
  { name: "Oregano", category: "gewuerze" },
  { name: "Thymian", category: "gewuerze" },
  { name: "Sojasauce", category: "gewuerze" },
  { name: "Ketchup", category: "gewuerze" },
  { name: "Senf", category: "gewuerze" },
  { name: "Mayonnaise", category: "gewuerze" },
  { name: "Brühe", category: "gewuerze" },
  // Snacks & Süßes
  { name: "Schokolade", category: "snacks" },
  { name: "Kekse", category: "snacks" },
  { name: "Chips", category: "snacks" },
  { name: "Salzstangen", category: "snacks" },
  { name: "Erdnüsse", category: "snacks" },
  { name: "Walnüsse", category: "snacks" },
  { name: "Studentenfutter", category: "snacks" },
  { name: "Gummibärchen", category: "snacks" },
  { name: "Popcorn", category: "snacks" },
  { name: "Kaugummi", category: "snacks" },
  // Getränke
  { name: "Mineralwasser", category: "getraenke" },
  { name: "Wasser", category: "getraenke" },
  { name: "Apfelsaft", category: "getraenke" },
  { name: "Orangensaft", category: "getraenke" },
  { name: "Eistee", category: "getraenke" },
  { name: "Cola", category: "getraenke" },
  { name: "Limonade", category: "getraenke" },
  { name: "Kaffee", category: "getraenke" },
  { name: "Tee", category: "getraenke" },
  { name: "Bier", category: "getraenke" },
  { name: "Wein", category: "getraenke" },
  // Sonstiges (Haushalt)
  { name: "Toilettenpapier", category: "sonstiges" },
  { name: "Küchenrolle", category: "sonstiges" },
  { name: "Servietten", category: "sonstiges" },
  { name: "Müllsäcke", category: "sonstiges" },
  { name: "Alufolie", category: "sonstiges" },
  { name: "Backpapier", category: "sonstiges" },
  { name: "Frischhaltefolie", category: "sonstiges" },
  { name: "Spülmittel", category: "sonstiges" },
  { name: "Waschmittel", category: "sonstiges" },
  { name: "Weichspüler", category: "sonstiges" },
  { name: "Zahnpasta", category: "sonstiges" },
  { name: "Zahnbürste", category: "sonstiges" },
  { name: "Shampoo", category: "sonstiges" },
  { name: "Duschgel", category: "sonstiges" },
  { name: "Deo", category: "sonstiges" },
  { name: "Seife", category: "sonstiges" },
  { name: "Taschentücher", category: "sonstiges" },
];

const CATALOG_BY_KEY = new Map(CATALOG.map((it) => [matchKey(it.name), it]));

// Freitext → Katalog-Eintrag (Auto-Kategorie beim Tippen); null wenn unbekannt.
// matchKey falten Plural/Umlaute/Synonyme: "Vollmilch" landet bei "Milch".
export function findCatalogItem(name) {
  return CATALOG_BY_KEY.get(matchKey(name)) || null;
}

// Autocomplete: Präfix schlägt Teilstring, Hausnummer im Katalog bricht Gleichstand.
// Ab zwei Zeichen — ein Zeichen wäre bei ~140 Artikeln nur Rauschen.
export function searchCatalog(query, { limit = 8 } = {}) {
  const q = normalizeName(query);
  const qk = matchKey(query);
  if (q.length < 2 && qk.length < 2) return [];
  return CATALOG
    .map((it, idx) => {
      const n = normalizeName(it.name);
      const k = matchKey(it.name);
      const score = n.startsWith(q) || k.startsWith(qk) ? 2 : n.includes(q) || k.includes(qk) ? 1 : 0;
      return { it, idx, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || a.idx - b.idx)
    .slice(0, limit)
    .map((s) => s.it);
}

// Bring!-"Recently Used": zuletzt gebrauchte Artikel aus Zettel-Historie und
// Bons, über matchKey dedupliziert, jüngster Vorkommen zuerst.
export function recentItemNames({ shopping = [], receipts = [], limit = 12 } = {}) {
  const seen = new Map();
  const touch = (name, at) => {
    const key = matchKey(name);
    if (!key) return;
    const stamp = String(at || "");
    const prev = seen.get(key);
    if (!prev || stamp > prev.stamp) seen.set(key, { stamp, name: displayName(name) });
  };
  for (const item of shopping) touch(item.name, item.done_at || item.updated_at || item.created_at);
  for (const r of receipts) for (const i of r.items || []) touch(i.name, r.date);
  return [...seen.values()].sort((a, b) => b.stamp.localeCompare(a.stamp)).slice(0, limit).map((v) => v.name);
}
