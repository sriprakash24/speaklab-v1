import { useState } from "react";
import Card from "../Card";
import RecorderPanel from "../RecorderPanel";
import SentenceFeedbackCard from "../SentenceFeedbackCard";
import { checkSentence } from "../../lib/api";
import { saveSession } from "../../lib/sessions";
import { SENTENCE_FRAMES } from "../../lib/sentencePatterns";
import { useLevel } from "../../context/LevelContext";
import type { SentenceBuilderFeedback } from "../../types";

export default function FrameDrill() {
  const { level } = useLevel();
  const [frameIndex, setFrameIndex] = useState(0);
  const [completion, setCompletion] = useState("");
  const [useVoice, setUseVoice] = useState(false);
  const [feedback, setFeedback] = useState<SentenceBuilderFeedback | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const frame = SENTENCE_FRAMES[frameIndex];
  const fullSentence = `${frame.starter.replace(/\.\.\.$/, "")} ${completion}`.trim();

  const selectFrame = (i: number) => {
    setFrameIndex(i);
    setCompletion("");
    setFeedback(null);
    setSaved(false);
    setError(null);
  };

  const submit = async () => {
    if (!completion.trim()) {
      setError("Add a few words to finish the sentence first.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const fb = await checkSentence(
        "frame",
        `Complete the reusable frame "${frame.starter}"`,
        fullSentence,
        level
      );
      setFeedback(fb);
      await saveSession({
        module: "sentence-builder",
        topic: `Reusable Frame — "${frame.starter}"`,
        transcript: fullSentence,
        score: fb.clarity,
        feedback: fb,
        level,
      });
      setSaved(true);
    } catch (e: any) {
      setError(e.message || "Couldn't get feedback. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <Card>
        <p className="mb-2 text-xs uppercase tracking-wide text-cyan-300">Pick a frame</p>
        <div className="flex flex-wrap gap-2">
          {SENTENCE_FRAMES.map((f, i) => (
            <button
              key={f.id}
              onClick={() => selectFrame(i)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                i === frameIndex
                  ? "bg-cyan-400/15 text-cyan-300"
                  : "border border-ink-600 text-slate-400 hover:text-slate-200"
              }`}
            >
              {f.starter}
            </button>
          ))}
        </div>
        <h2 className="mt-4 font-display text-xl font-semibold text-white">{frame.starter}</h2>
        <p className="mt-1 text-sm text-slate-400">{frame.hint}</p>
      </Card>

      <Card>
        <div className="mb-3 flex gap-2 text-xs">
          <button
            onClick={() => setUseVoice(false)}
            className={`rounded-full px-3 py-1 font-medium ${
              !useVoice ? "bg-cyan-400/15 text-cyan-300" : "border border-ink-600 text-slate-400"
            }`}
          >
            ⌨️ Type
          </button>
          <button
            onClick={() => setUseVoice(true)}
            className={`rounded-full px-3 py-1 font-medium ${
              useVoice ? "bg-cyan-400/15 text-cyan-300" : "border border-ink-600 text-slate-400"
            }`}
          >
            🎤 Speak
          </button>
        </div>

        {!useVoice ? (
          <input
            value={completion}
            onChange={(e) => {
              setCompletion(e.target.value);
              setFeedback(null);
              setSaved(false);
            }}
            placeholder="finish the sentence…"
            className="w-full rounded-lg border border-ink-600 bg-ink-950/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
          />
        ) : (
          <RecorderPanel
            maxSeconds={20}
            compact
            onStop={({ transcript }) => {
              setCompletion(transcript);
              setFeedback(null);
              setSaved(false);
            }}
          />
        )}

        <div className="mt-4 rounded-lg bg-ink-950/60 p-3">
          <p className="mb-1 text-xs font-semibold text-slate-500">Your sentence</p>
          <p className="text-sm text-slate-200">
            {completion.trim() ? fullSentence : (
              <span className="text-slate-600">{frame.starter} …</span>
            )}
          </p>
        </div>
      </Card>

      {error && <p className="text-sm text-rose-400">{error}</p>}

      <button
        onClick={submit}
        disabled={loading || !completion.trim()}
        className="w-full rounded-xl bg-cyan-400 py-3 text-sm font-semibold text-ink-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {loading ? "Checking…" : "Check My Sentence"}
      </button>

      {feedback && (
        <>
          <SentenceFeedbackCard feedback={feedback} />
          {saved && (
            <p className="text-center text-sm font-medium text-cyan-300">
              Saved to Past Sessions ✓
            </p>
          )}
        </>
      )}
    </div>
  );
}
