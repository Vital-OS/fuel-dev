import test from "node:test";
import assert from "node:assert/strict";
import {
  addShoppingItems, guardPurchase, planStockTransfer, receiptShoppingChanges, shoppingToReview, upsertById,
} from "../src/client/lib/kitchenLogic.js";

const checked = [
  { id: "milk", name: "Milch", done: true, done_at: "2027-01-02T12:00:00", qty_text: "1 l" },
  { id: "rice", name: "Reis", done: true, done_at: "2027-01-02T12:00:00", qty_text: "500 g" },
];
const stock = [{ id: "m", name: "Milch", qty: 100, unit: "ml" }];

test("Teilübernahme lässt abgewählte Posten für später offen", () => {
  const review = shoppingToReview(checked);
  review[1].sel = false;
  const { pantryChanged, shoppingChanged } = planStockTransfer(checked, stock, review);
  assert.deepEqual(pantryChanged.map(i => [i.id, i.qty]), [["m", 1100]]);
  assert.equal(stock[0].qty, 100);
  assert.deepEqual(shoppingToReview(upsertById(checked, shoppingChanged)).map(i => i.name), ["Reis"]);
});

test("Teilfehler zwischen Vorrats- und Zettelschreiben addiert bei Wiederholung nur fehlende Mengen", () => {
  const review = shoppingToReview(checked);
  const first = planStockTransfer(checked, stock, review);
  const partial = upsertById(stock, first.pantryChanged.filter(i => i.id === "m"));
  const retry = planStockTransfer(checked, partial, review);
  assert.deepEqual(retry.pantryChanged.map(i => [i.name, i.qty]), [["Reis", 500]]);
  assert.equal(retry.shoppingChanged.length, 2);
  const next = [{ ...checked[0], done_at: "2027-01-03T12:00:00" }];
  const again = planStockTransfer(next, partial, shoppingToReview(next));
  assert.equal(again.pantryChanged[0].qty, 2100);
  assert.equal(again.pantryChanged[0].shopping_transfers.length, 1);
});

test("alte Auswahl, leere Bezeichnung und ungültige Mengen verhindern die Übernahme", () => {
  const review = shoppingToReview(checked);
  for (const patch of [{ name: "" }, { qty: 0 }, { qty: "" }, { qty: -1 }, { qty: NaN }]) {
    assert.throws(() => planStockTransfer(checked, stock, [{ ...review[0], ...patch }]), /Menge/);
  }
  for (const patch of [{ done: false }, { stocked: true }, { done_at: "2027-01-04" }]) {
    assert.throws(() => planStockTransfer([{ ...checked[0], ...patch }], stock, [review[0]]), /geändert/);
  }
});

test("Bon berücksichtigt abgehakte Käufe des Tages und lässt Folgekäufe sowie fremde Tage offen", () => {
  const shopping = [...checked, { id: "m2", name: "Milch", done: false },
    { id: "bread", name: "Brot", done: false },
    { id: "y", name: "Eier", done: true, done_at: "2027-01-01T12:00:00" }];
  const changes = receiptShoppingChanges(shopping, ["Vollmilch", "Brot", "Eier"], "2027-01-02");
  assert.deepEqual(changes.map(i => i.id), ["milk", "bread"]);
  assert.ok(changes.every(i => i.stocked && i.done));
  assert.deepEqual(shoppingToReview(upsertById(shopping, changes)).map(i => i.name), ["Reis", "Eier"]);
});

test("Doppeltap startet nur eine Speicherung, nach Fehler ist erneuter Versuch möglich", async () => {
  const client = {};
  let calls = 0;
  let fail;
  const save = () => { calls++; return new Promise((_, reject) => { fail = reject; }); };
  const first = guardPurchase(client, save);
  await assert.rejects(guardPurchase(client, save), /bereits gespeichert/);
  assert.equal(calls, 1);
  fail(new Error("offline"));
  await assert.rejects(first, /offline/);
  await guardPurchase(client, async () => { calls++; });
  assert.equal(calls, 2);
});

test("Nachkaufen übernimmt Kategorie, vermeidet offene Dubletten und lässt Bestand unangetastet", () => {
  const source = { ...stock[0], category: "milch_eier", source: "pantry" };
  const created = addShoppingItems([], [source]);
  assert.equal(created[0].category, "milch_eier");
  assert.equal(created[0].done, false);
  assert.equal(created[0].source, "pantry");
  assert.deepEqual(addShoppingItems(created, [{ name: "Vollmilch" }]), []);
  assert.equal(source.qty, 100);
});
