import { useState } from "react";
import { CookingPot, Plus, RotateCcw } from "lucide-react";
import { usePots, usePotActions, potErrorMessage } from "../../hooks/usePots.js";
import { isFinished, recentDishes, cookAgainInput } from "../../lib/potsLogic.js";
import { todayISO } from "../../lib/db/firestore/utils.js";
import PotCard from "./PotCard.jsx";
import PotForm from "./PotForm.jsx";

// Töpfe — was man gekocht hat, als Gericht angelegt; je Tag wird festgehalten, wie viel vom Topf gegessen ist.
// Jeder Tagesanteil landet als Mahlzeit (skalierte Makros/Mikros) im Tages-Log.
// Schnellwahl: die zuletzt gekochten Gerichte mit einem Tap nochmal kochen (100 %), optional gleich ganz gegessen.
function QuickAgain({ pots, onCook }) {
  const [busy, setBusy] = useState(null);
  const dishes = recentDishes(pots, 3);
  if (dishes.length === 0) return null;
  const run = async (pot, first) => {
    setBusy(`${pot.id}:${first}`);
    try { await onCook(cookAgainInput(pot, 100, todayISO()), first); } catch { /* Fehlerbanner kommt aus usePotActions */ } finally { setBusy(null); }
  };
  return (
    <div className="rounded-2xl border border-orange-400/20 bg-orange-400/5 p-3">
      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-orange-200"><RotateCcw className="h-3.5 w-3.5" /> Nochmal kochen · heute</div>
      <div className="space-y-2">
        {dishes.map((pot) => (
          <div key={pot.id} className="flex flex-wrap items-center justify-between gap-2">
            <span className="min-w-0 truncate text-sm font-medium text-slate-100">{pot.name}</span>
            <span className="flex shrink-0 gap-1.5">
              <button type="button" disabled={!!busy} onClick={() => run(pot, 0)}
                className="min-h-9 rounded-lg border border-white/10 px-2.5 py-1.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10 disabled:opacity-50">
                {busy === `${pot.id}:0` ? "…" : "Kochen"}
              </button>
              <button type="button" disabled={!!busy} onClick={() => run(pot, 1)}
                className="min-h-9 rounded-lg bg-orange-400 px-2.5 py-1.5 text-sm font-semibold text-slate-950 transition hover:bg-orange-300 disabled:opacity-50">
                {busy === `${pot.id}:1` ? "…" : "Kochen + alles gegessen"}
              </button>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function PotsView() {
  const { data: pots = [], isLoading, error: loadError } = usePots();
  const { setDay, createPot, updatePot, removePot, error } = usePotActions();
  const cookAgain = (input, first = 0) => createPot(input, first);
  const [showForm, setShowForm] = useState(false);

  const active = pots.filter((p) => !isFinished(p));
  const done = pots.filter(isFinished);

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <CookingPot className="h-5 w-5 text-orange-300" />
            <h2 className="text-xl font-semibold">Töpfe</h2>
          </div>
          <p className="mt-1 text-sm text-slate-400">Einmal gekocht, mehrere Tage gegessen: Tagesanteile wandern als Mahlzeit ins Log.</p>
        </div>
        {!showForm && (
          <button type="button" onClick={() => setShowForm(true)}
            className="flex shrink-0 items-center gap-1.5 rounded-xl bg-orange-400 px-3 py-2 text-sm font-semibold text-slate-950 transition hover:bg-orange-300">
            <Plus className="h-4 w-4" /> Neuer Topf
          </button>
        )}
      </div>

      {showForm && (
        <PotForm onCancel={() => setShowForm(false)}
          onSubmit={async (input, first) => { await createPot(input, first); setShowForm(false); }} />
      )}

      {!showForm && !isLoading && <QuickAgain pots={pots} onCook={cookAgain} />}

      {(error || loadError) && <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-sm text-rose-200">{error || potErrorMessage(loadError)}</p>}
      {isLoading && <div className="py-10 text-center text-sm text-slate-500 animate-pulse">Laden…</div>}

      {!isLoading && pots.length === 0 && !showForm && (
        <div className="rounded-3xl border border-dashed border-white/10 px-6 py-12 text-center text-sm text-slate-500">
          Noch kein Topf angelegt. Leg das Gericht an, das du gekocht hast — danach trägst du je Tag ein, wie viel davon weg ist.
        </div>
      )}

      {active.map((pot) => <PotCard key={pot.id} pot={pot} onSetDay={setDay} onUpdate={updatePot} onDelete={removePot} onCookAgain={cookAgain} />)}

      {done.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer select-none text-sm text-slate-500 hover:text-slate-300">Aufgegessen ({done.length})</summary>
          <div className="mt-3 space-y-4">
            {done.map((pot) => <PotCard key={pot.id} pot={pot} onSetDay={setDay} onUpdate={updatePot} onDelete={removePot} onCookAgain={cookAgain} />)}
          </div>
        </details>
      )}
    </div>
  );
}
