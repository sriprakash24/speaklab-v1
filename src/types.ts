export type ModuleType = "speaking" | "listening" | "group-discussion";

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

export interface GDTurn {
  speaker: "moderator" | "participantA" | "participantB" | "student";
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

export interface PracticeSession {
  id?: string;
  sessionId: string; // local anonymous session id grouping this student's activity
  module: ModuleType;
  createdAt: number;
  topic: string;
  transcript: string; // full transcript text (student speech, or full GD transcript)
  audioUrl?: string;
  audioUrls?: string[]; // used when a module records multiple clips (e.g. each GD round)
  score?: Scores | number | null;
  feedback: SpeakingFeedback | ListeningFeedback | GDReport | Record<string, unknown>;
}
