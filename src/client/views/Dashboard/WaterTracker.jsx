import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postJson } from "@api";
import { Undo2, Waves } from "lucide-react";
import { CardHeader } from "../../components/ui.jsx";
import { useSettings } from "../../store.js";
import { formatMetric } from "../../../shared/utils/utils.js";

export const WATER_TRACKER_ID = "water-tracker";

export default function WaterTracker({ date, waterMl, onInteracted }) {
  const qc = useQueryClient();
  const { water_goal } = useSettings();
  const [amount, setAmount] = useState(250);
  const [lastDelta, setLastDelta] = useState(0);
  const [showCustom, setShowCustom] = useState(false);
  const [error, setError] = useState("");
  // „+250 ml“-Flug-Animation Richtung Water Card (Issue #89, Punkt 4).
  const [floatLabel, setFloatLabel] = useState(null);
  // Debounce gegen doppeltes Erfassen per schnellem Doppeltipp (Issue #92).
  const lastTapRef = useRef(0);
  const save = useMutation({
    mutationFn: (next) => postJson("/nutrition/log", { date, water_ml: next, water_delta: next - waterMl }),
    onSuccess: (result, next) => {
      qc.setQueryData(["nutrition", date], (old) => ({ ...old, date, water_ml: result?.data?.water_ml ?? next }));
      qc.invalidateQueries({ queryKey: ["nutrition", date] });
      qc.invalidateQueries({ queryKey: ["nutrition-history"] });
      qc.invalidateQueries({ queryKey: ["week-logs"] });
      qc.invalidateQueries({ queryKey: ["goal-streaks"] });
      setError("");
      // „letztes Glas vor X h“-Badge in der Water Card + Flug-Animation.
      if ((result?.data?.water_delta ?? next - waterMl) > 0) {
        try {
          localStorage.setItem(`fuel-last-water:${date}`, new Date().toISOString());
        } catch { /* privat mode */ }
        setFloatLabel(`+${next - waterMl} ml`);
        window.setTimeout(() => setFloatLabel(null), 1100);
      }
    },
    onError: () => setError("Wasser konnte nicht gespeichert werden."),
  });

  // Nie negativ: Mengen landen bei mindestens 0 ml.
  const apply = (delta) => {
    const now = Date.now();
    if (save.isPending || now - lastTapRef.current < 400) return; // Debounce
    lastTapRef.current = now;
    const next = Math.max(0, waterMl + delta);
    if (delta > 0) {
      setLastDelta(delta);
      onInteracted?.(); // Nudge-Cooldown (2 h) für die Water Card
    }
    save.mutate(next);
  };
  const undo = () => apply(-lastDelta);

  const pct = water_goal > 0 ? Math.min(100, Math.round((waterMl / water_goal) * 100)) : 0;

  return (
    <section id={WATER_TRACKER_ID} className="relative scroll-mt-6 overflow-hidden rounded-3xl border border-sky-400/20 bg-sky-400/5 p-4 transition sm:p-5 hover:border-sky-400/40" aria-label="Wasser erfassen">
      {floatLabel && (
        <span aria-hidden="true" className="fuel-float-up pointer-events-none absolute right-5 top-4 z-10 rounded-full bg-sky-400/20 px-3 py-1 text-sm font-semibold text-sky-200">
          {floatLabel}
        </span>
      )}
      <CardHeader icon={Waves} title="Wasser erfassen" accent="text-sky-300">
        <span className="text-sm text-sky-200">Ziel: {formatMetric(water_goal)} ml</span>
      </CardHeader>
      <div className="mb-3 h-1.5 w-full rounded-full bg-white/10" aria-hidden="true">
        <div className="h-1.5 rounded-full bg-sky-400 transition-all" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {[250, 500].map((ml) => (
          <button key={ml} type="button" disabled={save.isPending} onClick={() => apply(ml)}
            className="min-h-11 rounded-full bg-sky-500 px-4 py-2 font-medium text-white transition hover:bg-sky-400 active:scale-95 disabled:opacity-50">
            +{ml} ml
          </button>
        ))}
        <button type="button" disabled={save.isPending || lastDelta === 0 || waterMl === 0} onClick={undo}
          className="flex min-h-11 items-center gap-1.5 rounded-full border border-white/20 px-4 py-2 transition hover:border-white/40 active:scale-95 disabled:opacity-50">
          <Undo2 className="h-4 w-4" /> Rückgängig
        </button>
        <button type="button" onClick={() => setShowCustom((v) => !v)} aria-expanded={showCustom}
          className="min-h-11 rounded-full border border-sky-400/50 px-4 py-2 text-sky-200 transition hover:bg-sky-400/10">
          + Beliebig
        </button>
      </div>
      {showCustom && (
        <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(event) => {
          event.preventDefault();
          apply(Number(amount));
          setShowCustom(false);
        }}>
          <label className="text-sm">Andere Menge (ml)
            <input type="number" min="1" max="5000" step="1" required value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className="mt-1 block w-28 rounded-lg border border-white/20 bg-transparent px-3 py-2 text-base" />
          </label>
          <button type="submit" disabled={save.isPending} className="rounded-xl border border-sky-400/50 px-4 py-2 disabled:opacity-50">Hinzufügen</button>
        </form>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-red-300">{error}</p>}
    </section>
  );
}
