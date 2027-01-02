import { version as appVersion } from "../../package.json";
import { isCloudRuntime } from "./lib/cloudEnv.js";
import React from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import FrequentMeals from "./views/Frontdoor/FrequentMeals.jsx";
import { AI_ENABLED } from "./lib/aiAvailability.js";
import { Sparkles, Settings2, Zap, Camera } from "lucide-react";
import { twMerge } from "tailwind-merge";
import { motion, AnimatePresence } from "framer-motion";
import { RotateCcw } from "lucide-react";

import "./styles.css";
import { TAB_CONFIG } from "./routes.js";
import { createFuelQueryClient } from "./lib/queryClient.js";
import StorageStatus from "./components/StorageStatus.jsx";
import TabContent from "./components/TabContent.jsx";
import SoloShell from "./SoloShell.jsx";
import NutritionHeatmap from "./components/NutritionHeatmap.jsx";
import { IosInstallHint } from "./components/IosInstallHint.jsx";
import { InstallPromptHandler } from "./components/InstallPromptHandler.jsx";
import { useApp, useSettings } from "./store.js";
import FrontdoorChooser from "./views/Frontdoor/FrontdoorChooser.jsx";
import FrontdoorHost from "./views/Frontdoor/FrontdoorHost.jsx";
import { getFrontdoor } from "./views/Frontdoor/frontdoors.js";
import { useAppData } from "./hooks/useAppData.js";
import { sumCompleteMetric, formatMetric } from "../shared/utils/utils.js";
import { watchAuth, signIn, signOut, getUid, getRedirectFailure, redirectSettled } from "./lib/db.firestore.js";
import { fetchJson } from "@api";
import { captureNotificationIntentFromLocation } from "./lib/notification-intents.js";
import { calendarDay } from "./lib/calendarDay.js";
import { useFollowViennaToday } from "./hooks/useViennaToday.js";
import { useSupplementAction } from "./lib/useSupplementAction.js";
import { initAnalytics, track } from "./lib/analytics/posthog.js";
import { EVENTS } from "./lib/analytics/events.js";

// Frontdoor = wählbarer Schnelleinstieg (Tap Board / Shutter / Tagesfaden /
// Klassisch), siehe views/Frontdoor/.



const qc = createFuelQueryClient();

// Mini-App-Build (VITE_SOLO=…, siehe routes.js/SoloShell.jsx): schlanke Ein-Tab-Shell statt App.
const SOLO = import.meta.env.VITE_SOLO || "";

// Mini-Apps bleiben ohne Analytics; sie werden nicht still mitgetrackt.
if (typeof window !== "undefined" && !SOLO) {
  initAnalytics();
  track(EVENTS.app_opened);
}

function localToday() {
  return calendarDay();
}

function parseHashState() {
  const raw = window.location.hash.replace(/^#\/?/, "");
  if (!raw) return { tab: null, date: null };

  const [tab = null, rawDate = null] = raw.split("/");
  if (!tab) return { tab: null, date: null };

  if (!rawDate) return { tab, date: null };
  if (rawDate === "today") return { tab, date: localToday() };
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) return { tab, date: rawDate };

  return { tab, date: null };
}

function buildHashState(tab, date) {
  if (!tab) return "#";
  if (!date) return `#${tab}`;
  return `#${tab}/${date === localToday() ? "today" : date}`;
}

function applyHashToStore() {
  const { tab, date } = parseHashState();
  const isCloudNow = isCloudRuntime() || import.meta.env.VITE_APP_MODE === "client";
  const found = TAB_CONFIG.find((item) => item.key === tab);
  if (found && !(found.cloudHidden && isCloudNow) && !(found.cloudOnly && !isCloudNow)) {
    useApp.getState().setActiveTab(found.key);
  }
  if (date) useApp.getState().setActiveDate(date);
}

if (typeof window !== "undefined") applyHashToStore();

// Schnelleinstieg (Frontdoor) erscheint nur beim App-Start ohne Tab im URL-Hash.
// Wer mit #tab/… (z. B. #pots/today) startet bzw. neu lädt, bleibt in diesem Tab.
const STARTED_WITH_TAB = typeof window !== "undefined" && !!parseHashState().tab;

if (typeof window !== "undefined") {
  window.fuelDebug = {
    version: appVersion,
    getUid: () => getUid(),
    forceSync: () => qc.invalidateQueries(),
  };
}

function App() {
  const { activeTab, setActiveTab, activeDate, setActiveDate } = useApp();
  useFollowViennaToday();
  const [user, setUser] = React.useState(null);
  useSupplementAction(user, setActiveDate);
  const [loginError, setLoginError] = React.useState("");
  const [authReady, setAuthReady] = React.useState(false);
  const frontdoor = useSettings((s) => s.frontdoor);
  const frontdoorResolved = useApp((s) => s.frontdoorResolved);
  const [frontdoorOpen, setFrontdoorOpen] = React.useState(!STARTED_WITH_TAB);
  const [cameraOpen, setCameraOpen] = React.useState(false);
  const openCamera = () => {
    track(EVENTS.fuel_shortcut, { action: "open_shutter" });
    setCameraOpen(true);
  };
  const isCloud = isCloudRuntime();
  const isClientBuild = import.meta.env.VITE_APP_MODE === "client";
  const isCloudFrontend = isCloud || isClientBuild;

  const [localMode, setLocalMode] = React.useState(null); // "dev" | "prod" | null
  React.useEffect(() => {
    let cancelled = false;
    fetchJson("/coach/health").then(
      (health) => { if (!cancelled) setLocalMode(health?.server?.mode || null); },
      () => { if (!cancelled) setLocalMode(null); },
    );
    return () => { cancelled = true; };
  }, []);

  const [needRefresh, setNeedRefresh] = React.useState(false);
  React.useEffect(() => {
    const onUpdate = () => setNeedRefresh(true);
    window.addEventListener('sw-update-available', onUpdate);
    return () => window.removeEventListener('sw-update-available', onUpdate);
  }, []);
  const updateServiceWorker = () => {
    const waiting = window.__swRegistration?.waiting;
    if (!waiting) { window.location.reload(); return; }
    // Die neue Version wartet, bis sie hier freigegeben wird. Neu laden erst, wenn sie aktiv ist
    // (sonst käme noch die alte Shell); nach 3 s sicherheitshalber trotzdem.
    navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true });
    waiting.postMessage({ type: 'SKIP_WAITING' });
    setTimeout(() => window.location.reload(), 3000);
  };

  const previousUid = React.useRef(null);

  // The update button is rendered in the header when needRefresh is true.
  React.useEffect(() => {
    return watchAuth((u) => {
      if (previousUid.current !== (u?.uid || null)) {
        useApp.getState().setFrontdoorResolved(false);
        qc.clear();
        previousUid.current = u?.uid || null;
      }
      setUser(u);
      setAuthReady(true);
      if (u) {
        useSettings.getState().hydrateFromCloud();
      } else {
        useApp.getState().setFrontdoorResolved(false);
      }
    });
  }, []);
  React.useEffect(() => {
    let live = true;
    redirectSettled.then(() => {
      if (!live) return;
      const failure = getRedirectFailure();
      if (failure) setLoginError(failure.message || "Google-Anmeldung fehlgeschlagen.");
    });
    return () => { live = false; };
  }, []);

  const handleCloudSignIn = async () => {
    setLoginError("");
    try {
      await signIn();
    } catch (error) {
      setLoginError(error?.message || "Anmeldung fehlgeschlagen.");
    }
  };

  // URL Hashing for Tab + Datum
  React.useEffect(() => {
    const intent = captureNotificationIntentFromLocation();
    if (intent?.tab) { setFrontdoorOpen(false); setActiveTab(intent.tab); }
    if (intent?.date) setActiveDate(intent.date);

    const handleHashChange = () => {
      const { tab: hashTab, date } = parseHashState();
      const isCloudNow = isCloudRuntime() || import.meta.env.VITE_APP_MODE === "client";
      const tab = TAB_CONFIG.find((t) => t.key === hashTab);
      if (tab && !(tab.cloudHidden && isCloudNow) && !(tab.cloudOnly && !isCloudNow)) {
        setCameraOpen(false);
        setFrontdoorOpen(false);
        setActiveTab(hashTab);
      }
      if (date) {
        setActiveDate(date);
      }
    };

    // Initial check
    handleHashChange();

    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, [setActiveDate, setActiveTab]);

  // Solange der Schnelleinstieg (bzw. Login/Laden davor) offen ist, keinen Tab in den
  // Hash schreiben — sonst würde ein Reload den Schnelleinstieg überspringen.
  const hashSyncEnabled = !frontdoorOpen
    || (authReady && (!isCloudFrontend || (!!user && frontdoorResolved)) && !getFrontdoor(frontdoor)?.View);
  React.useEffect(() => {
    if (activeTab && hashSyncEnabled) {
      const nextHash = buildHashState(activeTab, activeDate);
      if (window.location.hash !== nextHash) {
        window.location.hash = nextHash;
      }
    }
  }, [activeDate, activeTab, hashSyncEnabled]);

  const { nutrition, sup, suppCatalog, suppLog, journal, macroTrend, nutritionError, reloadNutrition } = useAppData(activeDate);

  const meals = nutrition?.meals || [];
  const totalKcal = sumCompleteMetric(meals, "kcal");
  const totalProtein = sumCompleteMetric(meals, "protein");
  const totalCarbs = sumCompleteMetric(meals, "carbs");
  const totalFat = sumCompleteMetric(meals, "fat");

  const visibleTabs = TAB_CONFIG.filter((t) => !t.localOnly || localMode !== null).filter((t) => !(t.cloudHidden && isCloudFrontend)).filter((t) => !(t.cloudOnly && !isCloudFrontend));
  // Setup-Tab (2026-09-06, User-Vorgabe): nicht als gleichwertige Pill in der
  // Haupt-Nav, sondern dezentes Zahnrad oben im Header. Aus der Pill-Leiste
  // herausgefiltert, separat als Icon-Button gerendert.
  const settingsTab = visibleTabs.find((t) => t.key === "settings");
  const navTabs = visibleTabs.filter((t) => t.key !== "settings");
  React.useEffect(() => {
    const tab = TAB_CONFIG.find((t) => t.key === activeTab);
    document.title = tab?.label ? `${tab.label} · Ernährungstrainer` : "Ernährungstrainer";
  }, [activeTab]);

  const tabCtx = { openCamera, nutrition, sup, suppCatalog, suppLog, journal, macroTrend, nutritionError, reloadNutrition, activeDate, setActiveDate, setActiveTab };

  // Der Schnelleinstieg wird erst entschieden, wenn die Settings-Quelle
  // feststeht — in der Cloud also nach Login und aufgelöstem Geräte-Eintrag
  // (hydrateFromCloud), sonst würde der Chooser kurz erscheinen und die
  // bereits gewählte Frontdoor überschreiben bzw. ein bekanntes Gerät neu fragen.
  const frontdoorReady = authReady && (!isCloudFrontend || (!!user && frontdoorResolved));
  const frontdoorEntry = getFrontdoor(frontdoor);
  const waitingForStart = frontdoorOpen && (!authReady || (isCloudFrontend && user && !frontdoorResolved));
  const startTracked = React.useRef(false);
  React.useEffect(() => {
    if (startTracked.current || waitingForStart || !frontdoorReady) return;
    startTracked.current = true;
    track(EVENTS.fuel_start_view, { view: !frontdoorOpen ? "direct" : frontdoorEntry?.key || "chooser" });
  }, [waitingForStart, frontdoorReady, frontdoorOpen, frontdoorEntry]);

  const openApp = (tab) => {
    setCameraOpen(false);
    if (tab) setActiveTab(tab);
    setFrontdoorOpen(false);
  };

  if (waitingForStart) {
    return <div role="status" className="grid min-h-screen place-items-center text-orange-200">Ernährungstrainer lädt …</div>;
  }
  if (frontdoorReady && frontdoorOpen && !frontdoor && !cameraOpen) {
    return (
      <FrontdoorChooser />
    );
  }

  if (cameraOpen || (frontdoorReady && frontdoorOpen && frontdoorEntry?.View)) {
    return (
      <>
        <InstallPromptHandler />
        <FrontdoorHost
          frontdoorKey={cameraOpen ? "shutter" : frontdoor}
          selectedDate={cameraOpen ? activeDate : undefined}
          userName={user?.displayName?.split(" ")[0] || ""}
          onEnterApp={() => openApp()}
          onOpenApp={openApp}
        />
      </>
    );
  }

  return (
    <>
      <InstallPromptHandler />
      <IosInstallHint />
      <div className="min-h-screen text-slate-100">
        <div className="mx-auto w-full max-w-[1800px] px-4 py-6 lg:px-8">
        <header className="mb-6 grid gap-4 rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow backdrop-blur">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <p className="inline-flex items-center gap-2 rounded-full border border-orange-400/30 bg-orange-400/10 px-3 py-1 text-xs uppercase tracking-[0.25em] text-orange-200">
                  <Sparkles className="h-3.5 w-3.5" />
                  VitalOS · Fuel
                </p>
                {needRefresh && (
                  <button
                    onClick={() => updateServiceWorker(true)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-[10px] uppercase tracking-[0.25em] text-amber-200 hover:border-amber-400/60 hover:bg-amber-400/20 transition"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Update
                  </button>
                )}
                {isCloud && (
                  user ? (
                    <button onClick={signOut} className="text-[10px] text-slate-500 hover:text-white uppercase tracking-widest">
                      Logout ({user.displayName?.split(" ")[0]})
                    </button>
                  ) : (
                    <button onClick={handleCloudSignIn} className="text-[10px] text-orange-400 hover:text-orange-300 font-bold uppercase tracking-widest">
                      Cloud Login
                    </button>
                  )
                )}
                {AI_ENABLED && (
                  <button type="button" onClick={openCamera} title="Shutter" aria-label="Shutter öffnen"
                    className="ml-auto rounded-full bg-orange-400/10 p-2.5 text-orange-300 hover:bg-orange-400/20">
                    <Camera className="h-5 w-5" />
                  </button>
                )}
                {frontdoorEntry?.View && frontdoor !== "shutter" && (
                  <button
                    onClick={() => setFrontdoorOpen(true)}
                    title={`Schnelleinstieg: ${frontdoorEntry.label}`}
                    aria-label={`Schnelleinstieg: ${frontdoorEntry.label}`}
                    className="inline-flex items-center rounded-full p-1.5 text-slate-500 transition hover:bg-white/10 hover:text-white"
                  >
                    <Zap className="h-4 w-4" />
                  </button>
                )}
                {settingsTab && (
                  <button
                    onClick={() => setActiveTab("settings")}
                    title={settingsTab.label}
                    aria-label={settingsTab.label}
                    aria-pressed={activeTab === "settings"}
                    className={twMerge(
                      "inline-flex items-center rounded-full p-1.5 transition",
                      activeTab === "settings"
                        ? "text-orange-300"
                        : "text-slate-500 hover:text-white hover:bg-white/10",
                    )}
                  >
                    <Settings2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              {loginError && <p role="alert" className="mb-2 max-w-xl text-sm text-rose-300">{loginError}</p>}
              <h1 className="text-[clamp(1.4rem,7vw,3rem)] font-semibold tracking-tight">Ernährungstrainer</h1>
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-4 text-right">
              <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Tagessumme</div>
              <div className="mt-2 text-3xl font-semibold text-orange-300">{formatMetric(totalKcal)} kcal</div>
              <div className="mt-1 flex justify-end gap-3 text-sm text-slate-400">
                <span><span className="text-emerald-300">{formatMetric(totalProtein)}</span> P</span>
                <span><span className="text-sky-300">{formatMetric(totalCarbs)}</span> K</span>
                <span><span className="text-violet-300">{formatMetric(totalFat)}</span> F</span>
              </div>
            </div>
          </div>

          <NutritionHeatmap selectedDate={activeDate} onSelectDate={setActiveDate} />
          {(!isCloudFrontend || user) && <FrequentMeals key={activeDate} date={activeDate} />}

          <nav className="flex flex-wrap gap-2">
            {navTabs
              .map(({ key, label, Icon, localOnly }) => (
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={twMerge(
                    "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition",
                    activeTab === key
                      ? "border-orange-400/40 bg-orange-400 text-slate-950"
                      : "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10",
                    localOnly && localMode === "prod" && "ring-1 ring-emerald-400/40",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {localOnly ? (localMode === "prod" ? "Prod" : "Dev") : label}
                </motion.button>
              ))}
          </nav>
        </header>

        <main>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15, ease: "easeInOut" }}
            >
              <TabContent activeTab={activeTab} ctx={tabCtx} />
            </motion.div>
          </AnimatePresence>
        </main>
        <footer className="mt-10 border-t border-white/10 px-2 py-6 text-center text-sm text-slate-400">
          <blockquote>„Krankheit hat viele Väter, aber die Mutter ist immer die Ernährung.“</blockquote>
          <p className="mt-1">Hippokrates zugeschrieben</p>
          <p className="mt-4 text-xs tabular-nums">VitalOS Fuel · {appVersion}</p>
        </footer>
        </div>
      </div>
    </>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <QueryClientProvider client={qc}>
      <StorageStatus />
      {SOLO ? <SoloShell /> : <App />}
    </QueryClientProvider>
  </React.StrictMode>,
);
