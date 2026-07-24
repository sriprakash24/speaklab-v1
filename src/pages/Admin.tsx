import { useEffect, useMemo, useState } from "react";
import Card from "../components/Card";
import { listAllSessions } from "../lib/sessions";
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
  if (typeof s === "number") return `Score: ${s}`;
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

/**
 * A deliberately simple admin view — no login, no roles, nothing "super".
 * It just shows every practice session from every device/browser that has
 * used this app, newest first, so you can listen to a friend's recordings
 * and see their progress. The only thing protecting it is that people need
 * to know the /admin URL — there is no password. That's fine for "just me
 * and one friend" but don't link this page publicly or share the URL widely.
 */
export default function Admin() {
  const [sessions, setSessions] = useState<PracticeSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [studentFilter, setStudentFilter] = useState<string>("all");

  useEffect(() => {
    listAllSessions()
      .then(setSessions)
      .catch((e) => setError(e.message || "Couldn't load sessions."))
      .finally(() => setLoading(false));
  }, []);

  const students = useMemo(() => {
    const ids = Array.from(new Set(sessions.map((s) => s.sessionId)));
    return ids;
  }, [sessions]);

  const visible = useMemo(
    () => (studentFilter === "all" ? sessions : sessions.filter((s) => s.sessionId === studentFilter)),
    [sessions, studentFilter]
  );

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-6">
      <div>
        <p className="text-xs uppercase tracking-wide text-cyan-300">Admin</p>
        <h2 className="mt-1 font-display text-xl font-semibold text-white">
          All Practice Sessions
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          {sessions.length} session{sessions.length === 1 ? "" : "s"} across {students.length}{" "}
          device{students.length === 1 ? "" : "s"}
        </p>
      </div>

      {students.length > 1 && (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setStudentFilter("all")}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              studentFilter === "all"
                ? "bg-cyan-400/15 text-cyan-300"
                : "bg-ink-800/60 text-slate-400 hover:text-slate-200"
            }`}
          >
            All
          </button>
          {students.map((id) => (
            <button
              key={id}
              onClick={() => setStudentFilter(id)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                studentFilter === id
                  ? "bg-cyan-400/15 text-cyan-300"
                  : "bg-ink-800/60 text-slate-400 hover:text-slate-200"
              }`}
            >
              {id.slice(0, 12)}…
            </button>
          ))}
        </div>
      )}

      {loading && <p className="text-sm text-slate-400">Loading sessions…</p>}
      {error && <p className="text-sm text-rose-400">{error}</p>}
      {!loading && !error && visible.length === 0 && (
        <Card>
          <p className="text-sm text-slate-400">No sessions saved yet.</p>
        </Card>
      )}

      <div className="space-y-3">
        {visible.map((s) => {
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
                    {new Date(s.createdAt).toLocaleString()} · {s.sessionId.slice(0, 12)}…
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
