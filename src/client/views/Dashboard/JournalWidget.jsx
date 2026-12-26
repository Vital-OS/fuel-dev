import { NotebookPen } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { CardHeader, CardEmpty } from "../../components/ui.jsx";

export default function JournalWidget({ journal, streak }) {
  return (
    <section className="rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur sm:p-5 transition hover:border-white/20">
      <CardHeader icon={NotebookPen} title="Journal" accent="text-sky-300">
        <span className="rounded-full border border-white/10 bg-slate-950/60 px-3 py-1 text-xs uppercase tracking-[0.18em] text-slate-400">
          streak {streak}d
        </span>
      </CardHeader>
      <div className="prose prose-invert prose-sm max-w-none leading-6 text-slate-300">
        {journal ? (
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{journal}</ReactMarkdown>
        ) : (
          <CardEmpty text="Kein Journaleintrag für heute." />
        )}
      </div>
    </section>
  );
}
