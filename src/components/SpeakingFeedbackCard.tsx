import type { SpeakingFeedback } from "../types";
import Card from "./Card";
import ScoreBar from "./ScoreBar";

export default function SpeakingFeedbackCard({ feedback }: { feedback: SpeakingFeedback }) {
  return (
    <div className="space-y-4">
      <Card>
        <h3 className="mb-3 font-display text-sm font-semibold text-slate-300">Scores</h3>
        <div className="space-y-3">
          <ScoreBar label="Grammar" value={feedback.scores.grammar} />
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

      <Card>
        <h3 className="mb-2 font-display text-sm font-semibold text-slate-300">❌ Mistakes</h3>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">
          {feedback.mistakes.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </Card>

      <Card>
        <h3 className="mb-2 font-display text-sm font-semibold text-slate-300">
          💡 Better Sentence Suggestions
        </h3>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">
          {feedback.betterSentences.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </Card>

      <Card>
        <h3 className="mb-2 font-display text-sm font-semibold text-slate-300">
          📚 Vocabulary Suggestions
        </h3>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">
          {feedback.vocabulary.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </Card>

      <Card className="border-cyan-400/30">
        <h3 className="mb-2 font-display text-sm font-semibold text-cyan-300">
          🎯 Next Practice Goal
        </h3>
        <p className="text-sm text-slate-200">{feedback.nextGoal}</p>
      </Card>
    </div>
  );
}
