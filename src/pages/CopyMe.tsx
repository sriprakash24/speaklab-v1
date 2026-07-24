import { useState } from "react";
import Card from "../components/Card";
import RecorderPanel from "../components/RecorderPanel";
import CopyMeFeedbackCard from "../components/CopyMeFeedbackCard";
import { getCopyMeFeedback } from "../lib/api";
import { saveSession, uploadSessionAudio } from "../lib/sessions";
import { useLevel } from "../context/LevelContext";
import { speak } from "../lib/speech";
import { randomCopyMeSentence } from "../lib/copyMeSentences";
import type { CopyMeFeedback } from "../types";

export default function CopyMe() {
  const { level } = useLevel();
  const [sentence, setSentence] = useState(() => randomCopyMeSentence(level));
  const [speaking, setSpeaking] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [feedback, setFeedback] = useState<CopyMeFeedback | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const resetForNewSentence = () => {
    setTranscript("");
    setAudioBlob(null);
    setFeedback(null);
    setSaved(false);
    setError(null);
  };

  const newSentence = () => {
    setSentence((prev) => randomCopyMeSentence(level, prev));
    resetForNewSentence();
  };

  const playSentence = async () => {
    setSpeaking(true);
    await speak(sentence, { rate: 0.95 });
    setSpeaking(false);
  };

  const handleRecordingStop = ({ transcript, blob }: { transcript: string; blob: Blob | null }) => {
    setTranscript(transcript);
    setAudioBlob(blob);
    setFeedback(null);
    setSaved(false);
  };

  const submit = async () => {
    if (!transcript.trim()) {
      setError("No speech was captured yet — record your repeat first.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const fb = await getCopyMeFeedback(sentence, transcript, level);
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

  const saveToHistory = async (fb: CopyMeFeedback) => {
    setSaving(true);
    setError(null);
    try {
      let audioUrl: string | undefined;
      if (audioBlob) {
        audioUrl = await uploadSessionAudio(audioBlob, "copy-me");
      }
      await saveSession({
        module: "copy-me",
        topic: sentence,
        transcript,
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
            <p className="text-xs uppercase tracking-wide text-cyan-300">Copy Me</p>
            <h2 className="mt-1 font-display text-xl font-semibold text-white">"{sentence}"</h2>
          </div>
          <button
            onClick={newSentence}
            className="shrink-0 rounded-full border border-ink-600 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-cyan-400 hover:text-cyan-300"
          >
            New Sentence
          </button>
        </div>
        <p className="mt-3 text-sm text-slate-400">
          Listen to the sentence, then record yourself repeating it exactly.
        </p>

        <button
          onClick={playSentence}
          disabled={speaking}
          className="mt-4 flex items-center gap-2 rounded-full bg-cyan-400/15 px-4 py-2 text-sm font-semibold text-cyan-300 transition hover:bg-cyan-400/25 disabled:cursor-not-allowed disabled:opacity-40"
        >
          🔊 {speaking ? "Speaking…" : "Play Sentence"}
        </button>
      </Card>

      <RecorderPanel maxSeconds={20} onStop={handleRecordingStop} />

      {error && <p className="text-sm text-rose-400">{error}</p>}

      <button
        onClick={submit}
        disabled={!transcript.trim() || loading}
        className="w-full rounded-xl bg-cyan-400 py-3 text-sm font-semibold text-ink-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {loading ? "Analyzing your repeat…" : "Submit for AI Feedback"}
      </button>

      {feedback && (
        <>
          <CopyMeFeedbackCard feedback={feedback} />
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
