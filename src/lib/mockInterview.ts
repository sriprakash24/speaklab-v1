// Mock Interview 1 — fully client-side module.
//
// Questions are pasted in by the student as JSON and kept only in
// localStorage (no Firebase/server round-trip). AI-generated answers,
// hints, and keywords are cached per-question-per-level in localStorage
// too, so re-opening the tab (or re-viewing a question) doesn't re-spend
// API calls unless the student explicitly regenerates.

import type { Level } from "./level";

export interface MockInterviewQuestion {
  id: string;
  question: string;
  category?: string;
}

const QUESTIONS_KEY = "speaklab:mockInterview1:questions";
const ANSWERS_KEY = "speaklab:mockInterview1:answers";
const HINTS_KEY = "speaklab:mockInterview1:hints";
const KEYWORDS_KEY = "speaklab:mockInterview1:keywords";
const TAMIL_KEY = "speaklab:mockInterview1:tamil";

function readJSON<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors (e.g. private browsing / quota)
  }
}

export function getStoredQuestions(): MockInterviewQuestion[] {
  return readJSON<MockInterviewQuestion[]>(QUESTIONS_KEY, []);
}

function makeId(index: number) {
  return `q${Date.now()}_${index}`;
}

/** Accepts several loose JSON shapes so pasting is forgiving:
 *  - ["Question 1?", "Question 2?"]
 *  - [{ "question": "..." }, ...]
 *  - [{ "q": "...", "category": "..." }, ...]
 *  - [{ "text": "..." }, ...]
 *  Throws a friendly error message if it can't make sense of the input. */
export function parseQuestionsJSON(raw: string): MockInterviewQuestion[] {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error("That doesn't look like valid JSON — check for a missing bracket or comma.");
  }

  const arr = Array.isArray(data) ? data : (data as any)?.questions;
  if (!Array.isArray(arr)) {
    throw new Error('Expected a JSON array of questions, e.g. ["Tell me about yourself", ...]');
  }

  const parsed: MockInterviewQuestion[] = arr.map((item, i) => {
    if (typeof item === "string") {
      return { id: makeId(i), question: item.trim() };
    }
    if (item && typeof item === "object") {
      const question = (item.question ?? item.q ?? item.text ?? "").toString().trim();
      const category = item.category ? String(item.category) : undefined;
      return { id: makeId(i), question, category };
    }
    return { id: makeId(i), question: "" };
  });

  const cleaned = parsed.filter((p) => p.question.length > 0);
  if (cleaned.length === 0) {
    throw new Error("No questions found in that JSON.");
  }
  return cleaned;
}

/** Replaces the whole question set (used on paste/import). */
export function saveQuestions(questions: MockInterviewQuestion[]) {
  writeJSON(QUESTIONS_KEY, questions);
}

/** Adds to the existing question set instead of replacing it. */
export function appendQuestions(newQuestions: MockInterviewQuestion[]) {
  const existing = getStoredQuestions();
  writeJSON(QUESTIONS_KEY, [...existing, ...newQuestions]);
}

export function clearQuestions() {
  writeJSON(QUESTIONS_KEY, []);
  writeJSON(ANSWERS_KEY, {});
  writeJSON(HINTS_KEY, {});
  writeJSON(KEYWORDS_KEY, {});
  writeJSON(TAMIL_KEY, {});
}

export function deleteQuestion(id: string) {
  const remaining = getStoredQuestions().filter((q) => q.id !== id);
  writeJSON(QUESTIONS_KEY, remaining);
}

// ---------- Cached AI output (per question id, per level where relevant) ----------

type AnswersCache = Record<string, Partial<Record<Level, string[]>>>;
type HintsCache = Record<string, Partial<Record<Level, string[]>>>;
type KeywordsCache = Record<string, Partial<Record<Level, string[]>>>;

export function getCachedAnswer(id: string, level: Level): string[] | null {
  const cache = readJSON<AnswersCache>(ANSWERS_KEY, {});
  return cache[id]?.[level] ?? null;
}

export function setCachedAnswer(id: string, level: Level, answer: string[]) {
  const cache = readJSON<AnswersCache>(ANSWERS_KEY, {});
  cache[id] = { ...cache[id], [level]: answer };
  writeJSON(ANSWERS_KEY, cache);
}

export function getCachedHint(id: string, level: Level): string[] | null {
  const cache = readJSON<HintsCache>(HINTS_KEY, {});
  return cache[id]?.[level] ?? null;
}

export function setCachedHint(id: string, level: Level, points: string[]) {
  const cache = readJSON<HintsCache>(HINTS_KEY, {});
  cache[id] = { ...cache[id], [level]: points };
  writeJSON(HINTS_KEY, cache);
}

export function getCachedKeywords(id: string, level: Level): string[] | null {
  const cache = readJSON<KeywordsCache>(KEYWORDS_KEY, {});
  return cache[id]?.[level] ?? null;
}

export function setCachedKeywords(id: string, level: Level, keywords: string[]) {
  const cache = readJSON<KeywordsCache>(KEYWORDS_KEY, {});
  cache[id] = { ...cache[id], [level]: keywords };
  writeJSON(KEYWORDS_KEY, cache);
}

// Tamil translation is of the question itself, so it doesn't vary by level —
// cached once per question id.
type TamilCache = Record<string, string>;

export function getCachedTamil(id: string): string | null {
  const cache = readJSON<TamilCache>(TAMIL_KEY, {});
  return cache[id] ?? null;
}

export function setCachedTamil(id: string, tamil: string) {
  const cache = readJSON<TamilCache>(TAMIL_KEY, {});
  cache[id] = tamil;
  writeJSON(TAMIL_KEY, cache);
}
