import { useState } from "react";
import Card from "../components/Card";
import RecorderPanel from "../components/RecorderPanel";
import ScoreBar from "../components/ScoreBar";
import {
  evaluateListeningAnswers,
  generateListeningPassage,
  generateListeningQuestions,
  type ListeningDuration,
} from "../lib/api";
import { saveSession } from "../lib/sessions";
import { speak, stopSpeaking } from "../lib/speech";
import { useLevel } from "../context/LevelContext";
import type { ListeningFeedback, ListeningQuestion } from "../types";

const TOPICS = [
  "a short travel story",
  "a workplace situation",
  "an interesting science fact",
  "a cultural tradition",
  "a personal achievement story",
  "an environmental issue",
];

const DURATIONS: { value: ListeningDuration; label: string }[] = [
  { value: "30s", label: "~30 sec" },
  { value: "1min", label: "~1 min" },
  { value: "2min", label: "~2 min" },
  { value: "3min", label: "~3 min" },
];

// Sensible starting point per level — beginners start on the shortest,
// simplest stories and can move up manually as they get comfortable.
const DEFAULT_DURATION: Record<string, ListeningDuration> = {
  beginner: "30s",
  intermediate: "1min",
  advanced: "2min",
};

type Stage = "idle" | "passage" | "questions" | "results";

export default function Listening() {
  const { level } = useLevel();
  const [stage, setStage] = useState<Stage>("idle");
  const [duration, setDuration] = useState<ListeningDuration>(DEFAULT_DURATION[level]);
  const [customTopic, setCustomTopic] = useState("");
  const [showCustomTopic, setShowCustomTopic] = useState(false);
  const [title, setTitle] = useState("");
  const [passage, setPassage] = useState("");
  const [questions, setQuestions] = useState<ListeningQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [voiceQId, setVoiceQId] = useState<string | null>(null);
  const [results, setResults] = useState<ListeningFeedback | null>(null);
  const [speaking, setSpeakingNow] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    stopSpeaking();
    setStage("idle");
    setTitle("");
    setPassage("");
    setQuestions([]);
    setAnswers({});
    setResults(null);
    setSaved(false);
    setError(null);
  };

  const generate = async () => {
    setError(null);
    setLoading("passage");
    try {
      const topic = customTopic.trim() || TOPICS[Math.floor(Math.random() * TOPICS.length)];
      const { title, passage } = await generateListeningPassage(topic, level, duration);
      setTitle(title);
      setPassage(passage);
      setStage("passage");
    } catch (e: any) {
      setError(e.message || "Couldn't generate a passage.");
    } finally {
      setLoading(null);
    }
  };

  const playPassage = async () => {
    setSpeakingNow(true);
    await speak(passage);
    setSpeakingNow(false);
  };

  const getQuestions = async () => {
    setError(null);
    setLoading("questions");
    try {
      const { questions } = await generateListeningQuestions(passage, level);
      setQuestions(questions);
      setStage("questions");
    } catch (e: any) {
      setError(e.message || "Couldn't generate questions.");
    } finally {
      setLoading(null);
    }
  };

  const submitAnswers = async () => {
    setError(null);
    setLoading("evaluate");
    try {
      const answerList = questions.map((q) => ({
        questionId: q.id,
        studentAnswer: answers[q.id] || "",
      }));
      const feedback = await evaluateListeningAnswers(passage, questions, answerList, level);
      setResults(feedback);
      setStage("results");
      // Auto-save as soon as we have the AI's evaluation, so the session is
      // never lost to a forgotten click.
      await saveToHistory(feedback);
    } catch (e: any) {
      setError(e.message || "Couldn't evaluate your answers.");
    } finally {
      setLoading(null);
    }
  };

  const saveToHistory = async (results: ListeningFeedback) => {
    setSaving(true);
    setError(null);
    try {
      const transcript = `PASSAGE: ${title}\n${passage}\n\nQ&A:\n${questions
        .map((q, i) => `${i + 1}. ${q.question}\nAnswer: ${answers[q.id] || ""}`)
        .join("\n")}`;
      await saveSession({
        module: "listening",
        topic: title || "Listening passage",
        transcript,
        score: results.overallScore,
        feedback: results,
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
        <p className="text-xs uppercase tracking-wide text-cyan-300">Listening practice</p>
        <h2 className="mt-1 font-display text-xl font-semibold text-white">
          {title || "Generate a passage to begin"}
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          The AI writes a short passage, reads it aloud, then quizzes your comprehension.
        </p>

        {stage === "idle" && (
          <>
            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Story length
              </p>
              <div className="flex flex-wrap gap-2">
                {DURATIONS.map((d) => (
                  <button
                    key={d.value}
                    onClick={() => setDuration(d.value)}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                      duration === d.value
                        ? "bg-cyan-400/15 text-cyan-300"
                        : "border border-ink-600 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                Starting short and moving up gradually makes listening much easier to build confidence with.
              </p>
            </div>

            {!showCustomTopic ? (
              <button
                onClick={() => setShowCustomTopic(true)}
                className="mt-3 text-xs font-medium text-cyan-300 hover:underline"
              >
                + Use my own topic instead
              </button>
            ) : (
              <input
                type="text"
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                placeholder="Type any topic, e.g. A trip to the market"
                className="mt-3 w-full rounded-lg border border-ink-600/50 bg-ink-950/60 px-3 py-2 text-sm text-slate-200 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            )}
          </>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={generate}
            disabled={loading === "passage"}
            className="rounded-full bg-cyan-400 px-4 py-2 text-sm font-semibold text-ink-950 hover:bg-cyan-300 disabled:opacity-40"
          >
            {loading === "passage" ? "Writing passage…" : stage === "idle" ? "Generate Passage" : "New Passage"}
          </button>
          {stage !== "idle" && (
            <button
              onClick={reset}
              className="rounded-full border border-ink-600 px-4 py-2 text-sm text-slate-300 hover:border-cyan-400 hover:text-cyan-300"
            >
              Reset
            </button>
          )}
        </div>
      </Card>

      {passage && (
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-sm font-semibold text-slate-300">Passage</h3>
            <button
              onClick={playPassage}
              disabled={speaking}
              className="rounded-full border border-cyan-400/50 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-400/10 disabled:opacity-50"
            >
              {speaking ? "🔊 Playing…" : "▶ Play Aloud"}
            </button>
          </div>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-300">{passage}</p>
          {stage === "passage" && (
            <button
              onClick={getQuestions}
              disabled={loading === "questions"}
              className="mt-4 w-full rounded-xl bg-cyan-400 py-2.5 text-sm font-semibold text-ink-950 hover:bg-cyan-300 disabled:opacity-40"
            >
              {loading === "questions" ? "Writing questions…" : "I've listened — Show Questions"}
            </button>
          )}
        </Card>
      )}

      {error && <p className="text-sm text-rose-400">{error}</p>}

      {(stage === "questions" || stage === "results") && questions.length > 0 && (
        <div className="space-y-4">
          {questions.map((q, i) => {
            const result = results?.results.find((r) => r.questionId === q.id);
            return (
              <Card key={q.id} className={result ? (result.correct ? "border-cyan-400/40" : "border-rose-400/40") : ""}>
                <p className="text-sm font-medium text-slate-200">
                  {i + 1}. {q.question}
                </p>
                {q.type === "mcq" && q.options ? (
                  <div className="mt-3 space-y-2">
                    {q.options.map((opt) => (
                      <label
                        key={opt}
                        className="flex items-center gap-2 rounded-lg border border-ink-600/50 px-3 py-2 text-sm text-slate-300 hover:border-cyan-400/40"
                      >
                        <input
                          type="radio"
                          name={q.id}
                          value={opt}
                          checked={answers[q.id] === opt}
                          disabled={stage === "results"}
                          onChange={() => setAnswers((a) => ({ ...a, [q.id]: opt }))}
                        />
                        {opt}
                      </label>
                    ))}
                  </div>
                ) : (
                  <div className="mt-3 space-y-2">
                    <input
                      type="text"
                      value={answers[q.id] || ""}
                      disabled={stage === "results"}
                      onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                      placeholder="Type your answer, or use voice below…"
                      className="w-full rounded-lg border border-ink-600/50 bg-ink-950/60 px-3 py-2 text-sm text-slate-200 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                    {stage !== "results" && (
                      <>
                        <button
                          onClick={() => setVoiceQId(voiceQId === q.id ? null : q.id)}
                          className="text-xs font-medium text-cyan-300 hover:underline"
                        >
                          {voiceQId === q.id ? "Hide voice answer" : "🎤 Answer by voice instead"}
                        </button>
                        {voiceQId === q.id && (
                          <RecorderPanel
                            compact
                            maxSeconds={30}
                            onStop={({ transcript }) => {
                              setAnswers((a) => ({ ...a, [q.id]: transcript }));
                              setVoiceQId(null);
                            }}
                          />
                        )}
                      </>
                    )}
                  </div>
                )}
                {result && (
                  <p className={`mt-3 text-xs ${result.correct ? "text-cyan-300" : "text-rose-400"}`}>
                    {result.correct ? "✔ Correct — " : "✘ Not quite — "}
                    {result.explanation}
                  </p>
                )}
              </Card>
            );
          })}

          {stage === "questions" && (
            <button
              onClick={submitAnswers}
              disabled={loading === "evaluate"}
              className="w-full rounded-xl bg-cyan-400 py-3 text-sm font-semibold text-ink-950 hover:bg-cyan-300 disabled:opacity-40"
            >
              {loading === "evaluate" ? "Checking your answers…" : "Submit Answers"}
            </button>
          )}
        </div>
      )}

      {results && (
        <>
          <Card>
            <h3 className="mb-2 font-display text-sm font-semibold text-slate-300">
              Overall Comprehension
            </h3>
            <ScoreBar label="Score" value={results.overallScore} />
            <p className="mt-3 text-sm text-slate-300">{results.summary}</p>
          </Card>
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
              onClick={() => saveToHistory(results)}
              className="w-full rounded-xl border border-cyan-400/50 py-3 text-sm font-semibold text-cyan-300 hover:bg-cyan-400/10"
            >
              Retry Save
            </button>
          )}
        </>
      )}
    </div>
  );
}
