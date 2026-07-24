// Turns the student's saved practice sessions into a short "you're improving"
// comparison that gets handed to the AI when generating Vinothakii's
// messages. Deliberately module-agnostic — it flattens whatever score shape
// a session has (single number, or {grammar, fluency, confidence}, etc.)
// into one 0-100 number so sessions from different modules can be compared.

import { listSessions } from "./sessions";
import type { PracticeSession } from "../types";

function scoreAverage(score: PracticeSession["score"]): number | null {
  if (score == null) return null;
  if (typeof score === "number") return score;
  const values = Object.values(score).filter((v): v is number => typeof v === "number");
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export interface ProgressSummary {
  /** Plain-English comparison to hand to the AI, or null if there isn't
   *  enough history yet to compare. */
  summary: string | null;
  totalSessions: number;
}

/** Reads this student's local session history and produces a short recent-
 *  vs-earlier score comparison. Never throws — a Firestore hiccup just
 *  means Vinothakii falls back to generic (non-progress) messages. */
export async function getProgressSummary(): Promise<ProgressSummary> {
  try {
    const sessions = await listSessions(); // newest first
    const scored = sessions
      .map((s) => scoreAverage(s.score))
      .filter((v): v is number => v != null);

    if (scored.length < 2) {
      return { summary: null, totalSessions: sessions.length };
    }

    const recentCount = Math.max(1, Math.min(3, Math.floor(scored.length / 2)));
    const recent = scored.slice(0, recentCount);
    const earlier = scored.slice(recentCount);
    if (earlier.length === 0) {
      return { summary: null, totalSessions: sessions.length };
    }

    const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
    const earlierAvg = earlier.reduce((a, b) => a + b, 0) / earlier.length;
    const diff = Math.round(recentAvg - earlierAvg);

    let summary: string;
    if (diff > 2) {
      summary = `Recent average score ${Math.round(recentAvg)}, up ${diff} points from earlier average ${Math.round(
        earlierAvg
      )}.`;
    } else if (diff < -2) {
      summary = `Recent average score ${Math.round(recentAvg)}, down ${Math.abs(
        diff
      )} points from earlier average ${Math.round(earlierAvg)} — stay encouraging, don't sound disappointed.`;
    } else {
      summary = `Recent average score ${Math.round(recentAvg)}, holding steady around ${Math.round(earlierAvg)}.`;
    }

    return { summary, totalSessions: sessions.length };
  } catch {
    return { summary: null, totalSessions: 0 };
  }
}
