import type {
  GDReport,
  GDTurn,
  ListeningFeedback,
  ListeningQuestion,
  SpeakingFeedback,
} from "../types";
import * as groq from "./groq";

// Thin wrappers kept so the pages don't need to change — everything below
// now calls Groq directly from the browser (see lib/groq.ts) instead of
// going through a serverless /api/groq route.

export function getSpeakingFeedback(topic: string, transcript: string) {
  return groq.speakingFeedback({ topic, transcript }) as Promise<SpeakingFeedback>;
}

export function generateListeningPassage(topic?: string) {
  return groq.listeningPassage({ topic }) as Promise<{ passage: string; title: string }>;
}

export function generateListeningQuestions(passage: string) {
  return groq.listeningQuestions({ passage }) as Promise<{ questions: ListeningQuestion[] }>;
}

export function evaluateListeningAnswers(
  passage: string,
  questions: ListeningQuestion[],
  answers: { questionId: string; studentAnswer: string }[]
) {
  return groq.listeningEvaluate({ passage, questions, answers }) as Promise<ListeningFeedback>;
}

export function gdOpening(topic: string) {
  return groq.gdOpening({ topic }) as Promise<{ moderator: string; participantA: string }>;
}

export function gdTurn(topic: string, transcriptSoFar: GDTurn[], studentText: string) {
  return groq.gdTurnHandler({ topic, transcriptSoFar, studentText }) as Promise<{
    participantB: string;
    moderatorFollowup: string;
  }>;
}

export function gdReport(topic: string, transcript: GDTurn[]) {
  return groq.gdReportHandler({ topic, transcript }) as Promise<GDReport>;
}
