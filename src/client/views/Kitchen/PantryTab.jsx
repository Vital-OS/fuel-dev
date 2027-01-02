import { useState } from "react";
import { Refrigerator, Sparkles, Loader2, Plus, Minus, Check, CalendarClock, ShoppingCart } from "lucide-react";
import { twMerge } from "tailwind-merge";
import { mergeIntoPantry, reviewToIncoming, groupByCategory, isInStock, formatQty, qtyStep, expiryStatus, normalizeName, matchKey, addShoppingItems } from "../../lib/kitchenLogic.js";
import { usePantry, usePantryMutations, useShopping, useShoppingMutations } from "../../hooks/useKitchen.js";
import { cardClass, fieldClass, primaryBtn, ghostBtn, iconBtn, SectionTitle, ErrorNote, ExpiryBadge, ItemReview } from "./shared.jsx";

import StockTransfer from "./StockTransfer.jsx";
import RecipeSuggestions from "./RecipeSuggestions.jsx";
import { parsePantryText } from "../../lib/kitchenAi.js";
import { AI_ENABLED } from "../../lib/aiAvailability.js";

// Freitext ("2 Packungen Nudeln, 1 l Milch") → KI zerlegt → Review → Vorrat.
function QuickAdd({ pantry, ready }) {
  const { save } = usePantryMutations();
  const [text, setText] = useState("");
  const [items, setItems] = useState(null);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState(null);

  const parse = async () => {
    setParsing(true);
    setError(null);
    try {
      const parsed = await parsePantryText(text.trim());
      if (!parsed.length) throw new Error("Keine Lebensmittel erkannt. Bitte anders formulieren.");
      setItems(parsed);
    } catch (e) { if (e?.name === "TaskQueuedError") setText(""); setError(e); }
    finally { setParsing(false); }
  };
  const confirm = () => {
    const { changed } = mergeIntoPantry(pantry, reviewToIncoming(items, { source: "ai" }));
    if (changed.length) save.mutate(changed);
    setItems(null);
    setText("");
  };
  const selected = items?.filter((i) => i.sel && normalizeName(i.name)).length || 0;

  return (
    <div className="space-y-3">
      <form onSubmit={(e) => { e.preventDefault(); if (text.trim() && !parsing) parse(); }} className="flex gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Was ist da? z. B. 2 Packungen Nudeln, 1 l Milch, 6 Eier" className={twMerge(fieldClass, "min-w-0 flex-1")} />
        <button type="submit" disabled={!text.trim() || parsing || !ready} className={primaryBtn}>
          {parsing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}Hinzufügen
        </button>
      </form>
      <ErrorNote error={error} />
      {items && (
        <div className="space-y-3 rounded-2xl border border-orange-400/20 bg-orange-400/5 p-3">
          <ItemReview items={items} onChange={setItems} />
          <div className="flex gap-2">
            <button type="button" onClick={confirm} disabled={!selected} className={primaryBtn}>{selected} übernehmen</button>
            <button type="button" onClick={() => setItems(null)} className={ghostBtn}>Verwerfen</button>
          </div>
        </div>
      )}
    </div>
  );
}

function PantryRow({ item, onChange, onRemove, onReorder, ordered, disabled }) {
  const [editDate, setEditDate] = useState(false);
  const step = qtyStep(item.unit);
  const bump = (delta) => {
    const qty = Math.round((item.qty + delta) * 100) / 100;
    if (qty <= 0) onRemove(item.id); else onChange({ ...item, qty });
  };
  const status = expiryStatus(item.expires_on).status;
  return (
    <li className={twMerge("flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border bg-slate-950/50 px-3 py-2",
      status === "expired" ? "border-red-500/30" : status === "today" || status === "soon" ? "border-amber-400/30" : "border-white/10")}>
      <div className="min-w-[7rem] flex-1">
        <div className="truncate text-sm font-medium text-slate-100">{item.name}</div>
        <button type="button" onClick={() => onReorder(item)} disabled={disabled || ordered}
          aria-label={`${item.name} ${ordered ? "auf dem Einkaufszettel" : "nachkaufen"}`}
          className={twMerge("inline-flex min-h-9 items-center gap-1 text-xs", ordered ? "text-emerald-300" : "text-orange-300 hover:text-orange-200")}>
          <ShoppingCart className="h-3.5 w-3.5" />{ordered ? "Auf dem Zettel" : "Nachkaufen"}
        </button>
        <div className="mt-0.5 flex flex-wrap items-center gap-2">
          <ExpiryBadge expiresOn={item.expires_on} />
          {editDate && (
            <input type="date" autoFocus value={item.expires_on || ""} onChange={(e) => onChange({ ...item, expires_on: e.target.value })} onBlur={() => setEditDate(false)} aria-label="Ablaufdatum" className={twMerge(fieldClass, "py-1 text-xs")} />
          )}
        </div>
      </div>
      <button type="button" onClick={() => setEditDate((v) => !v)} title="Ablaufdatum setzen" aria-label="Ablaufdatum setzen" className={twMerge(iconBtn, "hover:text-amber-300")}><CalendarClock className="h-4 w-4" /></button>
      <div className="flex items-center gap-1">
        <button type="button" onClick={() => bump(-step)} aria-label="Weniger" className={twMerge(iconBtn, "text-slate-400 hover:text-slate-100")}><Minus className="h-4 w-4" /></button>
        <span className="min-w-[4.5rem] text-center text-sm tabular-nums text-slate-200">{formatQty(item.qty, item.unit)}</span>
        <button type="button" onClick={() => bump(step)} aria-label="Mehr" className={twMerge(iconBtn, "text-slate-400 hover:text-slate-100")}><Plus className="h-4 w-4" /></button>
      </div>
      <button type="button" onClick={() => onRemove(item.id)} title="Verbraucht" aria-label={`${item.name} verbraucht`} className={twMerge(iconBtn, "hover:bg-emerald-400/10 hover:text-emerald-300")}><Check className="h-4 w-4" /></button>
    </li>
  );
}

export default function PantryTab({ onCooked }) {
  const { data: pantry = [], isLoading, error } = usePantry();
  const { save, remove } = usePantryMutations();
  const { data: shopping = [], isSuccess: shoppingReady, error: shoppingError } = useShopping();
  const { save: order } = useShoppingMutations();
  const openKeys = new Set(shopping.filter(i => !i.done).map(i => matchKey(i.name)));
  const reorder = ({ name, category }) => {
    if (!shoppingReady || order.isPending) return;
    const created = addShoppingItems(shopping, [{ name, category, source: "pantry" }]);
    if (created.length) order.mutate(created);
  };
  const stock = pantry.filter(isInStock);
  const groups = groupByCategory(stock);
  const expiring = stock.filter((i) => ["expired", "today", "soon"].includes(expiryStatus(i.expires_on).status)).length;

  return (
    <div className="space-y-5">
      <section className={cardClass}>
        <SectionTitle icon={Refrigerator} title="Vorrat" hint={stock.length ? `${stock.length} Posten zuhause${expiring ? ` · ${expiring} laufen bald ab oder sind abgelaufen` : ""}` : "Hier steht, was zuhause vorrätig ist."} />
        {shoppingReady && <StockTransfer shopping={shopping} pantry={pantry} pantryReady={!isLoading && !error} />}
        <ErrorNote error={shoppingError || order.error || save.error || remove.error} />
        {AI_ENABLED && <QuickAdd pantry={pantry} ready={!isLoading && !error} />}
        <ErrorNote error={error} />
        {isLoading && <p className="mt-4 animate-pulse text-sm text-slate-500">Laden …</p>}
        {!isLoading && !stock.length && <p className="mt-4 text-sm text-slate-500">{AI_ENABLED ? "Noch nichts im Vorrat. Tippe oben auf, was du hast, oder scanne im Tab „Einkauf“ einen Kassenbon." : "Noch nichts im Vorrat. Hake im Tab „Einkauf“ erledigte Posten ab und übernimm sie in den Vorrat."}</p>}
        <div className="mt-5 space-y-5">
          {groups.map((g) => (
            <div key={g.key}>
              <h4 className="mb-2 text-xs uppercase tracking-[0.2em] text-slate-500">{g.label}</h4>
              <ul className="space-y-2">
                {g.items.map((item) => <PantryRow key={item.id} item={item} onReorder={reorder} ordered={openKeys.has(matchKey(item.name))} disabled={!shoppingReady || order.isPending} onChange={(next) => save.mutate([next])} onRemove={(id) => remove.mutate(id)} />)}
              </ul>
            </div>
          ))}
        </div>
      </section>
      {AI_ENABLED && <RecipeSuggestions pantry={pantry} onCooked={onCooked} />}
    </div>
  );
}
