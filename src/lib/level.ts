// Shared "level" concept (Beginner / Intermediate / Advanced).
//
// This is a single global setting (not per-module) so switching it in the
// Nav bar changes how the AI evaluates and generates content everywhere:
// Speaking, Listening, Group Discussion, and Sentence Builder.

export type Level = "beginner" | "intermediate" | "advanced";

export const LEVELS: { value: Level; label: string }[] = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

export const LEVEL_STORAGE_KEY = "speaklab:level";

export function isLevel(value: unknown): value is Level {
  return value === "beginner" || value === "intermediate" || value === "advanced";
}

export function getStoredLevel(): Level {
  if (typeof window === "undefined") return "beginner";
  const stored = window.localStorage.getItem(LEVEL_STORAGE_KEY);
  return isLevel(stored) ? stored : "beginner";
}

/** Instruction text injected into every AI system prompt so evaluation and
 *  generation difficulty always matches the student's current level. */
export function levelInstruction(level: Level): string {
  switch (level) {
    case "beginner":
      return `The student is at an ABSOLUTE BEGINNER level. Use only the simplest everyday words and short sentences. Broken English is expected and normal — missing articles ("a", "the"), wrong verb tense, word order mistakes, direct translation from their first language. Do NOT penalize these as if grading a fluent speaker. Judge only whether the meaning comes across, and keep every rewrite, question, or passage at basic vocabulary (simple present/past tense, common everyday words only, no idioms, no complex clauses).`;
    case "intermediate":
      return `The student is at an INTERMEDIATE level. They can hold an everyday conversation with decent common vocabulary, but still make mistakes with less common tenses, prepositions, and word choice. Expect longer sentences and some linking words ("because", "however", "for example"). Hold them to a moderate bar — correct real mistakes, but don't expect native-level nuance.`;
    case "advanced":
      return `The student is at an ADVANCED level, aiming for near-fluent, professional-level English. Hold them to a high bar: nuanced vocabulary, natural idiom use, complex sentence structures, and subtle grammar (articles, prepositions, conditionals, collocations). Give more precise, detailed feedback than you would for a beginner.`;
  }
}
