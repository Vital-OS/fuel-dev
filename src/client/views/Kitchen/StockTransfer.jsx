import { useEffect, useState } from "react";
import { Loader2, PackageCheck } from "lucide-react";
import { useIsMutating } from "@tanstack/react-query";
import { useCommitPurchase } from "../../hooks/useKitchen.js";
import { planStockTransfer, shoppingToReview } from "../../lib/kitchenLogic.js";
import { primaryBtn, ghostBtn, ItemReview, ErrorNote } from "./shared.jsx";

// Erledigte Zettel-Posten (abgehakt, aber nicht per Bon im Vorrat gelandet) in einem Rutsch in den Vorrat übernehmen:
// Menge aus der Zettel-Angabe vorbelegt, alles editierbar, Merge mit vorhandenen Posten, danach als übernommen markiert.
export default function StockTransfer({ shopping, pantry, pantryReady }) {
  const commit = useCommitPurchase();
  const writing = useIsMutating({ mutationKey: ["kitchen", "write"] });
  const pending = shoppingToReview(shopping);
  const [items, setItems] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(0);
  useEffect(() => {
    if (!saved) return;
    const timeout = setTimeout(() => setSaved(0), 5000);
    return () => clearTimeout(timeout);
  }, [saved]);
  if (!pending.length && !items && !saved) return null;

  const selected = items?.filter(i => i.sel).length || 0;
  const confirm = async () => {
    if (saving || writing || !pantryReady) return;
    setSaving(true);
    setError(null);
    try {
      await commit(planStockTransfer(shopping, pantry, items));
      setSaved(selected);
      setItems(null);
    } catch (e) { setError(e); }
    finally { setSaving(false); }
  };

  if (!items) {
    return (
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/20 bg-emerald-400/5 px-3 py-2">
        <span role="status" className="text-sm text-emerald-100">
          {saved > 0 && `${saved} in den Vorrat übernommen. `}
          {pending.length > 0 && `${pending.length} abgehakt, noch zu prüfen`}
        </span>
        {pending.length > 0 && (
          <button type="button" disabled={!pantryReady || !!writing} onClick={() => { setSaved(0); setError(null); setItems(pending); }} className={primaryBtn}>
            <PackageCheck className="h-4 w-4" />In den Vorrat
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="mt-4 space-y-3 rounded-2xl border border-emerald-400/20 bg-emerald-400/5 p-3">
      <p className="text-xs text-slate-400">Menge und Ablaufdatum prüfen. Abgewählte Posten bleiben für später verfügbar.</p>
      <fieldset disabled={saving} className="min-w-0"><ItemReview items={items} onChange={setItems} /></fieldset>
      <ErrorNote error={error} />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={confirm} disabled={!selected || saving || !!writing || !pantryReady} className={primaryBtn}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}{selected} in den Vorrat übernehmen
        </button>
        <button type="button" onClick={() => setItems(null)} disabled={saving} className={ghostBtn}>Später</button>
      </div>
    </div>
  );
}
