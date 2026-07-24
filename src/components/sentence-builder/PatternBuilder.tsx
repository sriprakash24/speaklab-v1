import { useState } from "react";
import Card from "../Card";
import SentenceFeedbackCard from "../SentenceFeedbackCard";
import { checkSentence } from "../../lib/api";
import { saveSession } from "../../lib/sessions";
import { speak } from "../../lib/speech";
import { buildSentenceFromSlots, SENTENCE_PATTERNS } from "../../lib/sentencePatterns";
import { useLevel } from "../../context/LevelContext";
import type { SentenceBuilderFeedback } from "../../types";

export default function PatternBuilder() {
  const { level } = useLevel();
  const [patternIndex, setPatternIndex] = useState(0);
  const [values, setValues] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<SentenceBuilderFeedback | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const pattern = SENTENCE_PATTERNS[patternIndex];
  const sentence = buildSentenceFromSlots(pattern, values);
  const filledCount = pattern.slots.filter((s) => values[s.key]?.trim()).length;

  const selectPattern = (i: number) => {
    setPatternIndex(i);
    setValues({});
    setFeedback(null);
    setSaved(false);
    setError(null);
  };

  const submit = async () => {
    if (filledCount < pattern.slots.length) {
      setError("Fill in every blank first — even a short guess is fine.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const fb = await checkSentence("pattern", `${pattern.title}: ${pattern.formula}`, sentence, level);
      setFeedback(fb);
      await saveSession({
        module: "sentence-builder",
        topic: `Sentence Builder — ${pattern.title} (${pattern.formula})`,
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
        <p className="mb-2 text-xs uppercase tracking-wide text-cyan-300">Choose a pattern</p>
        <div className="flex flex-wrap gap-2">
          {SENTENCE_PATTERNS.map((p, i) => (
            <button
              key={p.id}
              onClick={() => selectPattern(i)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                i === patternIndex
                  ? "bg-cyan-400/15 text-cyan-300"
                  : "border border-ink-600 text-slate-400 hover:text-slate-200"
              }`}
            >
              {p.title}
            </button>
          ))}
        </div>
        <h2 className="mt-4 font-display text-lg font-semibold text-white">{pattern.formula}</h2>
        <p className="mt-1 text-sm text-slate-400">{pattern.hint}</p>
      </Card>

      <Card>
        <div className="grid gap-3 sm:grid-cols-2">
          {pattern.slots.map((slot) => (
            <label key={slot.key} className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-400">
                {slot.label}
              </span>
              <input
                value={values[slot.key] ?? ""}
                onChange={(e) => {
                  setValues((v) => ({ ...v, [slot.key]: e.target.value }));
                  setFeedback(null);
                  setSaved(false);
                }}
                placeholder={slot.placeholder}
                className="w-full rounded-lg border border-ink-600 bg-ink-950/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
              />
            </label>
          ))}
        </div>

        <div className="mt-4 rounded-lg bg-ink-950/60 p-3">
          <p className="mb-1 text-xs font-semibold text-slate-500">Your sentence</p>
          <p className="text-sm text-slate-200">
            {sentence || <span className="text-slate-600">Fill in the blanks above…</span>}
          </p>
        </div>

        {sentence && (
          <button
            onClick={() => speak(sentence)}
            className="mt-3 rounded-full border border-ink-600 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-cyan-400 hover:text-cyan-300"
          >
            🔊 Hear it
          </button>
        )}
      </Card>

      {error && <p className="text-sm text-rose-400">{error}</p>}

      <button
        onClick={submit}
        disabled={loading || filledCount < pattern.slots.length}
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
