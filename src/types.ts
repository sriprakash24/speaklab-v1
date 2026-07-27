import type { Level } from "./lib/level";

export type ModuleType =
  | "speaking"
  | "listening"
  | "group-discussion"
  | "sentence-builder"
  | "copy-me"
  | "tamil-to-english";
export type { Level };

export interface Scores {
  grammar: number; // 0-100
  fluency: number; // 0-100
  confidence: number; // 0-100
}

export interface SpeakingFeedback {
  strengths: string[];
  mistakes: string[];
  betterSentences: string[];
  vocabulary: string[];
  nextGoal: string;
  scores: Scores;
}

export interface CopyMeScores {
  pronunciation: number; // 0-100
  fluency: number; // 0-100
  confidence: number; // 0-100
}

/** Feedback shape for the Copy Me module (AI says a sentence, student
 *  repeats it). Deliberately centered on pronunciation/fluency/confidence
 *  rather than grammar — the student didn't compose the sentence, they're
 *  reproducing it. */
export interface CopyMeFeedback {
  scores: CopyMeScores;
  matched: boolean; // did the repetition capture the target sentence closely enough?
  wordsToPractice: string[]; // specific words/sounds that were mispronounced, dropped, or substituted
  strengths: string[]; // 1-3 things the student did well
  tip: string; // ONE small, concrete next step
  encouragement: string; // one short, warm line
}

export interface TamilToEnglishScores {
  accuracy: number; // 0-100, how faithfully the meaning was translated
  grammar: number; // 0-100
  confidence: number; // 0-100
}

/** Feedback shape for the Tamil → English module (a Tamil sentence is
 *  shown, the student translates it into English by typing or speaking).
 *  Centered on translation accuracy and grammar, since — unlike Copy Me —
 *  the student is composing the English themselves, not repeating it. */
export interface TamilToEnglishFeedback {
  scores: TamilToEnglishScores;
  isCorrect: boolean; // did the translation capture the meaning well enough to count as correct?
  correctTranslation: string; // one natural reference English translation
  mistakes: string[]; // 0-4 specific word/phrase issues in the student's translation
  strengths: string[]; // 1-3 things the student did well
  tip: string; // ONE small, concrete next step
  encouragement: string; // one short, warm line
}

export interface ListeningQuestion {
  id: string;
  type: "mcq" | "short";
  question: string;
  options?: string[];
  correctAnswer: string;
}

export interface ListeningAnswerResult {
  questionId: string;
  question: string;
  studentAnswer: string;
  correct: boolean;
  explanation: string;
}

export interface ListeningFeedback {
  results: ListeningAnswerResult[];
  overallScore: number; // 0-100
  summary: string;
}

export type GDParticipantId = "participantA" | "participantB" | "participantC" | "participantD";

export interface GDTurn {
  speaker: "moderator" | GDParticipantId | "student";
  text: string;
}

export interface GDReport {
  confidence: number;
  relevance: number;
  communication: number;
  ideaContribution: number;
  tip: string;
  summary: string;
}

export interface GDHint {
  points: string[]; // 3-5 short "what to say" pointers, level-matched, for the student's upcoming turn
}

export interface GDKeyPoints {
  keywords: string[]; // 4-7 short keyword/keyphrase chips the student can drop into their turn
}

export interface SentenceSlot {
  key: string; // e.g. "who"
  label: string; // e.g. "Who"
  placeholder: string; // e.g. "e.g. My friend"
}

export interface SentencePattern {
  id: string;
  title: string; // "Pattern 1"
  formula: string; // "Who + Action + What"
  hint: string;
  slots: SentenceSlot[];
}

export interface SentenceFrame {
  id: string;
  starter: string; // "I think..."
  hint: string;
}

export interface ExpansionStep {
  key: "where" | "when" | "why" | "how";
  question: string;
}

/** Shared feedback shape for every Sentence Builder sub-activity
 *  (pattern fill-in, expansion game, reusable frames). Deliberately
 *  lighter than SpeakingFeedback — this module teaches patterns, not
 *  grammar rules, so feedback stays encouraging and pattern-focused. */
export interface SentenceBuilderFeedback {
  patternFollowed: boolean;
  naturalVersion: string; // a smoother way to say the same sentence
  encouragement: string; // one specific, warm observation
  tip: string; // one small next step
  clarity: number; // 0-100, how understandable the sentence is
}

export interface PracticeSession {
  id?: string;
  sessionId: string; // local anonymous session id grouping this student's activity
  module: ModuleType;
  createdAt: number;
  topic: string;
  level?: Level; // which difficulty level this session was practiced at
  transcript: string; // full transcript text (student speech, or full GD transcript)
  audioUrl?: string;
  audioUrls?: string[]; // used when a module records multiple clips (e.g. each GD round)
  score?: Scores | CopyMeScores | TamilToEnglishScores | number | null;
  feedback:
    | SpeakingFeedback
    | ListeningFeedback
    | GDReport
    | SentenceBuilderFeedback
    | CopyMeFeedback
    | TamilToEnglishFeedback
    | Record<string, unknown>;
}
