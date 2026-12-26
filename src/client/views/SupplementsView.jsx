import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import { de } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Pill, Plus } from "lucide-react";
import WeeklyTracker from "./Supplements/WeeklyTracker.jsx";
import DailyChecklist from "./Supplements/DailyChecklist.jsx";
import QuickLog from "./Supplements/QuickLog.jsx";
import SupplementLogger from "./Supplements/SupplementLogger.jsx";
import TodayStack from "./Supplements/TodayStack.jsx";
import StatsCard from "./Supplements/StatsCard.jsx";
import CatalogCard from "./Supplements/CatalogCard.jsx";
import SupplementEditor from "./Supplements/SupplementEditor.jsx";
import { routineProgress, isDueToday } from "./Supplements/utils.js";
import { useQueryClient } from "@tanstack/react-query";

import ReminderSettings from "./Supplements/ReminderSettings.jsx";
const TABS = [["week", "Wochentracker"], ["log", "Einnahmen"], ["catalog", "Katalog"], ["insights", "Auswertung"], ...(import.meta.env.VITE_SOLO === "supplements" ? [["reminders", "Erinnerungen"]] : [])];
const MICROS_DRILLDOWN_KEY = "fuel:micros-entry-focus";

export default function SupplementsView({ date, sup, catalog = [], suppLog, onDateChange }) {
  const [tab, setTab] = useState("routine");
  const [adding, setAdding] = useState(false);
  const [focusIntakeId, setFocusIntakeId] = useState(null);
  const qc = useQueryClient();
  const stats = sup?.stats || [];
  const intakes = suppLog?.intakes || [];
  const progress = routineProgress(catalog, intakes, date);

  useEffect(() => {
    let target;
    try { target = JSON.parse(sessionStorage.getItem(MICROS_DRILLDOWN_KEY) || "null"); } catch { return; }
    if (target?.kind !== "supplement" || target.date !== date || !target.entryId) return;
    sessionStorage.removeItem(MICROS_DRILLDOWN_KEY);
    setFocusIntakeId(target.entryId);
    setTab("log");
  }, [date]);

  return (
    <section className="space-y-3">
      <header className="rounded-2xl border border-white/10 bg-slate-950/60 p-3">
        <div className="flex min-w-0 items-center gap-2">
          <Pill className="h-5 w-5 shrink-0 text-lime-300" />
          <h2 className="text-lg font-semibold">Supplements</h2>
          <div className="ml-auto flex items-center gap-1">
            <button type="button" aria-label="Voriger Tag" onClick={() => onDateChange?.(format(new Date(new Date(`${date}T12:00:00`).getTime() - 86400000), "yyyy-MM-dd"))} className="rounded-lg p-2 hover:bg-white/10"><ChevronLeft className="h-4 w-4" /></button>
            <time dateTime={date} className="whitespace-nowrap text-xs text-slate-300">{format(parseISO(date), "EEE, d. MMM", { locale: de })}</time>
            <button type="button" aria-label="Nächster Tag" onClick={() => onDateChange?.(format(new Date(new Date(`${date}T12:00:00`).getTime() + 86400000), "yyyy-MM-dd"))} className="rounded-lg p-2 hover:bg-white/10"><ChevronRight className="h-4 w-4" /></button>
          </div>
          <button onClick={() => setAdding(true)} aria-label="Supplement hinzufügen" className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-lime-300 px-3 py-2 text-sm font-semibold text-slate-950 hover:bg-lime-200"><Plus className="h-4 w-4" /><span className="hidden min-[440px]:inline">Supplement</span></button>
        </div>
        <div className="mt-2 flex items-center gap-3">
          <span className="shrink-0 text-xs font-medium text-slate-200">{progress.completed}/{progress.due.length} erledigt</span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="Tagesstand" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent}><div className="h-full rounded-full bg-lime-300 transition-all" style={{ width: `${progress.percent}%` }} /></div>
        </div>
      </header>
      <nav aria-label="Supplement-Bereiche" style={{ scrollbarWidth: "none" }} className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
        {TABS.map(([key, label]) => <button key={key} aria-current={tab === key ? "page" : undefined} onClick={() => setTab(key)} className={`shrink-0 rounded-xl px-3 py-2.5 text-xs font-medium transition ${tab === key ? "bg-lime-300 text-slate-950" : "border border-white/10 bg-slate-950/50 text-slate-400 hover:bg-white/5 hover:text-white"}`}>{label}</button>)}
      </nav>
      <DailyChecklist date={date} catalog={catalog} intakes={intakes} />
      {!catalog.length && (
        <div className="rounded-3xl border border-dashed border-lime-300/30 p-6 text-center">
          <Pill className="mx-auto mb-3 h-8 w-8 text-lime-300" />
          <h3 className="text-lg font-semibold">Dein persönlicher Supplement-Plan</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">Fang in drei Schritten an — Name und Dosis reichen völlig:</p>
          <ol className="mx-auto my-5 grid max-w-lg gap-2 text-left sm:grid-cols-3">
            {[
              ["1", "Produkt anlegen", "Name + Dosis, z. B. „Magnesium 400 mg“"],
              ["2", "Wann nimmst du es?", "Tageszeit wählen — Rhythmus ist optional"],
              ["3", "Täglich abhaken", "Erscheint dann in deiner Tagesroutine"],
            ].map(([n, t, d]) => (
              <li key={n} className="rounded-2xl bg-slate-950/40 p-3">
                <span className="mb-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-lime-300 text-xs font-bold text-slate-950">{n}</span>
                <div className="text-sm font-semibold text-slate-100">{t}</div>
                <div className="mt-0.5 text-xs text-slate-400">{d}</div>
              </li>
            ))}
          </ol>
          <button onClick={() => setAdding(true)} className="rounded-full bg-lime-300 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-lime-200">Erstes Supplement anlegen</button>
        </div>
      )}
      {tab === "week" && <WeeklyTracker key={date} date={date} catalog={catalog} onDateChange={onDateChange} />}
      {tab === "log" && <div className="space-y-5"><QuickLog date={date} catalog={catalog} stats={stats} /><div className="grid items-start gap-5 lg:grid-cols-2"><SupplementLogger key={date} date={date} catalog={catalog} intakes={intakes} /><TodayStack date={date} intakes={intakes} focusIntakeId={focusIntakeId} /></div></div>}
      {tab === "catalog" && <CatalogCard catalog={catalog} />}
      {tab === "insights" && <StatsCard stats={stats} />}
      {tab === "reminders" && <ReminderSettings />}
      {adding && <SupplementEditor onClose={() => setAdding(false)} onSaved={() => { setAdding(false); qc.invalidateQueries({ queryKey: ["supp-catalog"] }); }} />}
    </section>
  );
}
