import type { SentenceBuilderFeedback } from "../types";
import Card from "./Card";
import ScoreBar from "./ScoreBar";

export default function SentenceFeedbackCard({
  feedback,
}: {
  feedback: SentenceBuilderFeedback;
}) {
  return (
    <div className="space-y-4">
      <Card className={feedback.patternFollowed ? "border-cyan-400/30" : undefined}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-cyan-300">
              {feedback.patternFollowed ? "✅ Pattern used well" : "🌱 Getting there"}
            </p>
            <p className="mt-2 text-sm text-slate-200">{feedback.encouragement}</p>
          </div>
        </div>
        <div className="mt-4">
          <ScoreBar label="Clarity" value={feedback.clarity} />
        </div>
      </Card>

      <Card>
        <h3 className="mb-2 font-display text-sm font-semibold text-slate-300">
          🗣️ A natural way to say it
        </h3>
        <p className="text-sm text-slate-200">{feedback.naturalVersion}</p>
      </Card>

      <Card className="border-cyan-400/30">
        <h3 className="mb-2 font-display text-sm font-semibold text-cyan-300">🎯 Next step</h3>
        <p className="text-sm text-slate-200">{feedback.tip}</p>
      </Card>
    </div>
  );
}
