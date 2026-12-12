import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useState } from "react";
import { X, Pencil, Trash2 } from "lucide-react";
import { twMerge } from "tailwind-merge";
import { formatMetric } from "../../shared/utils/utils.js";

export const inputClassName = "rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-slate-100";

export function Modal({ open, onOpenChange, title, description, children }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-full max-w-md overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-white/10 bg-slate-900 p-6 shadow-2xl animate-in zoom-in-95 fade-in duration-200 focus:outline-none">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <Dialog.Title className="text-lg font-semibold text-slate-100">{title}</Dialog.Title>
              {description && (
                <Dialog.Description className="mt-1 text-sm text-slate-400">
                  {description}
                </Dialog.Description>
              )}
            </div>
            <Dialog.Close aria-label="Schließen" className="shrink-0 rounded-full p-1 text-slate-400 hover:bg-white/5 hover:text-slate-100 transition-colors">
              <X className="h-5 w-5" />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// Stat-Tile (nur StatsGrid): bewusst kompakt, aber im selben Card-System wie
// die Section-Cards — Icon-Chip + Titel oben (wie CardHeader), großer Wert
// darunter, Akzentfarbe pro Kachel (Issue #87).
export function Card({ icon: Icon, title, value, hint, className, accent = "text-orange-300", style, badge, onClick, iconClassName = "", children }) {
  return (
    <section
      className={twMerge("rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur sm:p-5", onClick && "cursor-pointer transition hover:border-white/25", className)}
      style={style}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(e); } } : undefined}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className={`shrink-0 rounded-xl border border-white/10 bg-slate-950/70 p-2 ${accent}`}>
            <Icon className={`h-4 w-4 ${iconClassName}`} />
          </span>
          <p className="truncate text-xs uppercase tracking-[0.25em] text-slate-400">{title}</p>
        </div>
        {badge}
      </div>
      <div className="mt-3 text-3xl font-semibold">{value}</div>
      <p className="mt-2 text-sm text-slate-400">{hint}</p>
      {children}
    </section>
  );
}

// Einheitlicher Card-Header fürs Dashboard: Icon-Chip + Titel + rechter Slot
// (Badges/Aktionen). Accent tönt den Chip passend zum Icon.
export function CardHeader({ icon: Icon, title, sub, accent = "text-orange-300", children }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5">
        <span className={`rounded-xl border border-white/10 bg-slate-950/70 p-2 ${accent}`}>
          <Icon className="h-4 w-4" />
        </span>
        <div>
          <h2 className="text-lg font-semibold leading-tight">{title}</h2>
          {sub && <p className="text-sm text-slate-400">{sub}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

export function GoalBar({ label, value, goal, unit, color = "bg-orange-400", incomplete = false }) {
  const pct = goal > 0 ? Math.min(100, Math.round((value / goal) * 100)) : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-slate-400">
        <span className="uppercase tracking-[0.15em]">{label}</span>
        <span>{formatMetric(value)}{incomplete ? " bekannte Werte" : ""}{unit} / {goal}{unit}</span>
      </div>
      <div className="h-2 rounded-full bg-white/10">
        <div className={`h-2 rounded-full transition-all ${color} ${incomplete ? "opacity-50" : ""}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function MealRow({ meal, onEdit, onDelete }) {
  const details = [
    meal.kcal ? `${formatMetric(meal.kcal)} kcal` : null,
    meal.protein ? `${formatMetric(meal.protein)}g P` : null,
    meal.carbs ? `${formatMetric(meal.carbs)}g C` : null,
    meal.fat ? `${formatMetric(meal.fat)}g F` : null,
  ].filter(Boolean);

  return (
    <div className="group flex items-center justify-between rounded-2xl border border-white/10 bg-slate-950/60 p-4 transition hover:bg-slate-900/80">
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3">
          <strong className="truncate text-slate-100">{meal.description || meal.speise || "Meal"}</strong>
          <span className="shrink-0 text-xs uppercase tracking-[0.2em] text-orange-300">{meal.type || meal.mahlzeit}</span>
        </div>
        {details.length ? <div className="mt-2 text-xs uppercase tracking-[0.18em] text-slate-500">{details.join(" · ")}</div> : null}
        <div className="mt-2 text-sm text-slate-400">{meal.notes || meal.notizen || "No notes"}</div>
      </div>
      {(onEdit || onDelete) && (
        <div className="ml-4 flex gap-2 opacity-0 transition-opacity group-hover:opacity-100">
          {onEdit && (
            <button onClick={() => onEdit(meal)} className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-400 hover:text-orange-400 hover:bg-orange-400/10">
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
          {onDelete && (
            <button onClick={() => onDelete(meal.id)} className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-400 hover:text-red-400 hover:bg-red-400/10">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// Einheitliche Empty-/Loading-States für Dashboard-Widgets (Issue #85).
// CardEmpty: dezenter Platzhalter im Card-Stil. CardSkeleton: grobe Kartenform
// als Pulse-Platzhalter (wie im MicrosView-Ladezustand).
export function CardEmpty({ text }) {
  return <div className="rounded-2xl border border-dashed border-white/10 p-4 text-sm text-slate-400">{text}</div>;
}

export function Empty({ text }) {
  return <CardEmpty text={text} />;
}

export function CardSkeleton({ rows = 3 }) {
  return (
    <div className="grid gap-2" aria-label="Wird geladen">
      <div className="h-8 animate-pulse rounded-xl bg-white/[0.04]" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-10 animate-pulse rounded-lg bg-white/[0.025]" />
      ))}
    </div>
  );
}

export function Field({ label, children, className }) {
  return (
    <label className={twMerge("grid gap-2 text-sm text-slate-300", className)}>
      <span className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</span>
      {children}
    </label>
  );
}

export function Input(props) {
  return <input className={inputClassName} {...props} />;
}

const SPINNER_FRAMES = "⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏";

// Braille-Spinner im npm/gum-Stil: läuft neben dem Text statt modale Lastigkeit
// aufzubauen — signalisiert Hintergrundarbeit, für die nicht gewartet werden muss.
export function Spinner({ className = "" }) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setFrame((f) => (f + 1) % SPINNER_FRAMES.length), 80);
    return () => clearInterval(timer);
  }, []);
  return (
    <span aria-hidden="true" className={twMerge("inline-block w-[1em] text-center", className)}>
      {SPINNER_FRAMES[frame]}
    </span>
  );
}
