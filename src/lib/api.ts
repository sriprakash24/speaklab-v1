import type {
  CopyMeFeedback,
  GDReport,
  GDTurn,
  GDParticipantId,
  ListeningFeedback,
  ListeningQuestion,
  SentenceBuilderFeedback,
  SpeakingFeedback,
  TamilToEnglishFeedback,
} from "../types";
import type { Level } from "./level";
import * as groq from "./groq";
import type { ListeningDuration } from "./groq";

// Thin wrappers kept so the pages don't need to change — everything below
// now calls Groq directly from the browser (see lib/groq.ts) instead of
// going through a serverless /api/groq route.

export function getSpeakingFeedback(topic: string, transcript: string, level: Level) {
  return groq.speakingFeedback({ topic, transcript, level }) as Promise<SpeakingFeedback>;
}

export function getCopyMeFeedback(targetSentence: string, transcript: string, level: Level) {
  return groq.copyMeFeedback({ targetSentence, transcript, level }) as Promise<CopyMeFeedback>;
}

export function getTamilTranslationFeedback(
  tamilSentence: string,
  referenceTranslation: string,
  studentTranslation: string,
  level: Level
) {
  return groq.tamilTranslationFeedback({
    tamilSentence,
    referenceTranslation,
    studentTranslation,
    level,
  }) as Promise<TamilToEnglishFeedback>;
}

export function generateListeningPassage(topic: string | undefined, level: Level, duration: ListeningDuration) {
  return groq.listeningPassage({ topic, level, duration }) as Promise<{ passage: string; title: string }>;
}

export function generateListeningQuestions(passage: string, level: Level) {
  return groq.listeningQuestions({ passage, level }) as Promise<{ questions: ListeningQuestion[] }>;
}

export function evaluateListeningAnswers(
  passage: string,
  questions: ListeningQuestion[],
  answers: { questionId: string; studentAnswer: string }[],
  level: Level
) {
  return groq.listeningEvaluate({ passage, questions, answers, level }) as Promise<ListeningFeedback>;
}

export function checkSentence(
  mode: "pattern" | "expansion" | "frame",
  instruction: string,
  sentence: string,
  level: Level
) {
  return groq.sentenceCheck({ mode, instruction, sentence, level }) as Promise<SentenceBuilderFeedback>;
}

export function gdOpening(topic: string, level: Level, participantIds: GDParticipantId[]) {
  return groq.gdOpening({ topic, level, participantIds }) as Promise<{
    moderator: string;
    participantA: string;
  }>;
}

export function gdTurn(
  topic: string,
  transcriptSoFar: GDTurn[],
  studentText: string,
  level: Level,
  respondingParticipant: GDParticipantId
) {
  return groq.gdTurnHandler({
    topic,
    transcriptSoFar,
    studentText,
    level,
    respondingParticipant,
  }) as Promise<{
    participantResponse: string;
    moderatorFollowup: string;
  }>;
}

export function gdReport(topic: string, transcript: GDTurn[], level: Level) {
  return groq.gdReportHandler({ topic, transcript, level }) as Promise<GDReport>;
}

export function gdHint(topic: string, transcriptSoFar: GDTurn[], level: Level) {
  return groq.gdHint({ topic, transcriptSoFar, level }) as Promise<{ points: string[] }>;
}

export function gdKeyPoints(topic: string, transcriptSoFar: GDTurn[], level: Level) {
  return groq.gdKeyPoints({ topic, transcriptSoFar, level }) as Promise<{ keywords: string[] }>;
}

export function gdSampleAnswer(topic: string, transcriptSoFar: GDTurn[], level: Level) {
  return groq.gdSampleAnswer({ topic, transcriptSoFar, level }) as Promise<{ sample: string[] }>;
}

export function getInterviewAnswer(question: string, category: string | undefined, level: Level, context?: string) {
  return groq.interviewAnswer({ question, category, level, context }) as Promise<{ answer: string[] }>;
}

export function getInterviewHint(question: string, category: string | undefined, level: Level) {
  return groq.interviewHint({ question, category, level }) as Promise<{ points: string[] }>;
}

export function getInterviewKeywords(question: string, category: string | undefined, level: Level) {
  return groq.interviewKeywords({ question, category, level }) as Promise<{ keywords: string[] }>;
}

export function getInterviewQuestionTamil(question: string, category: string | undefined) {
  return groq.interviewQuestionTamil({ question, category }) as Promise<{ tamil: string }>;
}

export function getInterviewAnswerTamil(question: string, category: string | undefined, answerLines: string[]) {
  return groq.interviewAnswerTamil({ question, category, answerLines }) as Promise<{ tamil: string[] }>;
}

export type { ListeningDuration };
