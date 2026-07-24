import { useEffect, useRef, useState } from "react";
import { useLevel } from "../context/LevelContext";
import { vinothaMessages } from "../lib/groq";
import { getProgressSummary } from "../lib/vinotha";

// How long each message stays on screen before swapping to the next one.
const CYCLE_MS = 60_000;
// How long the fade-out/fade-in takes when swapping messages.
const FADE_MS = 300;

// Shown before the first AI batch arrives, or if Groq is unreachable
// (missing key, offline, rate limited) — the header should never go blank.
const FALLBACK_MESSAGES = [
  "Every sentence you speak out loud counts.",
  "Small steps today, big confidence tomorrow.",
  "Mistakes are just practice in disguise.",
];

export default function VinothaBar() {
  const { level } = useLevel();
  const [messages, setMessages] = useState<string[]>(FALLBACK_MESSAGES);
  const [index, setIndex] = useState(0);
  const [faded, setFaded] = useState(false);
  const loadingRef = useRef(false);

  const loadBatch = async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    try {
      const { summary, totalSessions } = await getProgressSummary();
      const { messages: fresh } = await vinothaMessages({
        level,
        progressSummary: summary,
        totalSessions,
      });
      if (fresh && fresh.length > 0) {
        setMessages(fresh);
        setIndex(0);
      }
    } catch {
      // Groq unavailable — keep showing whatever's already on screen
      // (fallback or the last good AI batch) rather than breaking the header.
    } finally {
      loadingRef.current = false;
    }
  };

  // Fetch a fresh batch whenever the student's level changes (feedback
  // difficulty should match immediately, same as every other module).
  useEffect(() => {
    loadBatch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level]);

  // Cycle through the current batch every minute; once it's worked through
  // the whole batch, quietly fetch a new one instead of repeating.
  useEffect(() => {
    const timer = setInterval(() => {
      setFaded(true);
      setTimeout(() => {
        setIndex((prev) => {
          const next = prev + 1;
          if (next >= messages.length) {
            loadBatch();
            return 0;
          }
          return next;
        });
        setFaded(false);
      }, FADE_MS);
    }, CYCLE_MS);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  const message = messages[index] ?? FALLBACK_MESSAGES[0];

  return (
    <div className="border-b border-ink-700/60 bg-ink-900/40">
      <div className="mx-auto flex max-w-4xl items-center gap-2 overflow-hidden px-4 py-1.5">
        <span className="flex shrink-0 items-center gap-1 font-display text-xs font-semibold text-cyan-300 sm:text-sm">
          <span aria-hidden>✦</span>
          Vinothakii
        </span>
        <span className="shrink-0 text-ink-600" aria-hidden>
          ·
        </span>
        <p
          className={`truncate text-xs text-slate-300 transition-opacity sm:text-sm ${
            faded ? "opacity-0" : "opacity-100"
          }`}
          style={{ transitionDuration: `${FADE_MS}ms` }}
        >
          {message}
        </p>
      </div>
    </div>
  );
}
