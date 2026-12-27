import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  RefreshCw, DownloadCloud, Server, Database, CircleCheck, CircleX, CircleDashed,
  Smartphone, ListTree, ScrollText, Copy, TriangleAlert,
} from "lucide-react";
import { fetchJson, postJson } from "@api";

const sectionCls = "rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur grid gap-3 content-start";
const btnCls = "flex flex-1 items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm transition disabled:opacity-40";

function timeAgo(iso) {
  if (!iso) return "nie";
  const sec = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (sec < 60) return `vor ${sec}s`;
  if (sec < 3600) return `vor ${Math.round(sec / 60)}min`;
  if (sec < 86400) return `vor ${Math.round(sec / 3600)}h`;
  return `vor ${Math.round(sec / 86400)}d`;
}

function StatusDot({ ok }) {
  if (ok === null || ok === undefined) return <CircleDashed className="h-4 w-4 shrink-0 text-slate-500" />;
  return ok ? <CircleCheck className="h-4 w-4 shrink-0 text-emerald-400" /> : <CircleX className="h-4 w-4 shrink-0 text-red-400" />;
}

function Row({ label, value, ok }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3">
      <span className="flex items-center gap-2 text-sm text-slate-400">
        {ok !== undefined && <StatusDot ok={ok} />}
        {label}
      </span>
      <span className="break-all text-right font-mono text-xs text-slate-200">{value}</span>
    </div>
  );
}

function Title({ icon: Icon, color, children }) {
  return (
    <div className="mb-1 flex items-center gap-2">
      <Icon className={`h-5 w-5 ${color}`} />
      <h2 className="text-lg font-semibold">{children}</h2>
    </div>
  );
}

const kindColor = { push: "text-violet-300", pull: "text-sky-300", fehler: "text-red-300" };

export default function DevView() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(null);
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState("");

  const { isError: apiDown } = useQuery({
    queryKey: ["fuel-api-health"],
    queryFn: () => fetchJson("/api/fuel/health"),
    refetchInterval: 15_000,
    retry: false,
  });
  const { data: m, isError: mirrorDown, isLoading } = useQuery({
    queryKey: ["fuel-mirror"],
    queryFn: () => fetchJson("/api/fuel/mirror/status"),
    refetchInterval: 8_000,
    retry: false,
  });

  async function runSync(days) {
    setBusy(days);
    setResult(null);
    try {
      const r = await postJson(`/api/fuel/mirror/sync?days=${days}`, {});
      setResult({ ok: r.ok !== false, days, detail: r });
    } catch (e) {
      setResult({ ok: false, days, detail: { error: e.message } });
    } finally {
      setBusy(null);
      qc.invalidateQueries({ queryKey: ["fuel-mirror"] });
    }
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setTimeout(() => setCopied(""), 1500);
    } catch { /* Zwischenablage nicht verfügbar */ }
  }

  if (isLoading) return <div className="animate-pulse py-20 text-center text-sm text-slate-500">Lade Status…</div>;
  if (apiDown && mirrorDown) {
    return (
      <div className={sectionCls}>
        <p className="text-sm text-red-300">coach-api nicht erreichbar — /api/fuel antwortet nicht.</p>
        <Row label="Oberfläche" value={window.location.origin} />
      </div>
    );
  }

  const d = m?.data || {};
  const hostName = ["localhost", "127.0.0.1"].includes(window.location.hostname) ? "alpha.local" : window.location.hostname;
  const addresses = [
    { label: "Handy ohne Zertifikat (http)", url: `http://${hostName}:9444/fuel/` },
    { label: "Handy mit Zertifikat (https, API für die PWA)", url: `https://${hostName}:9443/health` },
    { label: "Laptop", url: "http://127.0.0.1:9150/fuel/" },
  ];
  const problems = [
    ...(m?.last_flush_error ? [`Letzter Push: ${m.last_flush_error}`] : []),
    ...(m?.last_pull_error ? [`Letzter Pull: ${m.last_pull_error}`] : []),
    ...(d.junk_days?.length ? [`Ungültige Tage in der Datenbank: ${d.junk_days.join(", ")}`] : []),
    ...(d.future_days?.length ? [`Tage in der Zukunft: ${d.future_days.join(", ")}`] : []),
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className={sectionCls}>
        <Title icon={Server} color="text-orange-300">Verbindung</Title>
        <Row label="coach-api (/api/fuel)" ok={!apiDown} value={apiDown ? "nicht erreichbar" : "ok"} />
        <Row label="Oberfläche" value={window.location.origin} />
        <Row label="Netz (Browser)" ok={navigator.onLine} value={navigator.onLine ? "online" : "offline"} />
        <Row label="Firestore-Spiegel" ok={m?.enabled} value={m?.enabled ? `aktiv · UID ${m.uid}` : "aus (FUEL_CLOUD_UID fehlt)"} />
        <Row label="Datenbank" value={d.db_path ? `${d.db_mb} MB` : "—"} />
        {problems.length > 0 && (
          <div className="grid gap-1 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-200">
            {problems.map((p) => (
              <p key={p} className="flex gap-2"><TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />{p}</p>
            ))}
          </div>
        )}
      </section>

      <section className={sectionCls}>
        <Title icon={Database} color="text-violet-300">Firestore-Spiegel</Title>
        <Row label="Ausgang (wartet auf Firestore)" ok={m ? m.outbox.length === 0 : undefined} value={m ? (m.outbox.length ? `${m.outbox.length}: ${m.outbox.slice(0, 3).join(", ")}${m.outbox.length > 3 ? " …" : ""}` : "leer") : "—"} />
        <Row label="Letzter Push" ok={m?.last_flush_error ? false : (m?.last_flush_at ? true : undefined)} value={timeAgo(m?.last_flush_at)} />
        <Row label="Letzter Abgleich aus Firestore" ok={m?.last_pull_error ? false : (m?.last_pull_at ? true : undefined)} value={`${timeAgo(m?.last_pull_at)}${m?.last_pull_count ? ` · ${m.last_pull_count} Einträge` : ""}`} />
        <Row label="Abgeglichene Tage" value={m?.known_days ?? "—"} />
        <Row label="Gelöschte (Friedhof)" value={`${m?.graveyard_days ?? 0} Tage`} />
        <div className="flex gap-2">
          <button onClick={() => runSync(7)} disabled={busy !== null || !m?.enabled} className={`${btnCls} border-violet-400/30 bg-violet-400/10 text-violet-200 hover:bg-violet-400/20`}>
            {busy === 7 ? <RefreshCw className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Jetzt abgleichen
          </button>
          <button onClick={() => runSync(30)} disabled={busy !== null || !m?.enabled} className={`${btnCls} border-sky-400/30 bg-sky-400/10 text-sky-200 hover:bg-sky-400/20`}>
            {busy === 30 ? <RefreshCw className="h-4 w-4 animate-spin" /> : <DownloadCloud className="h-4 w-4" />}
            30 Tage holen
          </button>
        </div>
        {result && (
          <p className={`text-xs ${result.ok ? "text-emerald-300" : "text-red-300"}`}>
            {result.ok
              ? `Fertig — ${result.detail.open ? `${result.detail.open} Tage warten noch im Ausgang` : `${result.detail.pulled_days} Tage, ${result.detail.pulled_other} Katalog-/Dokumenteinträge übernommen`}.`
              : `Fehlgeschlagen: ${result.detail?.error}`}
          </p>
        )}
      </section>

      <section className={sectionCls}>
        <Title icon={ListTree} color="text-emerald-300">Datenstand (lokal)</Title>
        <Row label="Tage" value={`${d.days ?? "—"} · ${d.first_day || "—"} bis ${d.last_day || "—"}`} />
        <Row label="Heute" value={`${d.today_meals ?? 0} Mahlzeiten · ${d.today_water_ml ?? 0} ml Wasser`} />
        <Row label="Meal-Katalog" value={`${d.meal_catalog ?? "—"} Einträge`} />
        <Row label="Supplement-Katalog" value={`${d.supplement_catalog ?? "—"} Einträge`} />
        <Row label="Töpfe" value={d.docs?.fuel_pots ?? 0} />
        <Row label="Vorrat · Bons · Zettel · Aktionen" value={`${d.docs?.fuel_pantry ?? 0} · ${d.docs?.fuel_receipts ?? 0} · ${d.docs?.fuel_shopping ?? 0} · ${d.docs?.fuel_deals ?? 0}`} />
      </section>

      <section className={sectionCls}>
        <Title icon={Smartphone} color="text-sky-300">Adressen (Handy im WLAN)</Title>
        {addresses.map((a) => (
          <button key={a.url} onClick={() => copy(a.url)} className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-left transition hover:bg-slate-950">
            <span className="grid gap-0.5">
              <span className="text-sm text-slate-400">{a.label}</span>
              <span className="break-all font-mono text-xs text-slate-200">{a.url}</span>
            </span>
            {copied === a.url ? <CircleCheck className="h-4 w-4 shrink-0 text-emerald-400" /> : <Copy className="h-4 w-4 shrink-0 text-slate-500" />}
          </button>
        ))}
        <p className="text-xs text-slate-500">Antippen kopiert die Adresse. Das Zertifikat für https muss einmal auf dem Handy installiert sein.</p>
      </section>

      <section className={`${sectionCls} lg:col-span-2`}>
        <Title icon={ScrollText} color="text-slate-300">Protokoll</Title>
        {m?.events?.length ? (
          <ul className="grid gap-1 font-mono text-xs">
            {m.events.map((e, i) => (
              <li key={`${e.t}-${i}`} className="flex gap-3 rounded-xl bg-slate-950/60 px-3 py-2">
                <span className="shrink-0 text-slate-500">{new Date(e.t).toLocaleTimeString("de-AT")}</span>
                <span className={`w-12 shrink-0 ${kindColor[e.kind] || "text-slate-300"}`}>{e.kind}</span>
                <span className="break-all text-slate-200">{e.msg}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-500">Noch keine Ereignisse seit dem Start der coach-api.</p>
        )}
      </section>
    </div>
  );
}
