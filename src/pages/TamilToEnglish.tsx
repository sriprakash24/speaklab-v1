import { useState } from "react";
import Card from "../components/Card";
import RecorderPanel from "../components/RecorderPanel";
import TamilFeedbackCard from "../components/TamilFeedbackCard";
import { getTamilTranslationFeedback } from "../lib/api";
import { saveSession, uploadSessionAudio } from "../lib/sessions";
import { useLevel } from "../context/LevelContext";
import { randomTamilSentence } from "../lib/tamilSentences";
import type { TamilToEnglishFeedback } from "../types";

export default function TamilToEnglish() {
  const { level } = useLevel();
  const [current, setCurrent] = useState(() => randomTamilSentence(level));
  const [translation, setTranslation] = useState("");
  const [useVoice, setUseVoice] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [feedback, setFeedback] = useState<TamilToEnglishFeedback | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const resetForNewSentence = () => {
    setTranslation("");
    setAudioBlob(null);
    setFeedback(null);
    setSaved(false);
    setError(null);
  };

  const newSentence = () => {
    setCurrent((prev) => randomTamilSentence(level, prev.tamil));
    resetForNewSentence();
  };

  const handleRecordingStop = ({ transcript, blob }: { transcript: string; blob: Blob | null }) => {
    setTranslation(transcript);
    setAudioBlob(blob);
    setFeedback(null);
    setSaved(false);
  };

  const submit = async () => {
    if (!translation.trim()) {
      setError("Type or record your English translation first.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const fb = await getTamilTranslationFeedback(current.tamil, current.english, translation, level);
      setFeedback(fb);
      // Auto-save as soon as we have AI feedback, so the session is never lost
      // to a forgotten click.
      await saveToHistory(fb);
    } catch (e: any) {
      setError(e.message || "Couldn't get AI feedback. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const saveToHistory = async (fb: TamilToEnglishFeedback) => {
    setSaving(true);
    setError(null);
    try {
      let audioUrl: string | undefined;
      if (audioBlob) {
        audioUrl = await uploadSessionAudio(audioBlob, "tamil-to-english");
      }
      await saveSession({
        module: "tamil-to-english",
        topic: current.tamil,
        transcript: translation,
        audioUrl,
        score: fb.scores,
        feedback: fb,
        level,
      });
      setSaved(true);
    } catch (e: any) {
      setError(e.message || "Couldn't save this session — check your connection.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
      <Card>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-cyan-300">Tamil → English</p>
            <h2 className="mt-1 font-display text-xl font-semibold text-white">{current.tamil}</h2>
          </div>
          <button
            onClick={newSentence}
            className="shrink-0 rounded-full border border-ink-600 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-cyan-400 hover:text-cyan-300"
          >
            New Sentence
          </button>
        </div>
        <p className="mt-3 text-sm text-slate-400">
          Read the Tamil sentence above, then type or speak your best English translation.
        </p>
      </Card>

      <Card>
        <div className="mb-3 flex items-center gap-1 rounded-full border border-ink-700/60 bg-ink-900/40 p-1 text-sm">
          <button
            onClick={() => setUseVoice(false)}
            className={`flex-1 rounded-full px-3 py-1.5 font-medium transition-colors ${
              !useVoice ? "bg-cyan-400/15 text-cyan-300" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Type it
          </button>
          <button
            onClick={() => setUseVoice(true)}
            className={`flex-1 rounded-full px-3 py-1.5 font-medium transition-colors ${
              useVoice ? "bg-cyan-400/15 text-cyan-300" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Say it
          </button>
        </div>

        {!useVoice ? (
          <textarea
            value={translation}
            onChange={(e) => {
              setTranslation(e.target.value);
              setFeedback(null);
              setSaved(false);
            }}
            placeholder="e.g. I drink water."
            rows={3}
            className="w-full rounded-lg border border-ink-600 bg-ink-950/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
          />
        ) : (
          <RecorderPanel maxSeconds={20} onStop={handleRecordingStop} compact />
        )}
      </Card>

      {error && <p className="text-sm text-rose-400">{error}</p>}

      <button
        onClick={submit}
        disabled={!translation.trim() || loading}
        className="w-full rounded-xl bg-cyan-400 py-3 text-sm font-semibold text-ink-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {loading ? "Checking your translation…" : "Submit for AI Feedback"}
      </button>

      {feedback && (
        <>
          <TamilFeedbackCard feedback={feedback} />
          {saving && (
            <p className="text-center text-sm font-medium text-slate-400">Saving…</p>
          )}
          {saved && (
            <p className="text-center text-sm font-medium text-cyan-300">
              Saved to Past Sessions ✓
            </p>
          )}
          {!saving && !saved && (
            <button
              onClick={() => saveToHistory(feedback)}
              className="w-full rounded-xl border border-cyan-400/50 py-3 text-sm font-semibold text-cyan-300 transition hover:bg-cyan-400/10"
            >
              Retry Save
            </button>
          )}
        </>
      )}
    </div>
  );
}
