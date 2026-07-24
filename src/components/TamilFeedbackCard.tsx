import type { TamilToEnglishFeedback } from "../types";
import Card from "./Card";
import ScoreBar from "./ScoreBar";

export default function TamilFeedbackCard({ feedback }: { feedback: TamilToEnglishFeedback }) {
  return (
    <div className="space-y-4">
      <Card className={feedback.isCorrect ? "border-cyan-400/30" : undefined}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold text-slate-300">Scores</h3>
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
              feedback.isCorrect
                ? "bg-cyan-400/15 text-cyan-300"
                : "bg-amber-400/15 text-amber-300"
            }`}
          >
            {feedback.isCorrect ? "Nice translation ✓" : "Keep practicing"}
          </span>
        </div>
        <div className="space-y-3">
          <ScoreBar label="Accuracy" value={feedback.scores.accuracy} />
          <ScoreBar label="Grammar" value={feedback.scores.grammar} />
          <ScoreBar label="Confidence" value={feedback.scores.confidence} />
        </div>
      </Card>

      <Card>
        <h3 className="mb-2 font-display text-sm font-semibold text-slate-300">
          🗣️ A Natural Translation
        </h3>
        <p className="text-sm text-slate-200">"{feedback.correctTranslation}"</p>
      </Card>

      <Card>
        <h3 className="mb-2 font-display text-sm font-semibold text-slate-300">✅ Strengths</h3>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">
          {feedback.strengths.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </Card>

      {feedback.mistakes.length > 0 && (
        <Card>
          <h3 className="mb-2 font-display text-sm font-semibold text-slate-300">
            📝 Things to Fix
          </h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">
            {feedback.mistakes.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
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
