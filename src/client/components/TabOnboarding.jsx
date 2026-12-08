import { useState } from "react";
import { Info, X } from "lucide-react";

// Pro-Tab-Kurzanleitung ("Was ist das? Wie nutz ich's?") — wird einmalig pro
// Tab angezeigt und in localStorage quittiert (fuel:onboard:<tabKey>).
const CONTENT = {
  dashboard: {
    title: "Übersicht",
    body: "Dein Tag auf einen Blick: Kalorien, Makros, Wasser, Mahlzeiten. Oben per Freitext schnell loggen.",
    action: { label: "Zum Log", tab: "log" },
  },
  "training-module": { title: "Modul", body: "Kurs-Inhalt — nur in Coach/Owner-Builds sichtbar." },
  fasting: { title: "Fasten", body: "Essensfenster tracken: Timer starten/stoppen. Optional — nur wenn du fastest." },
  log: {
    title: "Log — so geht's",
    body: "Mahlzeit eintragen: Freitext (KI schätzt die Makros), Barcode scannen, Teller-Foto oder Katalog-Treffer. Landet alles im Tages-Log.",
  },
  "log-dashboard": {
    title: "Tagesübersicht",
    body: "Dieselbe Log-Ansicht wie der Log-Tab, fest im Modus „Übersicht“. Tipp: Der Log-Tab kann beides — hier doppelt.",
  },
  "log-timeline": {
    title: "Tagesverlauf",
    body: "Dasselbe wie der Log-Tab, fest im Timeline-Modus. Tipp: Im Log-Tab oben umschalten.",
  },
  food: {
    title: "Lebensmittel",
    body: "Deine häufigen Gerichte mit Makros. Beim Loggen per Text wird zuerst hier gesucht — Treffer landen ohne KI-Call.",
  },
  pots: { title: "Töpfe", body: "Gekochtes Gericht anlegen und portionsweise essen loggen. Nur im Cloud-Build verfügbar." },
  kitchen: { title: "Küche", body: "Kassenbon scannen, Vorrat & Einkaufsliste. Nur im Cloud-Build verfügbar." },
  recipes: {
    title: "Rezepte",
    body: "Gericht aus Zutaten zusammenstellen → Makros summieren → als Katalog-Eintrag fürs schnelle Loggen speichern.",
  },
  catalog: {
    title: "Katalog",
    body: "Reiner Gerichte-Katalog ohne Verlauf — weitgehend identisch mit dem Lebensmittel-Tab.",
  },
  history: { title: "Historie", body: "Alle vergangenen Tage. Tippe einen Tag an, um ihn zu öffnen." },
  report: {
    title: "Ernährungsprotokoll",
    body: "7- oder 14-Tage-Report als PDF/Druck — z. B. für Abgaben oder Coach-Gespräche.",
  },
  supplements: {
    title: "Supplements",
    body: "Einmalig Produkt anlegen (Name + Dosis), dann täglich in der Routine abhaken. Die leere Ansicht führt dich durch die 3 Schritte.",
  },
  micros: {
    title: "Mikronährstoffe",
    body: "Vitamine & Mineralien der letzten Tage gegen DACH-Referenzwerte. Zeile antippen für Details.",
  },
  settings: { title: "Einstellungen", body: "Ziele, Profil, Frontdoor (Start-Ansicht), Backup, Push-Erinnerungen." },
  dev: { title: "Dev", body: "Dev-/Server-Tools — nur in lokalen Builds sichtbar." },
};

export default function TabOnboarding({ tabKey, onAction }) {
  const [seen, setSeen] = useState(() => {
    try { return localStorage.getItem(`fuel:onboard:${tabKey}`) === "1"; } catch { return false; }
  });
  const c = CONTENT[tabKey];
  if (!c || seen) return null;
  const dismiss = () => {
    try { localStorage.setItem(`fuel:onboard:${tabKey}`, "1"); } catch { /* ignore */ }
    setSeen(true);
  };
  return (
    <div className="mb-4 flex items-start gap-3 rounded-2xl border border-lime-300/25 bg-lime-300/5 p-4">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-lime-300" />
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold text-slate-100">{c.title}</div>
        <p className="mt-0.5 text-sm leading-relaxed text-slate-400">{c.body}</p>
        {c.action && (
          <button
            onClick={() => { dismiss(); onAction?.(c.action.tab); }}
            className="mt-2 rounded-full bg-lime-300 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-lime-200"
          >
            {c.action.label}
          </button>
        )}
      </div>
      <button
        aria-label="Hinweis schließen"
        onClick={dismiss}
        className="shrink-0 rounded-full p-1 text-slate-500 transition hover:bg-white/5 hover:text-slate-200"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
