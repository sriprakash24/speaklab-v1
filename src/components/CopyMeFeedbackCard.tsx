import type { CopyMeFeedback } from "../types";
import Card from "./Card";
import ScoreBar from "./ScoreBar";

export default function CopyMeFeedbackCard({ feedback }: { feedback: CopyMeFeedback }) {
  return (
    <div className="space-y-4">
      <Card className={feedback.matched ? "border-cyan-400/30" : undefined}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold text-slate-300">Scores</h3>
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
              feedback.matched
                ? "bg-cyan-400/15 text-cyan-300"
                : "bg-amber-400/15 text-amber-300"
            }`}
          >
            {feedback.matched ? "Nice repeat ✓" : "Try again"}
          </span>
        </div>
        <div className="space-y-3">
          <ScoreBar label="Pronunciation" value={feedback.scores.pronunciation} />
          <ScoreBar label="Fluency" value={feedback.scores.fluency} />
          <ScoreBar label="Confidence" value={feedback.scores.confidence} />
        </div>
      </Card>

      <Card>
        <h3 className="mb-2 font-display text-sm font-semibold text-slate-300">✅ Strengths</h3>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">
          {feedback.strengths.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </Card>

      {feedback.wordsToPractice.length > 0 && (
        <Card>
          <h3 className="mb-2 font-display text-sm font-semibold text-slate-300">
            🗣️ Words to Practice
          </h3>
          <div className="flex flex-wrap gap-2">
            {feedback.wordsToPractice.map((w, i) => (
              <span
                key={i}
                className="rounded-full bg-ink-950/60 px-3 py-1 text-xs text-slate-200"
              >
                {w}
              </span>
            ))}
          </div>
        </Card>
      )}

      <Card className="border-cyan-400/30">
        <h3 className="mb-2 font-display text-sm font-semibold text-cyan-300">🎯 Next Step</h3>
        <p className="text-sm text-slate-200">{feedback.tip}</p>
      </Card>

      <p className="text-center text-sm text-slate-400">{feedback.encouragement}</p>
    </div>
  );
}
