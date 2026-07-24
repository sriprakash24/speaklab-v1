import { useState } from "react";
import Card from "../Card";
import SentenceFeedbackCard from "../SentenceFeedbackCard";
import { checkSentence } from "../../lib/api";
import { saveSession } from "../../lib/sessions";
import { speak } from "../../lib/speech";
import { EXPANSION_BASE_SENTENCES, EXPANSION_STEPS } from "../../lib/sentencePatterns";
import { useLevel } from "../../context/LevelContext";
import type { SentenceBuilderFeedback } from "../../types";

function randomBase(exclude?: string) {
  let next = exclude;
  while (!next || next === exclude) {
    next = EXPANSION_BASE_SENTENCES[Math.floor(Math.random() * EXPANSION_BASE_SENTENCES.length)];
  }
  return next;
}

export default function ExpansionGame() {
  const { level } = useLevel();
  const [base, setBase] = useState(() => randomBase());
  const [sentence, setSentence] = useState(base);
  const [stepIndex, setStepIndex] = useState(0);
  const [draft, setDraft] = useState("");
  const [feedback, setFeedback] = useState<SentenceBuilderFeedback | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const step = EXPANSION_STEPS[stepIndex];
  const done = stepIndex >= EXPANSION_STEPS.length;

  const newRound = () => {
    const next = randomBase(base);
    setBase(next);
    setSentence(next);
    setStepIndex(0);
    setDraft("");
    setFeedback(null);
    setSaved(false);
    setError(null);
  };

  const addAnswer = () => {
    if (!draft.trim()) return;
    const joiner = sentence.trim().endsWith(".") ? sentence.trim().slice(0, -1) : sentence.trim();
    setSentence(`${joiner}, ${draft.trim()}.`);
    setDraft("");
    setStepIndex((i) => i + 1);
  };

  const skipStep = () => {
    setDraft("");
    setStepIndex((i) => i + 1);
  };

  const finish = async () => {
    setError(null);
    setLoading(true);
    try {
      const fb = await checkSentence(
        "expansion",
        `Started from "${base}" and expanded it by answering Where/When/Why/How questions.`,
        sentence,
        level
      );
      setFeedback(fb);
      await saveSession({
        module: "sentence-builder",
        topic: `Sentence Expansion — started from "${base}"`,
        transcript: sentence,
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
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-cyan-300">Starting sentence</p>
            <h2 className="mt-1 font-display text-lg font-semibold text-white">{base}</h2>
          </div>
          <button
            onClick={newRound}
            className="shrink-0 rounded-full border border-ink-600 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-cyan-400 hover:text-cyan-300"
          >
            New Sentence
          </button>
        </div>
        <p className="mt-3 text-sm text-slate-400">
          Answer one small question at a time to grow it into a fuller, more natural sentence.
        </p>
      </Card>

      <Card>
        <p className="mb-1 text-xs font-semibold text-slate-500">Your sentence so far</p>
        <p className="text-sm text-slate-200">{sentence}</p>
        <button
          onClick={() => speak(sentence)}
          className="mt-3 rounded-full border border-ink-600 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-cyan-400 hover:text-cyan-300"
        >
          🔊 Hear it
        </button>
      </Card>

      {!done && (
        <Card>
          <p className="mb-2 text-xs font-semibold text-slate-400">
            Step {stepIndex + 1} of {EXPANSION_STEPS.length}
          </p>
          <h3 className="mb-3 font-display text-base font-semibold text-white">
            {step.question}
          </h3>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addAnswer()}
            placeholder="Type a short answer…"
            className="w-full rounded-lg border border-ink-600 bg-ink-950/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
          />
          <div className="mt-3 flex gap-2">
            <button
              onClick={addAnswer}
              disabled={!draft.trim()}
              className="rounded-full bg-cyan-400 px-4 py-1.5 text-xs font-semibold text-ink-950 hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Add to sentence
            </button>
            <button
              onClick={skipStep}
              className="rounded-full border border-ink-600 px-4 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-200"
            >
              Skip
            </button>
          </div>
        </Card>
      )}

      {error && <p className="text-sm text-rose-400">{error}</p>}

      {done && !feedback && (
        <button
          onClick={finish}
          disabled={loading}
          className="w-full rounded-xl bg-cyan-400 py-3 text-sm font-semibold text-ink-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading ? "Checking…" : "Check My Expanded Sentence"}
        </button>
      )}

      {feedback && (
        <>
          <SentenceFeedbackCard feedback={feedback} />
          {saved && (
            <p className="text-center text-sm font-medium text-cyan-300">
              Saved to Past Sessions ✓
            </p>
          )}
          <button
            onClick={newRound}
            className="w-full rounded-xl border border-cyan-400/50 py-3 text-sm font-semibold text-cyan-300 transition hover:bg-cyan-400/10"
          >
            Try Another Sentence
          </button>
        </>
      )}
    </div>
  );
}
