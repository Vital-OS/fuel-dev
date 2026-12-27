import { useState, useEffect, useRef, useCallback } from "react";
import { Compass, Loader2, History, BookmarkCheck } from "lucide-react";
import * as db from "../../lib/db.firestore.js";
import {
  FRAME_FIELDS as FIELDS,
  FRAME_REMIND_DAYS,
  changedKeys,
  frameStatus,
  hasAnswers,
  pickAnswers,
  snapshotMs,
} from "../../lib/fuelFrameLogic.js";

// FuelFrameMap — echte Frame Map nach AlphaOS-Vorbild (~/aos/game/gas-frame-map):
// 5 feste Reflexionsfragen, aber nur die Domain "Fuel" statt aller vier
// (Body/Being/Balance/Business) — sonst explodiert dem Klienten der Kopf.
// KEINE Profil-Felder hier (die gehören zu FuelProfile.jsx) — Frame ist
// kein Ersatzname für Profil, sondern ein eigenständiges Reflexions-Tool.
//
// Zwei Ebenen (Konzept: docs/FUEL-FRAME.md):
// - Entwurf: users/{uid}/meta/fuelFrame, wird beim Tippen (entprellt) gesichert.
// - Verlauf: „Stand festhalten“ legt einen unveränderlichen Eintrag unter
//   users/{uid}/fuel_frames/{id} an. Der Coach liest beides.
// Bewusst direkt gegen Firestore, losgelöst vom Settings-Store/Sync-System.

const SAVE_DELAY_MS = 800;
const inputCls = "w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-slate-100";
const labelCls = "text-xs uppercase tracking-[0.18em] text-slate-500 mb-1 block";
const btnCls = "inline-flex items-center gap-1.5 rounded-2xl border border-amber-300/30 bg-amber-300/10 px-4 py-2 text-sm text-amber-200 disabled:opacity-40";

const fmtDate = (ms) => (ms == null ? "?" : new Date(ms).toLocaleDateString("de-AT", { day: "2-digit", month: "2-digit", year: "numeric" }));

function StatusHint({ status }) {
  const text = {
    empty: "Nimm dir fünf Minuten: Beantworte die Fragen und halte deinen Stand fest.",
    unsaved: "Dein aktueller Stand ist noch nicht im Verlauf festgehalten.",
    due: `Dein letzter Frame ist ${status.daysSince} Tage her (Erinnerung ab ${FRAME_REMIND_DAYS}). Zeit für einen neuen Stand.`,
    current: `Zuletzt festgehalten am ${fmtDate(status.lastMs)}.`,
  }[status.state];
  const tone = status.state === "due" ? "text-amber-300" : "text-slate-400";
  return <p className={`text-sm mb-3 ${tone}`}>{text}</p>;
}

export default function FuelFrameMap({ sectionCls }) {
  const [answers, setAnswers] = useState({});
  const [snapshots, setSnapshots] = useState([]);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [openId, setOpenId] = useState(null);
  const timer = useRef(null);
  const latest = useRef({});
  const persistRef = useRef(() => {});

  const loadSnapshots = useCallback(async () => {
    try { setSnapshots(await db.listFuelFrameSnapshots()); } catch (e) { console.error("FuelFrameMap history failed:", e); }
  }, []);

  useEffect(() => {
    if (!db.getUidOrNull?.()) { setLoaded(true); return undefined; }
    let alive = true;
    Promise.all([db.getFuelFrame().catch(() => null), db.listFuelFrameSnapshots().catch(() => [])])
      .then(([draft, history]) => {
        if (!alive) return;
        if (draft) { const a = pickAnswers(draft); setAnswers(a); latest.current = a; }
        setSnapshots(history);
        setLoaded(true);
      });
    return () => {
      alive = false;
      // Ausstehenden Entwurf beim Verlassen noch sichern, statt ihn zu verlieren.
      if (timer.current) { clearTimeout(timer.current); timer.current = null; persistRef.current(); }
    };
  }, []);

  const persistDraft = useCallback(async () => {
    if (!db.getUidOrNull?.()) return;
    setSaving(true);
    try {
      await db.saveFuelFrame(latest.current);
    } catch (e) {
      console.error("FuelFrameMap save failed:", e);
    } finally {
      setSaving(false);
    }
  }, []);

  persistRef.current = persistDraft;

  function handleChange(key, value) {
    const next = { ...answers, [key]: value };
    setAnswers(next);
    latest.current = next;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { timer.current = null; persistDraft(); }, SAVE_DELAY_MS);
  }

  async function handleSnapshot() {
    clearTimeout(timer.current);
    timer.current = null;
    setSaving(true);
    try {
      await db.saveFuelFrame(latest.current);
      await db.saveFuelFrameSnapshot(latest.current);
      await loadSnapshots();
    } catch (e) {
      console.error("FuelFrameMap snapshot failed:", e);
    } finally {
      setSaving(false);
    }
  }

  if (!loaded) return null;

  const status = frameStatus({ snapshots, draft: answers });
  const canSnapshot = hasAnswers(answers) && status.state !== "current";

  return (
    <section className={sectionCls}>
      <div className="flex items-center gap-2 mb-1">
        <Compass className="h-5 w-5 text-amber-300" />
        <h2 className="text-lg font-semibold">Fuel Frame</h2>
        {saving && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-500" />}
      </div>
      <StatusHint status={status} />
      <div className="grid gap-3">
        {FIELDS.map(({ key, label }) => (
          <div key={key}>
            <label className={labelCls}>{label}</label>
            <textarea
              rows={2}
              value={answers[key] || ""}
              onChange={(e) => handleChange(key, e.target.value)}
              className={inputCls}
            />
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" className={btnCls} disabled={!canSnapshot || saving} onClick={handleSnapshot}>
          <BookmarkCheck className="h-4 w-4" /> Stand festhalten
        </button>
        {snapshots.length > 0 && (
          <button type="button" className="inline-flex items-center gap-1.5 text-sm text-slate-400" onClick={() => setShowHistory((v) => !v)}>
            <History className="h-4 w-4" /> Verlauf ({snapshots.length})
          </button>
        )}
      </div>
      {showHistory && (
        <ul className="mt-3 grid gap-2">
          {snapshots.map((snap, i) => {
            const prev = snapshots[i + 1];
            const changed = prev ? changedKeys(prev.answers, snap.answers).length : null;
            const open = openId === snap.id;
            return (
              <li key={snap.id} className="rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-3">
                <button type="button" className="flex w-full items-center justify-between text-left text-sm text-slate-200" onClick={() => setOpenId(open ? null : snap.id)}>
                  <span>{fmtDate(snapshotMs(snap))}</span>
                  <span className="text-xs text-slate-500">{changed == null ? "erster Stand" : `${changed} von ${FIELDS.length} Antworten geändert`}</span>
                </button>
                {open && (
                  <dl className="mt-2 grid gap-2">
                    {FIELDS.map(({ key, label }) => (
                      <div key={key}>
                        <dt className={labelCls}>{label}</dt>
                        <dd className="text-sm text-slate-300 whitespace-pre-wrap">{snap.answers?.[key] || "—"}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
