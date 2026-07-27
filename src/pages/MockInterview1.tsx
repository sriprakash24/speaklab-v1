import { useState } from "react";
import Card from "../components/Card";
import { getInterviewAnswer, getInterviewHint, getInterviewKeywords } from "../lib/api";
import {
  appendQuestions,
  clearQuestions,
  deleteQuestion,
  getCachedAnswer,
  getCachedHint,
  getCachedKeywords,
  getStoredQuestions,
  parseQuestionsJSON,
  saveQuestions,
  setCachedAnswer,
  setCachedHint,
  setCachedKeywords,
  type MockInterviewQuestion,
} from "../lib/mockInterview";
import { useLevel } from "../context/LevelContext";
import { LEVELS } from "../lib/level";
import type { Level } from "../lib/level";

const EXAMPLE_JSON = `[
  { "question": "Tell me about yourself.", "category": "General" },
  { "question": "Why do you want to work here?" },
  "What is your biggest weakness?"
]`;

function QuestionCard({
  q,
  index,
  onDelete,
}: {
  q: MockInterviewQuestion;
  index: number;
  onDelete: (id: string) => void;
}) {
  const { level: globalLevel } = useLevel();
  const [activeLevel, setActiveLevel] = useState<Level>(globalLevel);
  const [answer, setAnswer] = useState<string[] | null>(() => getCachedAnswer(q.id, globalLevel));
  const [answerLoading, setAnswerLoading] = useState(false);
  const [answerError, setAnswerError] = useState<string | null>(null);
  const [context, setContext] = useState("");

  const [helperTab, setHelperTab] = useState<"hint" | "keywords" | null>(null);
  const [hintPoints, setHintPoints] = useState<string[] | null>(null);
  const [keywords, setKeywords] = useState<string[] | null>(null);
  const [helperLoading, setHelperLoading] = useState(false);
  const [helperError, setHelperError] = useState<string | null>(null);

  const selectLevel = (level: Level) => {
    setActiveLevel(level);
    setAnswer(getCachedAnswer(q.id, level));
    setAnswerError(null);
    // Hints/keywords are level-specific too — reset until re-opened.
    setHelperTab(null);
    setHintPoints(getCachedHint(q.id, level));
    setKeywords(getCachedKeywords(q.id, level));
  };

  const generateAnswer = async (regenerate = false) => {
    const trimmedContext = context.trim();
    // Only use the cache for plain (no personal-context) generations — once the
    // student adds their own details, always ask fresh so the answer reflects
    // what they typed rather than a stale generic answer.
    if (!regenerate && !trimmedContext) {
      const cached = getCachedAnswer(q.id, activeLevel);
      if (cached) {
        setAnswer(cached);
        return;
      }
    }
    setAnswerLoading(true);
    setAnswerError(null);
    try {
      const { answer: lines } = await getInterviewAnswer(q.question, q.category, activeLevel, trimmedContext || undefined);
      setAnswer(lines);
      if (!trimmedContext) {
        setCachedAnswer(q.id, activeLevel, lines);
      }
    } catch (e: any) {
      setAnswerError(e.message || "Couldn't generate an answer right now.");
    } finally {
      setAnswerLoading(false);
    }
  };

  const toggleHelper = async (tab: "hint" | "keywords") => {
    if (helperTab === tab) {
      setHelperTab(null);
      return;
    }
    setHelperTab(tab);
    setHelperError(null);

    const cached = tab === "hint" ? getCachedHint(q.id, activeLevel) : getCachedKeywords(q.id, activeLevel);
    if (cached) {
      if (tab === "hint") setHintPoints(cached);
      else setKeywords(cached);
      return;
    }

    setHelperLoading(true);
    try {
      if (tab === "hint") {
        const { points } = await getInterviewHint(q.question, q.category, activeLevel);
        setHintPoints(points);
        setCachedHint(q.id, activeLevel, points);
      } else {
        const { keywords: kw } = await getInterviewKeywords(q.question, q.category, activeLevel);
        setKeywords(kw);
        setCachedKeywords(q.id, activeLevel, kw);
      }
    } catch (e: any) {
      setHelperError(e.message || "Couldn't load that right now.");
    } finally {
      setHelperLoading(false);
    }
  };

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-cyan-300">
            Question {index + 1}
            {q.category ? ` · ${q.category}` : ""}
          </p>
          <p className="mt-1 text-sm font-medium text-slate-100">{q.question}</p>
        </div>
        <button
          onClick={() => onDelete(q.id)}
          title="Remove this question"
          className="shrink-0 rounded-full px-2 py-1 text-xs text-slate-500 hover:text-rose-400"
        >
          ✕
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 rounded-full border border-ink-600/60 bg-ink-900/60 p-1">
          {LEVELS.map((l) => (
            <button
              key={l.value}
              onClick={() => selectLevel(l.value)}
              className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                activeLevel === l.value
                  ? "bg-cyan-400 text-ink-950"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>

        <button
          onClick={() => toggleHelper("hint")}
          className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
            helperTab === "hint"
              ? "bg-cyan-400/15 text-cyan-300"
              : "border border-ink-600 text-slate-400 hover:text-slate-200"
          }`}
        >
          💡 Hint
        </button>
        <button
          onClick={() => toggleHelper("keywords")}
          className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
            helperTab === "keywords"
              ? "bg-cyan-400/15 text-cyan-300"
              : "border border-ink-600 text-slate-400 hover:text-slate-200"
          }`}
        >
          🔑 Keywords
        </button>
      </div>

      {helperTab && (
        <div className="mt-3 rounded-xl border border-cyan-400/30 bg-ink-950/40 p-3">
          {helperLoading && <p className="text-xs text-slate-400">Thinking of something useful…</p>}
          {!helperLoading && helperError && <p className="text-xs text-rose-400">{helperError}</p>}
          {!helperLoading && !helperError && helperTab === "hint" && hintPoints && (
            <ul className="space-y-1.5">
              {hintPoints.map((p, i) => (
                <li key={i} className="flex gap-2 text-sm text-slate-200">
                  <span className="text-cyan-300">•</span>
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          )}
          {!helperLoading && !helperError && helperTab === "keywords" && keywords && (
            <div className="flex flex-wrap gap-2">
              {keywords.map((k, i) => (
                <span
                  key={i}
                  className="rounded-full border border-cyan-400/40 bg-cyan-400/10 px-2.5 py-1 text-xs font-medium text-cyan-200"
                >
                  {k}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="mt-3 border-t border-ink-700/60 pt-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            AI sample answer ({LEVELS.find((l) => l.value === activeLevel)?.label})
          </p>
          {answer && !answerLoading && (
            <button
              onClick={() => generateAnswer(true)}
              className="text-xs font-medium text-cyan-300 hover:underline"
            >
              Regenerate
            </button>
          )}
        </div>

        {!answerLoading && (
          <div className="mt-2">
            <textarea
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder={`Add your own details so the answer fits you (optional) — e.g. "I'm a final-year B.Tech CSE student" or "I have 2 years as a retail cashier"`}
              rows={2}
              className="w-full rounded-lg border border-ink-600/50 bg-ink-950/60 px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Optional — used to personalize the answer below instead of a generic one.
            </p>
          </div>
        )}

        {!answer && !answerLoading && (
          <button
            onClick={() => generateAnswer(false)}
            className="mt-2 w-full rounded-xl bg-cyan-400 py-2.5 text-sm font-semibold text-ink-950 hover:bg-cyan-300"
          >
            ✨ Generate AI Answer
          </button>
        )}

        {answerLoading && <p className="mt-2 text-sm text-slate-400">Writing a sample answer…</p>}
        {!answerLoading && answerError && <p className="mt-2 text-sm text-rose-400">{answerError}</p>}

        {!answerLoading && answer && (
          <ol className="mt-2 space-y-1.5">
            {answer.map((line, i) => (
              <li key={i} className="flex gap-2 text-sm text-slate-200">
                <span className="text-cyan-300">{i + 1}.</span>
                <span>{line}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Card>
  );
}

export default function MockInterview1() {
  const [questions, setQuestions] = useState<MockInterviewQuestion[]>(() => getStoredQuestions());
  const [jsonInput, setJsonInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showInput, setShowInput] = useState(questions.length === 0);

  const handleLoad = (mode: "replace" | "append") => {
    setError(null);
    try {
      const parsed = parseQuestionsJSON(jsonInput);
      if (mode === "replace") {
        saveQuestions(parsed);
        setQuestions(parsed);
      } else {
        appendQuestions(parsed);
        setQuestions(getStoredQuestions());
      }
      setJsonInput("");
      setShowInput(false);
    } catch (e: any) {
      setError(e.message || "Couldn't read that JSON.");
    }
  };

  const handleDelete = (id: string) => {
    deleteQuestion(id);
    setQuestions(getStoredQuestions());
  };

  const handleClearAll = () => {
    if (!window.confirm("Remove all saved questions and generated answers? This can't be undone.")) return;
    clearQuestions();
    setQuestions([]);
    setShowInput(true);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
      <div>
        <h1 className="font-display text-lg font-bold text-white">Mock Interview 1</h1>
        <p className="mt-1 text-sm text-slate-400">
          Paste your interview questions as JSON. Everything is saved only in this browser
          (localStorage) — nothing is uploaded.
        </p>
      </div>

      {questions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowInput((s) => !s)}
            className="rounded-full border border-ink-600 px-3 py-1.5 text-xs font-medium text-slate-400 hover:border-cyan-400 hover:text-cyan-300"
          >
            {showInput ? "Hide paste box" : "+ Add more questions"}
          </button>
          <button
            onClick={handleClearAll}
            className="rounded-full border border-ink-600 px-3 py-1.5 text-xs font-medium text-slate-400 hover:border-rose-400 hover:text-rose-300"
          >
            Clear all
          </button>
        </div>
      )}

      {showInput && (
        <Card>
          <p className="text-xs uppercase tracking-wide text-cyan-300">Paste questions (JSON)</p>
          <textarea
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            placeholder={EXAMPLE_JSON}
            rows={7}
            className="mt-2 w-full rounded-lg border border-ink-600/50 bg-ink-950/60 px-3 py-2 font-mono text-xs text-slate-200 placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
          />
          <p className="mt-1.5 text-[11px] text-slate-500">
            Accepts a plain array of strings, or objects like{" "}
            <code className="text-slate-400">{`{"question": "...", "category": "..."}`}</code>.
          </p>
          {error && <p className="mt-2 text-sm text-rose-400">{error}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={() => handleLoad("replace")}
              className="rounded-xl bg-cyan-400 px-4 py-2 text-sm font-semibold text-ink-950 hover:bg-cyan-300"
            >
              Load Questions
            </button>
            {questions.length > 0 && (
              <button
                onClick={() => handleLoad("append")}
                className="rounded-xl border border-cyan-400/50 px-4 py-2 text-sm font-semibold text-cyan-300 hover:bg-cyan-400/10"
              >
                Add to Existing List
              </button>
            )}
          </div>
        </Card>
      )}

      {questions.length === 0 && !showInput && (
        <p className="text-sm text-slate-400">No questions yet — paste some JSON above to get started.</p>
      )}

      <div className="space-y-3">
        {questions.map((q, i) => (
          <QuestionCard key={q.id} q={q} index={i} onDelete={handleDelete} />
        ))}
      </div>
    </div>
  );
}
