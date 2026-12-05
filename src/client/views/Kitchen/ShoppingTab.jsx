import { useState } from "react";
import {
  ShoppingCart, Receipt, Sparkles, Loader2, Plus, Trash2, Lightbulb, History, PackageCheck,
  Apple, Milk, Beef, Wheat, Package, Snowflake, Flame, Cookie, CupSoda, ShoppingBasket, Check,
} from "lucide-react";
import { twMerge } from "tailwind-merge";
import { useSettings } from "../../store.js";
import { addShoppingItems, categoryLabel, groupByCategory, matchKey, CATEGORIES, shoppingToReview, markStocked, mergeIntoPantry, reviewToIncoming, normalizeName } from "../../lib/kitchenLogic.js";
import { findCatalogItem, searchCatalog, recentItemNames, CATALOG } from "../../lib/shoppingCatalog.js";
import {
  usePantry, useShopping, useShoppingMutations, useReceipts, useReceiptMutations, useActiveDeals, useCommitPurchase,
} from "../../hooks/useKitchen.js";
import { cardClass, fieldClass, primaryBtn, ghostBtn, iconBtn, SectionTitle, ErrorNote, ItemReview } from "./shared.jsx";
import DealsPanel from "./DealsPanel.jsx";
import { suggestShopping } from "../../lib/kitchenAi.js";

import ReceiptScanner from "./ReceiptScanner.jsx";
import { AI_ENABLED } from "../../lib/aiAvailability.js";

// Bring!-Regal-Logik: Kategorie-Pill mit passendem lucide-Icon — ein Icon-System
// für alles, keine Emoji als Bild-Ersatz.
const CATEGORY_ICONS = {
  obst_gemuese: Apple, milch_eier: Milk, fleisch_fisch: Beef, getreide: Wheat,
  konserven: Package, tiefkuehl: Snowflake, gewuerze: Flame, snacks: Cookie,
  getraenke: CupSoda, sonstiges: ShoppingBasket,
};

const eur = (n) => `${String(Number(n).toFixed(2)).replace(".", ",")} €`;
const shortDate = (iso) => (iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.` : "");

// Erledigte Zettel-Posten (abgehakt, aber nicht per Bon im Vorrat gelandet) in einem Rutsch in den Vorrat übernehmen:
// Menge aus der Zettel-Angabe vorbelegt, alles editierbar, Merge mit vorhandenen Posten, danach als übernommen markiert.
function StockTransfer({ shopping, pantry, pantryReady }) {
  const commit = useCommitPurchase();
  const pending = shoppingToReview(shopping);
  const [items, setItems] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  if (!pending.length && !items) return null;

  const selected = items?.filter((i) => i.sel && normalizeName(i.name)).length || 0;
  const confirm = async () => {
    setSaving(true);
    setError(null);
    try {
      const { changed } = mergeIntoPantry(pantry, reviewToIncoming(items, { source: "shopping" }));
      // Auch abgewählte Posten gelten als bearbeitet — sie werden nicht ein weiteres Mal angeboten.
      await commit({ pantryChanged: changed, shoppingChanged: markStocked(shopping, items.map((i) => i.shopping_id)) });
      setItems(null);
    } catch (e) { setError(e); }
    finally { setSaving(false); }
  };

  if (!items) {
    return (
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/20 bg-emerald-400/5 px-3 py-2">
        <span className="text-sm text-emerald-100">{pending.length} erledigt, noch nicht im Vorrat</span>
        <button type="button" onClick={() => { setError(null); setItems(pending); }} className={primaryBtn}><PackageCheck className="h-4 w-4" />In den Vorrat</button>
      </div>
    );
  }
  return (
    <div className="mt-4 space-y-3 rounded-2xl border border-emerald-400/20 bg-emerald-400/5 p-3">
      <p className="text-xs text-slate-400">Menge und Ablaufdatum prüfen. Abgewählte Posten werden nicht übernommen und nicht noch einmal angeboten.</p>
      <ItemReview items={items} onChange={setItems} />
      <ErrorNote error={error} />
      <div className="flex gap-2">
        <button type="button" onClick={confirm} disabled={!selected || saving || !pantryReady} className={primaryBtn}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}{selected} in den Vorrat übernehmen
        </button>
        <button type="button" onClick={() => setItems(null)} disabled={saving} className={ghostBtn}>Später</button>
      </div>
    </div>
  );
}

function ShoppingList({ shopping, pantry, pantryReady, receipts }) {
  const { save, remove } = useShoppingMutations();
  const [name, setName] = useState("");
  const open = shopping.filter((i) => !i.done);
  const done = shopping.filter((i) => i.done);
  const groups = groupByCategory(open);
  const openKeys = new Set(open.map((i) => matchKey(i.name)));
  const suggestions = searchCatalog(name);
  const recent = recentItemNames({ shopping, receipts }).filter((n) => !openKeys.has(matchKey(n)));

  // Freitext bekommt seine Kategorie aus dem Katalog (Bring!: Unbekanntes wird automatisch einsortiert).
  const addItem = (rawName, category) => {
    const created = addShoppingItems(shopping, [{ name: rawName, category }]);
    if (created.length) save.mutate(created);
  };
  const add = (e) => {
    e.preventDefault();
    addItem(name, findCatalogItem(name)?.category);
    setName("");
  };
  // Wieder öffnen setzt "stocked" zurück: wird der Posten erneut erledigt, soll er wieder in den Vorrat angeboten werden.
  const toggle = (item) => save.mutate([{ ...item, done: !item.done, ...(item.done ? { stocked: false } : { done_at: new Date().toISOString() }) }]);

  return (
    <section className={cardClass}>
      <SectionTitle icon={ShoppingCart} title="Einkaufszettel" hint={open.length ? `${open.length} offen` : "Nichts zu besorgen."} />
      <form onSubmit={add} className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Was fehlt?" aria-label="Artikel" className={twMerge(fieldClass, "w-full")} />
          {suggestions.length > 0 && (
            <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-white/10 bg-slate-900 py-1 shadow-xl">
              {suggestions.map((s) => (
                <li key={s.name}>
                  <button
                    type="button"
                    // preventDefault hält den Fokus im Eingabefeld — der Tap auf den Vorschlag landet trotzdem.
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => { addItem(s.name, s.category); setName(""); }}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm text-slate-200 transition hover:bg-white/5"
                  >
                    <span className="truncate">{s.name}</span>
                    <span className="shrink-0 text-xs text-slate-500">{categoryLabel(s.category)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <button type="submit" disabled={!name.trim()} className={primaryBtn}><Plus className="h-4 w-4" />Hinzufügen</button>
      </form>
      {recent.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[11px] uppercase tracking-[0.14em] text-slate-500">Zuletzt</span>
          {recent.map((n) => (
            <button key={n} type="button" onClick={() => addItem(n, findCatalogItem(n)?.category)}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/10">
              {n}
            </button>
          ))}
        </div>
      )}
      {groups.length > 0 && (
        <div className="mt-4 space-y-4">
          {groups.map((group) => {
            const Icon = CATEGORY_ICONS[group.key];
            return (
              <div key={group.key}>
                <div className="mb-2 flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-slate-500">
                  {Icon && <Icon className="h-3.5 w-3.5" />}{group.label}
                </div>
                <ul className="space-y-2">
                  {group.items.map((item) => (
                    <li key={item.id} className="flex items-center gap-1 rounded-2xl border border-white/10 bg-slate-950/50 pl-1 pr-1">
                      <label className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center">
                        <input type="checkbox" checked={false} onChange={() => toggle(item)} aria-label={`${item.name} erledigt`} className="h-5 w-5 accent-orange-400" />
                      </label>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm text-slate-100">{item.name}{item.qty_text ? <span className="text-slate-500"> · {item.qty_text}</span> : null}</div>
                        {item.reason && <div className="truncate text-xs text-slate-500">{item.reason}</div>}
                      </div>
                      <button type="button" onClick={() => remove.mutate(item.id)} aria-label={`${item.name} entfernen`} className={twMerge(iconBtn, "hover:bg-red-400/10 hover:text-red-400")}><Trash2 className="h-4 w-4" /></button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
      <StockTransfer shopping={shopping} pantry={pantry} pantryReady={pantryReady} />
      {done.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer text-sm text-slate-500 hover:text-slate-300">{done.length} erledigt</summary>
          <ul className="mt-2 space-y-1">
            {done.map((item) => (
              <li key={item.id} className="flex items-center gap-1 pl-1 text-sm text-slate-500">
                <label className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center">
                  <input type="checkbox" checked onChange={() => toggle(item)} aria-label={`${item.name} wieder öffnen`} className="h-5 w-5 accent-orange-400" />
                </label>
                <span className="flex-1 truncate line-through">{item.name}</span>
                {item.stocked && <span className="shrink-0 rounded-full bg-emerald-400/10 px-2 py-0.5 text-[11px] text-emerald-300">im Vorrat</span>}
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => window.confirm(`${done.length} erledigte Posten löschen?${done.some((i) => !i.stocked) ? " Nicht in den Vorrat übernommene gehen dabei verloren." : ""}`) && done.forEach((i) => remove.mutate(i.id))} className={twMerge(ghostBtn, "mt-2")}><Trash2 className="h-4 w-4" />Erledigte löschen</button>
        </details>
      )}
    </section>
  );
}

// Bring!-Signatur: Kategorie-Pills + Artikeltasten. Ein Tap legt den Artikel auf
// den Zettel; was schon drauf ist, zeigt den Haken und tippt nichts doppelt.
function CatalogBrowser({ shopping }) {
  const { save } = useShoppingMutations();
  const [active, setActive] = useState(CATEGORIES[0].key);
  const openKeys = new Set((shopping || []).filter((i) => !i.done).map((i) => matchKey(i.name)));
  const items = CATALOG.filter((it) => it.category === active);

  const tap = (it) => {
    const created = addShoppingItems(shopping, [{ name: it.name, category: it.category, source: "catalog" }]);
    if (created.length) save.mutate(created);
  };

  return (
    <section className={cardClass}>
      <SectionTitle icon={ShoppingBasket} title="Schnell hinzufügen" hint="Kategorie wählen, Artikel antippen — er kommt sofort auf den Zettel." />
      <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((c) => {
          const Icon = CATEGORY_ICONS[c.key];
          return (
            <button key={c.key} type="button" onClick={() => setActive(c.key)}
              className={twMerge("flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition",
                active === c.key ? "border-orange-400/60 bg-orange-400/10 text-orange-200" : "border-white/10 bg-white/5 text-slate-400 hover:text-slate-200")}>
              {Icon && <Icon className="h-4 w-4" />}{c.label}
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {items.map((it) => {
          const onList = openKeys.has(matchKey(it.name));
          return (
            <button key={it.name} type="button" disabled={onList} onClick={() => tap(it)}
              className={twMerge("flex min-h-[4.5rem] flex-col items-center justify-center gap-1 rounded-2xl border p-2 text-center transition",
                onList ? "border-orange-400/40 bg-orange-400/10" : "border-white/10 bg-slate-950/50 hover:border-white/25")}>
              {onList && <Check className="h-4 w-4 text-orange-300" />}
              <span className="break-words text-sm leading-tight text-slate-200">{it.name}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function ShoppingAdvice({ pantry, shopping }) {
  const settings = useSettings();
  const { data: receipts = [] } = useReceipts();
  const { data: deals } = useActiveDeals();
  const { save } = useShoppingMutations();
  const [ideas, setIdeas] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const run = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await suggestShopping({ pantry, receipts, deals, shopping, settings });
      if (!list.length) throw new Error("Keine Empfehlungen erhalten. Bitte noch einmal versuchen.");
      setIdeas(list);
    } catch (e) { setError(e); }
    finally { setLoading(false); }
  };
  const take = (idea) => {
    const created = addShoppingItems(shopping, [{ name: idea.name, category: idea.category, reason: idea.deal ? `${idea.reason} (Aktion: ${idea.deal})` : idea.reason, source: "ai" }]);
    if (created.length) save.mutate(created);
    setIdeas((list) => list.filter((i) => i !== idea));
  };

  return (
    <section className={cardClass}>
      <SectionTitle icon={Lightbulb} title="Einkaufsempfehlungen" hint="Die KI schaut auf Vorrat, letzte Einkäufe, dein Profil und eingelesene Aktionen." />
      <button type="button" onClick={run} disabled={loading} className={primaryBtn}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}{ideas ? "Neu vorschlagen" : "Was fehlt mir?"}
      </button>
      <div className="mt-3"><ErrorNote error={error} /></div>
      {ideas && (
        <ul className="mt-4 space-y-2">
          {ideas.map((idea, idx) => (
            <li key={idx} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/50 px-3 py-2">
              <div className="min-w-0 flex-1">
                <div className="text-sm text-slate-100">{idea.name} <span className="text-xs text-slate-500">· {categoryLabel(idea.category)}</span></div>
                {idea.reason && <div className="text-xs text-slate-400">{idea.reason}</div>}
                {idea.deal && <div className="text-xs text-orange-300">Aktion: {idea.deal}</div>}
              </div>
              <button type="button" onClick={() => take(idea)} className={ghostBtn}><Plus className="h-4 w-4" />Zettel</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PurchaseHistory() {
  const { data: receipts = [] } = useReceipts();
  const { remove } = useReceiptMutations();
  if (!receipts.length) return null;
  return (
    <section className={cardClass}>
      <SectionTitle icon={History} title="Letzte Einkäufe" />
      <ul className="space-y-2">
        {receipts.slice(0, 10).map((r) => (
          <li key={r.id} className="rounded-2xl border border-white/10 bg-slate-950/50 px-3 py-2">
            <details>
              <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm text-slate-200">
                <span>{shortDate(r.date)} {r.store || "Einkauf"} <span className="text-slate-500">· {(r.items || []).length} Posten</span></span>
                {r.total > 0 && <span className="tabular-nums text-slate-400">{eur(r.total)}</span>}
              </summary>
              <ul className="mt-2 space-y-0.5 text-xs text-slate-400">
                {(r.items || []).map((i, k) => <li key={k}>{i.name}{i.price != null ? ` · ${eur(i.price)}` : ""}</li>)}
              </ul>
              <button type="button" onClick={() => window.confirm("Diesen Einkauf aus dem Verlauf löschen? Der Vorrat bleibt unverändert.") && remove.mutate(r.id)} className="mt-2 min-h-10 text-xs text-slate-500 hover:text-red-400">Eintrag löschen (Vorrat bleibt)</button>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function ShoppingTab() {
  const { data: pantry = [], isLoading: pantryLoading } = usePantry();
  const { data: shopping = [], error: shoppingError } = useShopping();
  const { data: receipts = [] } = useReceipts();
  const [scanning, setScanning] = useState(false);

  return (
    <div className="space-y-5">
      {!AI_ENABLED ? null : scanning ? (
        <ReceiptScanner pantry={pantry} pantryReady={!pantryLoading} shopping={shopping} onClose={() => setScanning(false)} />
      ) : (
        <button type="button" onClick={() => setScanning(true)} className="flex w-full items-center gap-4 rounded-3xl border border-orange-400/30 bg-orange-400/5 p-5 text-left transition hover:bg-orange-400/10">
          <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-3 text-orange-300"><Receipt className="h-6 w-6" /></div>
          <div>
            <div className="font-semibold text-slate-100">Einkauf erfassen</div>
            <div className="text-sm text-slate-400">Kassenbon fotografieren oder eintippen — landet im Vorrat.</div>
          </div>
        </button>
      )}
      <ErrorNote error={shoppingError} />
      <ShoppingList shopping={shopping} pantry={pantry} pantryReady={!pantryLoading} receipts={receipts} />
      <CatalogBrowser shopping={shopping} />
      {AI_ENABLED && <ShoppingAdvice pantry={pantry} shopping={shopping} />}
      {AI_ENABLED && <DealsPanel />}
      <PurchaseHistory />
    </div>
  );
}
