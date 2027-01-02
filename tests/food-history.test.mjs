import test from "node:test";
import assert from "node:assert/strict";
import { historyKey, historyPortion, readDismissed } from "../src/client/lib/foodHistory.js";
import { matchKey } from "../src/client/lib/kitchenLogic.js";

test("explicit counts use the stated standard, not energy", () => {
  for (const n of [1,2,3,4]) {
    const { title, detail } = historyPortion({ description: `${n} Käsleberkäsesemmeln`, kcal: 1 });
    assert.equal(title, `${125*n} g Käsleberkäse mit ${n} ${n === 1 ? "Semmel" : "Semmeln"}`);
    assert.equal(detail, `Standardannahme · Semmelanteil ${65*n} g`);
  }
  assert.equal(historyPortion({ description: "Leberkäsesemmel", kcal: 2000 }).detail, "Menge nicht erfasst");
  assert.equal(historyPortion({ description: "2 Leberkäsesemmeln", grams: 540 }).title, "2 Leberkäsesemmeln · 540 g");
});

test("stored quantities take priority and remain visible", () => {
  const sandwich = { description: "Käsleberkäsesemmel", components: [
    {name: "Semmel", qty_text:"2 Stück (140g)", amount_g:140},
    {name: "Leberkäse", amount_g:290},
  ] };
  assert.deepEqual(historyPortion(sandwich), { title:"290 g Käsleberkäse mit 2 Semmeln", detail:"Semmelanteil 140 g" });
  assert.equal(historyPortion({ description:"Wienerwurstsemmel", components:[
    { name:"Wienerwurst", amount_g:300 }, { name:"Semmeln", qty_text:"3 Stück" },
  ] }).detail, "300 g Wienerwurst · 3 Stück Semmeln");
  assert.equal(historyPortion({ description:"Eier mit Speck", components:[
    { name:"Freilandeier", qty_text:"10" }, { name:"Speck", qty_text:"50 g" },
  ] }).detail, "10 Freilandeier · 50 g Speck");
});

test("legacy dismissal survives serialization; distinct days remain independent", () => {
  const m = { description:"Test", _date:"2027-01-02", grams:200 };
  const id = historyKey(m);
  assert.notEqual(id, historyKey({...m, _date:"2027-01-03"}));
  assert.equal(historyKey({...m, id:123}), "123");
  const values = JSON.stringify([null, "abc", 123, id]);
  const dismissed = readDismissed("legacy", { getItem: () => values });
  assert.deepEqual([...dismissed], ["abc", "123", id]);
  assert.ok(dismissed.has(historyKey({...m})));
  assert.equal(readDismissed("bad", { getItem: () => "{" }).size, 0);
});

test("portion labels must not accidentally replace a single serving in the catalog", () => {
  assert.equal(matchKey("2 Käsleberkäsesemmeln"), matchKey("Käsleberkäsesemmel"));
});
