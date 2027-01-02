import { amountToGrams } from "./mealComponents.js";

function grams(value) {
  return `${Number(value).toLocaleString("de-AT")} g`;
}

function quantity(c) {
  return String(c.qty_text || c.qty || c.quantity || "").trim();
}

function componentText(c) {
  const qty = quantity(c);
  const name = c.name || "";
  const amount = c.amount_g > 0 ? grams(c.amount_g) : "";
  if (qty && (!amountToGrams(qty) || /stück|stk|semmeln?|eier/i.test(qty))) {
    const label = qty.toLowerCase().includes(name.toLowerCase()) ? qty : `${qty} ${name}`;
    return amount && !amountToGrams(qty) ? `${label} (${amount})` : label;
  }
  return [amount || qty, name].filter(Boolean).join(" ");
}

export function historyPortion(meal) {
  const name = String(meal.description || "").trim();
  const parts = (Array.isArray(meal.components) ? meal.components : []).filter(c => c?.name && (quantity(c) || c.amount_g > 0));
  const sandwich = name.match(/^(?:(\d+)\s*(?:[x×]\s*)?)?((?:k(?:ä|ae)s(?:e)?[- ]?)?leberk(?:ä|ae)s(?:e)?)[- ]?semmeln?$/i);
  if (sandwich) {
    const bread = parts.find(c => /^(?:kaiser)?semmeln?$/i.test(c.name));
    const meat = parts.find(c => /leberk(?:ä|ae)s/i.test(c.name) && !/semmel/i.test(c.name));
    const breadCount = quantity(bread || {}).match(/^(\d+)\s*(?:stück|stk|semmeln?|[x×]|$)/i)?.[1];
    const count = Number(sandwich[1] || breadCount);
    const weight = Number(meat?.amount_g) || amountToGrams(quantity(meat || {}));
    const breadWeight = Number(bread?.amount_g) || amountToGrams(quantity(bread || {}));
    const conflictingCount = breadCount && sandwich[1] && Number(breadCount) !== count;
    const total = (weight || count * 125) + (breadWeight || count * 65);
    const conflictingWeight = meal.grams > 0 && Number(meal.grams) !== total;
    if (count > 0 && !conflictingCount && !conflictingWeight && parts.every(c => c === meat || c === bread)) {
      const title = `${grams(weight || count * 125)} ${sandwich[2]} mit ${count} ${count === 1 ? "Semmel" : "Semmeln"}`;
      const standard = !weight || !breadWeight;
      return { title, detail: `${standard ? "Standardannahme · " : ""}Semmelanteil ${grams(breadWeight || count * 65)}` };
    }
  }
  const amounts = parts.map(componentText).join(" · ");
  const total = meal.grams > 0 ? grams(meal.grams) : "";
  return {
    title: total && !amountToGrams(name) ? `${name} · ${total}` : name,
    detail: amounts || (!total && !/\d/.test(name) ? "Menge nicht erfasst" : ""),
  };
}

// A legacy meal without an ID still needs a stable, serializable key.
// Only regular IDs are synced, never this browser-local fallback.
export function historyKey(meal) {
  if (meal.id != null && meal.id !== "") return String(meal.id);
  const legacy = JSON.stringify([meal._date, meal.logged_at || meal.time, meal.description, meal.grams, meal.kcal]);
  // Local identifier only. Avoid copying meal descriptions to the dismissal list.
  let hash = 0;
  for (let i = 0; i < legacy.length; i++) hash = Math.imul(31, hash) + legacy.charCodeAt(i);
  return `legacy-${meal._date}-${hash >>> 0}`;
}

export function readDismissed(key, storage) {
  try {
    const ids = JSON.parse((storage || localStorage).getItem(key) || "[]");
    return new Set(ids.filter(id => id != null).map(String));
  } catch {
    return new Set();
  }
}
