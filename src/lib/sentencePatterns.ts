import type { ExpansionStep, SentenceFrame, SentencePattern } from "../types";

// Each pattern is cumulative — Pattern 2 is Pattern 1 + one more slot, and so
// on — matching the enhancement doc's "Add When", "Add Because" progression.
// The goal is a repeatable shape the student can lean on, not a grammar rule.
export const SENTENCE_PATTERNS: SentencePattern[] = [
  {
    id: "p1",
    title: "Pattern 1",
    formula: "Who + Action + What",
    hint: "The simplest shape. Just say who did something, and what.",
    slots: [
      { key: "who", label: "Who", placeholder: "e.g. My friend" },
      { key: "action", label: "Action", placeholder: "e.g. is eating" },
      { key: "what", label: "What", placeholder: "e.g. rice" },
    ],
  },
  {
    id: "p2",
    title: "Pattern 2",
    formula: "Who + Action + What + Where",
    hint: "Now add a place — where did it happen?",
    slots: [
      { key: "who", label: "Who", placeholder: "e.g. My friend" },
      { key: "action", label: "Action", placeholder: "e.g. is eating" },
      { key: "what", label: "What", placeholder: "e.g. rice" },
      { key: "where", label: "Where", placeholder: "e.g. at home" },
    ],
  },
  {
    id: "p3",
    title: "Pattern 3",
    formula: "Who + Action + What + Where + When",
    hint: "Add time — when did it happen?",
    slots: [
      { key: "who", label: "Who", placeholder: "e.g. My friend" },
      { key: "action", label: "Action", placeholder: "e.g. is eating" },
      { key: "what", label: "What", placeholder: "e.g. rice" },
      { key: "where", label: "Where", placeholder: "e.g. at home" },
      { key: "when", label: "When", placeholder: "e.g. right now" },
    ],
  },
  {
    id: "p4",
    title: "Pattern 4",
    formula: "Who + Action + What + Where + When + Because",
    hint: "Add a reason — this is where sentences start to sound like real explanations.",
    slots: [
      { key: "who", label: "Who", placeholder: "e.g. My friend" },
      { key: "action", label: "Action", placeholder: "e.g. is eating" },
      { key: "what", label: "What", placeholder: "e.g. rice" },
      { key: "where", label: "Where", placeholder: "e.g. at home" },
      { key: "when", label: "When", placeholder: "e.g. right now" },
      { key: "because", label: "Because", placeholder: "e.g. she is hungry" },
    ],
  },
];

export function buildSentenceFromSlots(
  pattern: SentencePattern,
  values: Record<string, string>
): string {
  const who = values.who?.trim();
  const action = values.action?.trim();
  const what = values.what?.trim();
  const where = values.where?.trim();
  const when = values.when?.trim();
  const because = values.because?.trim();

  let sentence = [who, action, what].filter(Boolean).join(" ");
  if (pattern.slots.some((s) => s.key === "where") && where) sentence += ` ${where}`;
  if (pattern.slots.some((s) => s.key === "when") && when) sentence += `, ${when}`;
  if (pattern.slots.some((s) => s.key === "because") && because)
    sentence += `, because ${because}`;
  return sentence.trim();
}

// Sentence Expansion Game: start from a short base sentence, then grow it one
// question at a time (Where/When/Why/How) — the student never has to think
// about more than one new piece of information per step.
export const EXPANSION_STEPS: ExpansionStep[] = [
  { key: "where", question: "Where did this happen?" },
  { key: "when", question: "When did this happen?" },
  { key: "why", question: "Why did it happen? (or why does it matter?)" },
  { key: "how", question: "How did it happen, or how did it feel?" },
];

export const EXPANSION_BASE_SENTENCES = [
  "I ate rice.",
  "My friend called me.",
  "I went to college.",
  "She finished her work.",
  "We watched a movie.",
  "He bought a new phone.",
  "I met my teacher.",
  "They played cricket.",
];

// Reusable frames — short starters the student can reach for in any
// conversation without having to construct a sentence from scratch.
export const SENTENCE_FRAMES: SentenceFrame[] = [
  { id: "f1", starter: "I think...", hint: "Share an opinion about anything — a topic, a photo, a question." },
  { id: "f2", starter: "I like...", hint: "Say something you enjoy, and try adding a short reason." },
  { id: "f3", starter: "Because...", hint: "Practice giving a reason on its own — this is the hardest word for beginners to use naturally." },
  { id: "f4", starter: "Yesterday I...", hint: "Talk about something that already happened." },
  { id: "f5", starter: "Tomorrow I will...", hint: "Talk about a plan or something you expect to happen." },
];
