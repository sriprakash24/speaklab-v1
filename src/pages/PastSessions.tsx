import { useEffect, useState } from "react";
import Card from "../components/Card";
import { listSessions } from "../lib/sessions";
import type { ModuleType, PracticeSession } from "../types";

const moduleLabel: Record<ModuleType, string> = {
  speaking: "🎤 Speaking",
  listening: "🎧 Listening",
  "group-discussion": "💬 Group Discussion",
  "sentence-builder": "🧩 Sentence Builder",
  "copy-me": "🔁 Copy Me",
  "tamil-to-english": "🌐 Tamil → English",
};

function scoreSummary(session: PracticeSession): string {
  const s = session.score;
  if (s == null) return "";
  if (typeof s === "number") {
    return session.module === "sentence-builder" ? `Clarity: ${s}` : `Score: ${s}`;
  }
  if (typeof s === "object" && "pronunciation" in s) {
    return `Pronunciation ${s.pronunciation} · Fluency ${s.fluency} · Confidence ${s.confidence}`;
  }
  if (typeof s === "object" && "accuracy" in s) {
    return `Accuracy ${s.accuracy} · Grammar ${s.grammar} · Confidence ${s.confidence}`;
  }
  if (typeof s === "object" && "grammar" in s) {
    return `Grammar ${s.grammar} · Fluency ${s.fluency} · Confidence ${s.confidence}`;
  }
  return "";
}

export default function PastSessions() {
  const [sessions, setSessions] = useState<PracticeSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    listSessions()
      .then(setSessions)
      .catch((e) => setError(e.message || "Couldn't load past sessions."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-6">
      <div>
        <p className="text-xs uppercase tracking-wide text-cyan-300">Today's history</p>
        <h2 className="mt-1 font-display text-xl font-semibold text-white">Past Sessions</h2>
      </div>

      {loading && <p className="text-sm text-slate-400">Loading your sessions…</p>}
      {error && <p className="text-sm text-rose-400">{error}</p>}
      {!loading && !error && sessions.length === 0 && (
        <Card>
          <p className="text-sm text-slate-400">
            No sessions saved yet. Complete a Speaking, Copy Me, Tamil → English, Sentence
            Builder, Listening, or Group Discussion practice to see it here.
          </p>
        </Card>
      )}

      <div className="space-y-3">
        {sessions.map((s) => {
          const isOpen = expanded === s.id;
          return (
            <Card key={s.id}>
              <button
                className="flex w-full items-start justify-between gap-3 text-left"
                onClick={() => setExpanded(isOpen ? null : s.id ?? null)}
              >
                <div>
                  <p className="text-xs font-semibold text-cyan-300">{moduleLabel[s.module]}</p>
                  <p className="mt-1 font-display text-base font-semibold text-white">{s.topic}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {new Date(s.createdAt).toLocaleString()}
                  </p>
                  {scoreSummary(s) && (
                    <p className="mt-1 text-xs text-slate-400">{scoreSummary(s)}</p>
                  )}
                </div>
                <span className="text-slate-500">{isOpen ? "▲" : "▼"}</span>
              </button>

              {isOpen && (
                <div className="mt-4 space-y-3 border-t border-ink-700/60 pt-4">
                  {s.audioUrl && (
                    <audio controls src={s.audioUrl} className="w-full">
                      Your browser does not support audio playback.
                    </audio>
                  )}
                  {s.audioUrls && s.audioUrls.length > 1 && (
                    <div className="space-y-2">
                      {s.audioUrls.map((url, i) => (
                        <div key={url}>
                          <p className="mb-1 text-xs text-slate-500">Round {i + 1} recording</p>
                          <audio controls src={url} className="w-full" />
                        </div>
                      ))}
                    </div>
                  )}
                  <div>
                    <p className="mb-1 text-xs font-semibold text-slate-400">Transcript</p>
                    <p className="whitespace-pre-line rounded-lg bg-ink-950/60 p-3 text-xs text-slate-300">
                      {s.transcript}
                    </p>
                  </div>
                  <div>
                    <p className="mb-1 text-xs font-semibold text-slate-400">AI Feedback</p>
                    <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg bg-ink-950/60 p-3 text-xs text-slate-300">
                      {JSON.stringify(s.feedback, null, 2)}
                    </pre>
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
