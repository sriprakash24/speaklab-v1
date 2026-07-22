import { useState } from "react";
import Card from "../components/Card";
import RecorderPanel from "../components/RecorderPanel";
import SpeakingFeedbackCard from "../components/SpeakingFeedbackCard";
import { getSpeakingFeedback } from "../lib/api";
import { saveSession, uploadSessionAudio } from "../lib/sessions";
import type { SpeakingFeedback } from "../types";

const TOPICS = [
  "Tell me about yourself",
  "Artificial Intelligence",
  "My College",
  "A book or movie that changed your perspective",
  "Your favorite way to spend a weekend",
  "A challenge you overcame",
  "Climate change and what individuals can do",
  "Your dream job and why",
  "The importance of learning a new language",
  "A skill you'd like to master",
];

export default function Speaking() {
  const [topic, setTopic] = useState(TOPICS[0]);
  const [transcript, setTranscript] = useState("");
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [feedback, setFeedback] = useState<SpeakingFeedback | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const newTopic = () => {
    let next = topic;
    while (next === topic) next = TOPICS[Math.floor(Math.random() * TOPICS.length)];
    setTopic(next);
    setTranscript("");
    setAudioBlob(null);
    setFeedback(null);
    setSaved(false);
    setError(null);
  };

  const handleRecordingStop = ({ transcript, blob }: { transcript: string; blob: Blob | null }) => {
    setTranscript(transcript);
    setAudioBlob(blob);
    setFeedback(null);
    setSaved(false);
  };

  const submit = async () => {
    if (!transcript.trim()) {
      setError("No speech was captured yet — record your answer first.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const fb = await getSpeakingFeedback(topic, transcript);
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

  const saveToHistory = async (fb: SpeakingFeedback) => {
    setSaving(true);
    setError(null);
    try {
      let audioUrl: string | undefined;
      if (audioBlob) {
        audioUrl = await uploadSessionAudio(audioBlob, "speaking");
      }
      await saveSession({
        module: "speaking",
        topic,
        transcript,
        audioUrl,
        score: fb.scores,
        feedback: fb,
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
            <p className="text-xs uppercase tracking-wide text-cyan-300">Speaking topic</p>
            <h2 className="mt-1 font-display text-xl font-semibold text-white">{topic}</h2>
          </div>
          <button
            onClick={newTopic}
            className="shrink-0 rounded-full border border-ink-600 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-cyan-400 hover:text-cyan-300"
          >
            New Topic
          </button>
        </div>
        <p className="mt-3 text-sm text-slate-400">
          Speak for up to 2 minutes. Your speech is transcribed live as you talk.
        </p>
      </Card>

      <RecorderPanel maxSeconds={120} onStop={handleRecordingStop} />

      {error && <p className="text-sm text-rose-400">{error}</p>}

      <button
        onClick={submit}
        disabled={!transcript.trim() || loading}
        className="w-full rounded-xl bg-cyan-400 py-3 text-sm font-semibold text-ink-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {loading ? "Analyzing your speech…" : "Submit for AI Feedback"}
      </button>

      {feedback && (
        <>
          <SpeakingFeedbackCard feedback={feedback} />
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
