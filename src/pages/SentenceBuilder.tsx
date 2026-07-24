import { useState } from "react";
import ExpansionGame from "../components/sentence-builder/ExpansionGame";
import FrameDrill from "../components/sentence-builder/FrameDrill";
import PatternBuilder from "../components/sentence-builder/PatternBuilder";

type Tab = "patterns" | "expansion" | "frames";

const TABS: { id: Tab; label: string; blurb: string }[] = [
  {
    id: "patterns",
    label: "Patterns",
    blurb: "Fill in a repeatable shape — Who + Action + What, and beyond.",
  },
  {
    id: "expansion",
    label: "Expansion Game",
    blurb: "Grow one short sentence into a fuller one, one question at a time.",
  },
  {
    id: "frames",
    label: "Reusable Frames",
    blurb: "Quick starters like \"I think...\" or \"Because...\" you can reach for anywhere.",
  },
];

export default function SentenceBuilder() {
  const [tab, setTab] = useState<Tab>("patterns");
  const active = TABS.find((t) => t.id === tab)!;

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
      <div>
        <p className="text-xs uppercase tracking-wide text-cyan-300">Think → Build → Speak</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-white">Sentence Builder</h1>
        <p className="mt-1 text-sm text-slate-400">
          No grammar rules — just patterns to lean on until sentences start coming naturally.
        </p>
      </div>

      <div className="flex flex-wrap gap-1 rounded-full border border-ink-700/60 bg-ink-900/40 p-1 text-sm">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 rounded-full px-3 py-1.5 font-medium transition-colors ${
              tab === t.id
                ? "bg-cyan-400/15 text-cyan-300"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <p className="-mt-2 text-xs text-slate-500">{active.blurb}</p>

      {tab === "patterns" && <PatternBuilder />}
      {tab === "expansion" && <ExpansionGame />}
      {tab === "frames" && <FrameDrill />}
    </div>
  );
}
