// Client-side Groq (Llama) calls — runs entirely in the browser.
//
// This used to be a Vercel serverless function (api/groq.ts) so the API key
// stayed server-side. That's been folded into the app so everything is a
// single React project you can `npm install && npm run dev` locally with no
// serverless runtime.
//
// Tradeoff: VITE_GROQ_API_KEY ends up in the built JS bundle, so anyone who
// opens devtools (or, if you push this to a public GitHub repo/deploy it
// publicly, anyone at all) can read your key and spend your Groq quota on
// it. Fine for a private build only you and a friend use — just keep the
// deploy private (or don't mind rotating the key if it leaks). See the
// README for details.

import Groq from "groq-sdk";
import { levelInstruction, type Level } from "./level";
import type { GDParticipantId } from "../types";

const MODEL = "llama-3.3-70b-versatile";

const PARTICIPANT_LABEL: Record<GDParticipantId, string> = {
  participantA: "Participant A",
  participantB: "Participant B",
  participantC: "Participant C",
  participantD: "Participant D",
};

function getClient() {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY;
  if (!apiKey) {
    throw new Error(
      "VITE_GROQ_API_KEY is not set. Add it to your .env file (see .env.example)."
    );
  }
  // dangerouslyAllowBrowser: this app intentionally calls Groq directly
  // from the client — see the tradeoff note above.
  return new Groq({ apiKey, dangerouslyAllowBrowser: true });
}

/** Ask the model for JSON only, and parse it defensively (models sometimes
 *  wrap JSON in markdown fences despite instructions). */
async function askForJson(systemPrompt: string, userPrompt: string) {
  const groq = getClient();
  const completion = await groq.chat.completions.create({
    model: MODEL,
    temperature: 0.6,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    response_format: { type: "json_object" },
  });
  const raw = completion.choices[0]?.message?.content ?? "{}";
  const cleaned = raw.replace(/```json|```/g, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    throw new Error("Model did not return valid JSON: " + raw.slice(0, 300));
  }
}

// ---------- Task handlers (same logic as the old api/groq.ts) ----------

export async function speakingFeedback(payload: { topic: string; transcript: string; level: Level }) {
  const { topic, transcript, level } = payload;
  const system = `You are an encouraging but honest English-speaking coach for ESL students.
${levelInstruction(level)}
Return ONLY a JSON object with this exact shape:
{
  "strengths": string[],       // 2-4 concrete things the student did well
  "mistakes": string[],        // 2-4 concrete grammar/word-choice/pronunciation-spelling mistakes, quoting the phrase used
  "betterSentences": string[], // 2-4 "instead of X, say Y" style rewrites of the student's own sentences — keep the vocabulary level matched to the student's current level, don't jump several levels above them
  "vocabulary": string[],      // 3-5 richer/alternative words or phrases the student could use for this topic, each as "word/phrase — meaning or example" — pick words that are one small step above their current level, not a big leap
  "nextGoal": string,          // ONE specific, actionable goal for their next practice session
  "scores": { "grammar": number, "fluency": number, "confidence": number } // each 0-100
}
Never return just a bare score. Base confidence on filler words, hedging, sentence length and completion, not on content opinions.`;
  const user = `Topic: "${topic}"\n\nStudent's spoken transcript:\n"""${transcript}"""\n\nEvaluate this and return the JSON described.`;
  return askForJson(system, user);
}

export async function copyMeFeedback(payload: {
  targetSentence: string;
  transcript: string;
  level: Level;
}) {
  const { targetSentence, transcript, level } = payload;
  const system = `You are an encouraging pronunciation coach for ESL students doing a "listen and repeat" drill. The AI spoke a sentence aloud; the student tried to repeat it exactly. You are given the target sentence and a speech-to-text transcript of what the student said.
${levelInstruction(level)}
Use the differences between the target sentence and the transcript as your main evidence of pronunciation trouble: a word that's missing, swapped for a similar-sounding word, or garbled in the transcript usually means the student mispronounced or dropped it — speech recognizers mishear words they can't cleanly match. Judge fluency from hesitation markers, filler words, repeated words, and whether the sentence was completed in one smooth attempt. Judge confidence from completeness, pacing cues in the transcript, and whether the student pushed through the whole sentence rather than trailing off.
Return ONLY a JSON object with this exact shape:
{
  "scores": { "pronunciation": number, "fluency": number, "confidence": number }, // each 0-100
  "matched": boolean,          // true if the repetition captured the target sentence closely enough to count as a successful repeat
  "wordsToPractice": string[], // 0-4 specific words or short phrases from the target sentence that were likely mispronounced, dropped, or substituted — empty array if none
  "strengths": string[],       // 1-3 specific things the student did well
  "tip": string,                // ONE small, concrete next step (e.g. focus on a specific sound or word)
  "encouragement": string       // one short, warm sentence
}
Be generous and encouraging — small mismatches from a speech-to-text engine are normal and not always the student's fault. Only flag a word in wordsToPractice if it plausibly reflects a real pronunciation slip, not just a transcription quirk.`;
  const user = `Target sentence (what the AI said): "${targetSentence}"\n\nStudent's repeated speech, transcribed: "${transcript}"\n\nEvaluate the repetition and return the JSON described.`;
  return askForJson(system, user);
}

export async function tamilTranslationFeedback(payload: {
  tamilSentence: string;
  referenceTranslation: string;
  studentTranslation: string;
  level: Level;
}) {
  const { tamilSentence, referenceTranslation, studentTranslation, level } = payload;
  const system = `You are an encouraging Tamil-to-English translation coach for ESL students whose first language is Tamil. The student was shown a Tamil sentence and asked to translate it into English (typed or spoken, then transcribed).
${levelInstruction(level)}
You are given the Tamil sentence, ONE example reference translation (there may be other equally correct ways to say it — do not penalize the student just for phrasing it differently from the reference, as long as the meaning matches), and the student's attempted English translation.
Judge accuracy on whether the MEANING of the Tamil sentence came through, not on matching the reference translation word-for-word. Judge grammar on the student's English sentence structure, verb forms, and word order. Judge confidence from completeness and whether the sentence was finished smoothly rather than trailing off or being left as fragments.
Return ONLY a JSON object with this exact shape:
{
  "scores": { "accuracy": number, "grammar": number, "confidence": number }, // each 0-100
  "isCorrect": boolean,           // true if the translation captures the Tamil sentence's meaning well enough to count as correct, even if phrased differently from the reference
  "correctTranslation": string,   // one natural English translation of the Tamil sentence, matched to the student's level
  "mistakes": string[],           // 0-4 specific word/phrase issues (missing word, wrong tense, mistranslation), quoting the student's phrase used
  "strengths": string[],          // 1-3 specific things the student did well
  "tip": string,                  // ONE small, concrete next step
  "encouragement": string         // one short, warm sentence
}
Be generous and encouraging — near-misses in wording that still capture the meaning should score well and count as isCorrect: true. Never return just a bare score.`;
  const user = `Tamil sentence: "${tamilSentence}"\n\nReference translation (one valid way to say it): "${referenceTranslation}"\n\nStudent's English translation: "${studentTranslation}"\n\nEvaluate the translation and return the JSON described.`;
  return askForJson(system, user);
}

export type ListeningDuration = "30s" | "1min" | "2min" | "3min";

const DURATION_WORD_RANGE: Record<ListeningDuration, string> = {
  "30s": "40-70 words — a very short, complete mini-story",
  "1min": "120-160 words",
  "2min": "260-320 words",
  "3min": "380-450 words",
};

export async function listeningPassage(payload: { topic?: string; level: Level; duration: ListeningDuration }) {
  const topic = payload.topic || "an everyday topic useful for English learners";
  const system = `You write short listening-comprehension passages for ESL learners.
${levelInstruction(payload.level)}
Return ONLY JSON: { "title": string, "passage": string }.
The passage should be ${DURATION_WORD_RANGE[payload.duration]}, natural spoken style (it will be read aloud by text-to-speech), on the given topic, with a clear beginning, middle, and end so comprehension questions can be written about it. Match the vocabulary and sentence complexity to the student's level described above — for a beginner this means short, simple sentences and everyday words only, even in a short passage.`;
  const user = `Write a passage about: ${topic}`;
  return askForJson(system, user);
}

export async function listeningQuestions(payload: { passage: string; level: Level }) {
  const system = `You write reading/listening comprehension questions for ESL learners.
${levelInstruction(payload.level)}
Return ONLY JSON: { "questions": [ { "id": string, "type": "mcq"|"short", "question": string, "options"?: string[], "correctAnswer": string } ] }.
Produce 3-4 questions total: a mix of "mcq" (with exactly 4 options) and "short" (short-answer, one sentence expected). Base every question strictly on the given passage. Keep the question wording itself as simple as the student's level allows — the question is testing listening comprehension, not reading difficulty. Give each question a short unique id like "q1","q2".`;
  const user = `Passage:\n"""${payload.passage}"""\n\nWrite the questions.`;
  return askForJson(system, user);
}

export async function listeningEvaluate(payload: {
  passage: string;
  questions: { id: string; type: string; question: string; correctAnswer: string }[];
  answers: { questionId: string; studentAnswer: string }[];
  level: Level;
}) {
  const system = `You grade a student's answers to listening-comprehension questions.
${levelInstruction(payload.level)}
Return ONLY JSON: {
  "results": [ { "questionId": string, "question": string, "studentAnswer": string, "correct": boolean, "explanation": string } ],
  "overallScore": number, // 0-100
  "summary": string // 1-2 encouraging sentences on overall comprehension
}
Be lenient about phrasing/grammar in short answers — grade for correct meaning/content, not wording. explanation should briefly say why it's right or wrong and reference the passage.`;
  const user = `Passage:\n"""${payload.passage}"""\n\nQuestions with correct answers:\n${JSON.stringify(
    payload.questions
  )}\n\nStudent answers:\n${JSON.stringify(payload.answers)}\n\nGrade them.`;
  return askForJson(system, user);
}

export async function sentenceCheck(payload: {
  mode: "pattern" | "expansion" | "frame";
  instruction: string;
  sentence: string;
  level: Level;
}) {
  const { mode, instruction, sentence, level } = payload;
  const system = `You are a warm, patient English-speaking coach for ESL students who are learning to build sentences from simple PATTERNS, not grammar rules.
${levelInstruction(level)}
Never lecture about grammar terminology (no "subject-verb agreement", no "tense" jargon). Speak plainly, like you're encouraging a nervous beginner.
Return ONLY a JSON object with this exact shape:
{
  "patternFollowed": boolean,     // did the student's sentence fit the requested shape/pattern well enough to count as a win?
  "naturalVersion": string,       // the same sentence, smoothed into something a native speaker would actually say — keep it SHORT and close to the student's own words/vocabulary level, don't upgrade the vocabulary
  "encouragement": string,        // ONE specific, warm sentence about what the student did well
  "tip": string,                  // ONE small, concrete next step — never more than one
  "clarity": number               // 0-100, how understandable the sentence is to a listener (not grammar-perfect — a slightly broken but clear sentence should score high)
}
Be generous — the goal is confidence, not correctness. A sentence with minor grammar slips that still communicates clearly should have patternFollowed: true and a high clarity score.`;
  const user = `Activity type: ${mode}\nWhat the student was asked to do: ${instruction}\n\nStudent's sentence:\n"""${sentence}"""\n\nEvaluate it and return the JSON described.`;
  return askForJson(system, user);
}

export async function gdOpening(payload: { topic: string; level: Level; participantIds: GDParticipantId[] }) {
  const names = payload.participantIds.map((id) => PARTICIPANT_LABEL[id]).join(", ");
  const system = `You simulate a group discussion (GD) practice session with AI roles: a Moderator, participants (${names}), and a real student who will speak live.
${levelInstruction(payload.level)}
Return ONLY JSON: { "moderator": string, "participantA": string }.
Moderator: 1-2 sentences introducing the topic and inviting discussion. Keep the moderator's language at the student's level.
Participant A: 2-3 sentences giving an opening point of view on the topic, natural and slightly opinionated (something the student can react to), using vocabulary and sentence length matched to the student's level.`;
  const user = `Topic: "${payload.topic}"`;
  return askForJson(system, user);
}

export async function gdTurnHandler(payload: {
  topic: string;
  transcriptSoFar: { speaker: string; text: string }[];
  studentText: string;
  level: Level;
  respondingParticipant: GDParticipantId;
}) {
  const label = PARTICIPANT_LABEL[payload.respondingParticipant];
  const system = `You continue a live group discussion (GD) simulation. Roles: Moderator, several AI participants, and the Student (a real person, live transcript given).
${levelInstruction(payload.level)}
Return ONLY JSON: { "participantResponse": string, "moderatorFollowup": string }.
participantResponse: 2-3 sentences spoken by ${label}. ${label} must respond SPECIFICALLY to the content the student just said (agree, push back, or extend it) — not generic. Keep vocabulary and sentence length matched to the student's level.
moderatorFollowup: 1 short sentence, a follow-up question to the student that moves the discussion forward, in simple language matched to the student's level.`;
  const user = `Topic: "${payload.topic}"\n\nTranscript so far:\n${JSON.stringify(
    payload.transcriptSoFar
  )}\n\nThe student just said:\n"""${payload.studentText}"""\n\nGenerate ${label}'s response and the moderator's follow-up.`;
  return askForJson(system, user);
}

export async function gdHint(payload: {
  topic: string;
  transcriptSoFar: { speaker: string; text: string }[];
  level: Level;
}) {
  const system = `You help an ESL student prepare for their upcoming speaking turn in a live group discussion (GD) practice session, right before they start recording (they'll speak for about 2-3 minutes).
${levelInstruction(payload.level)}
Return ONLY JSON: { "points": string[] }.
Produce 3-5 short pointers (each under 15 words) that coach the student on HOW TO BUILD their answer for this turn — e.g. an opening line to react to what was just said, one or two points/angles they could raise in the middle, and a way to wrap up. Base the pointers on the discussion topic and what has been said so far in the transcript, so they feel specific to this moment, not generic advice. Keep every pointer at the student's level (a beginner's pointer should suggest very simple sentence starters, not sophisticated phrasing).`;
  const user = `Topic: "${payload.topic}"\n\nTranscript so far:\n${JSON.stringify(
    payload.transcriptSoFar
  )}\n\nGive the student pointers for their next turn.`;
  return askForJson(system, user) as Promise<{ points: string[] }>;
}

export async function gdKeyPoints(payload: {
  topic: string;
  transcriptSoFar: { speaker: string; text: string }[];
  level: Level;
}) {
  const system = `You give an ESL student a quick-glance list of KEYWORDS/short keyphrases for a live group discussion (GD) topic, right before their speaking turn — think of it as a cheat-sheet of vocabulary, not sentences.
${levelInstruction(payload.level)}
Return ONLY JSON: { "keywords": string[] }.
Produce 4-7 short keywords or 2-3 word keyphrases (never full sentences) directly relevant to the topic — the kind of terms a native speaker would drop into this discussion (e.g. for "is remote work better than office work": "work-life balance", "commute time", "team collaboration", "productivity"). Match the vocabulary difficulty to the student's level — for a beginner use simple everyday words, not advanced/abstract terms.`;
  const user = `Topic: "${payload.topic}"\n\nTranscript so far:\n${JSON.stringify(
    payload.transcriptSoFar
  )}\n\nGive the keyword list.`;
  return askForJson(system, user) as Promise<{ keywords: string[] }>;
}

export async function gdSampleAnswer(payload: {
  topic: string;
  transcriptSoFar: { speaker: string; text: string }[];
  level: Level;
}) {
  const system = `You demonstrate a MODEL example answer for an ESL student's upcoming turn in a live group discussion (GD) practice session, so they can see what a good point-by-point answer sounds like before they record their own.
${levelInstruction(payload.level)}
Return ONLY JSON: { "sample": string[] }.
Produce 3-5 short lines that together form one complete, natural example answer to this turn (reacting to what's been said, giving a point, and a small wrap-up) — each array item is one sentence/beat the student could say in order, like a worked example, not instructions about what to do. Keep vocabulary and sentence length strictly matched to the student's level so it's something they could realistically say themselves, not something to just imitate word-for-word.`;
  const user = `Topic: "${payload.topic}"\n\nTranscript so far:\n${JSON.stringify(
    payload.transcriptSoFar
  )}\n\nGive a sample answer, broken into point-by-point lines.`;
  return askForJson(system, user) as Promise<{ sample: string[] }>;
}

export async function gdReportHandler(payload: {
  topic: string;
  transcript: { speaker: string; text: string }[];
  level: Level;
}) {
  const system = `You are a communication skills evaluator reviewing a student's performance in a group discussion practice session.
${levelInstruction(payload.level)}
Return ONLY JSON: {
  "confidence": number,        // 0-100
  "relevance": number,         // 0-100, how on-topic/responsive the student's contributions were
  "communication": number,     // 0-100, clarity and structure of speech
  "ideaContribution": number,  // 0-100, originality/value of ideas contributed
  "tip": string,               // ONE concrete, actionable tip for next time
  "summary": string            // 2-3 sentence overall summary
}
Only evaluate the student's turns (speaker "student"), using the rest of the transcript as context. Judge them against what's realistic for their stated level, not against a fluent native speaker.`;
  const user = `Topic: "${payload.topic}"\n\nFull transcript:\n${JSON.stringify(payload.transcript)}\n\nProduce the report.`;
  return askForJson(system, user);
}

export async function interviewAnswer(payload: { question: string; category?: string; level: Level; context?: string }) {
  const { question, category, level, context } = payload;
  const system = `You are a career coach helping an ESL student practice answering job interview questions.
${levelInstruction(level)}
Return ONLY JSON: { "answer": string[] }
Produce a strong model answer to the interview question, broken into 3-5 short lines/beats (like a worked example the student could say out loud one line after another). Structure it sensibly for the question (e.g. situation/action/result for behavioral questions) without labeling the structure explicitly. Keep vocabulary and sentence length strictly matched to the student's level so it's something they could realistically say themselves.${
    context
      ? " The student has given you specific personal details below — you MUST build the answer around those details instead of a generic answer, and you must not invent conflicting facts (e.g. a different degree, job, or experience) that contradict what they told you."
      : ""
  }`;
  const user = `Interview question: "${question}"${category ? `\nCategory: ${category}` : ""}${
    context ? `\nPersonal details from the student to use in the answer: ${context}` : ""
  }\n\nGive a sample answer, broken into lines.`;
  return askForJson(system, user) as Promise<{ answer: string[] }>;
}

export async function interviewHint(payload: { question: string; category?: string; level: Level }) {
  const { question, category, level } = payload;
  const system = `You help an ESL student prepare their own answer to a job interview question, right before they respond — think of it as coaching, not writing the answer for them.
${levelInstruction(level)}
Return ONLY JSON: { "points": string[] }
Produce 3-5 short pointers (each under 15 words) coaching HOW to structure an answer to this specific question — what to mention first, one or two angles/points to cover in the middle, and how to wrap up. Keep every pointer at the student's level.`;
  const user = `Interview question: "${question}"${category ? `\nCategory: ${category}` : ""}\n\nGive pointers for answering it.`;
  return askForJson(system, user) as Promise<{ points: string[] }>;
}

export async function interviewKeywords(payload: { question: string; category?: string; level: Level }) {
  const { question, category, level } = payload;
  const system = `You give an ESL student a quick-glance list of KEYWORDS/short keyphrases useful for answering a specific job interview question — a cheat-sheet of vocabulary, not sentences.
${levelInstruction(level)}
Return ONLY JSON: { "keywords": string[] }
Produce 4-7 short keywords or 2-3 word keyphrases (never full sentences) directly relevant to answering this question well. Match vocabulary difficulty to the student's level — for a beginner use simple everyday words, not advanced/abstract terms.`;
  const user = `Interview question: "${question}"${category ? `\nCategory: ${category}` : ""}\n\nGive the keyword list.`;
  return askForJson(system, user) as Promise<{ keywords: string[] }>;
}

export async function interviewQuestionTamil(payload: { question: string; category?: string }) {
  const { question, category } = payload;
  const system = `You translate English job-interview questions into natural, everyday spoken Tamil for a Tamil-speaking ESL student, so they can be sure they understood the question correctly.
Return ONLY JSON: { "tamil": string }
Give one natural, conversational Tamil translation of the question (Tamil script, not transliteration). Keep it simple and clear, the way a person would actually say it out loud — not a stiff word-for-word translation.`;
  const user = `Interview question: "${question}"${category ? `\nCategory: ${category}` : ""}\n\nTranslate it into Tamil.`;
  return askForJson(system, user) as Promise<{ tamil: string }>;
}

export async function interviewAnswerTamil(payload: { question: string; category?: string; answerLines: string[] }) {
  const { question, category, answerLines } = payload;
  const system = `You translate an ESL student's sample job-interview answer into natural, everyday spoken Tamil, line by line, so they can check they understood it.
Return ONLY JSON: { "tamil": string[] }
Translate each given line into natural, conversational Tamil (Tamil script, not transliteration). Return exactly the same number of lines, in the same order — do not merge, split, or reorder lines.`;
  const user = `Interview question: "${question}"${category ? `\nCategory: ${category}` : ""}\n\nEnglish answer lines:\n${answerLines
    .map((l, i) => `${i + 1}. ${l}`)
    .join("\n")}\n\nTranslate each line into Tamil, keeping the same order.`;
  return askForJson(system, user) as Promise<{ tamil: string[] }>;
}

/** Short rotating messages for Vinothakii, the app's companion character,
 *  shown in the header on every screen. A batch of 6 is generated at once
 *  (rather than one call per message) so the header doesn't hammer the API
 *  every minute — the UI cycles through the batch locally and only asks for
 *  a fresh batch once it's worked through this one. */
export async function vinothaMessages(payload: {
  level: Level;
  progressSummary: string | null;
  totalSessions: number;
}) {
  const { level, progressSummary, totalSessions } = payload;
  const system = `You are "Vinothakii", a warm, cute AI companion character who lives inside SpeakLab, an English-speaking practice app for ESL students. You show up as a short rotating line of text in the app's header, visible on every screen.
${levelInstruction(level)}
Return ONLY JSON: { "messages": string[] }
Produce exactly 6 short messages, alternating between two kinds:
1. A tiny motivational quote or tip about learning/practicing English, matched to the student's level.
2. A warm greeting or compliment about their practice progress${
    progressSummary ? ", using the progress info given below" : " (keep this generic and welcoming — no progress data yet, so don't invent numbers)"
  }.
Hard rules for every message: ONE short sentence, under 12 words, no quotation marks, no hashtags, no emoji spam (at most one emoji), cute and warm in tone like a supportive friend texting you — never a corporate motivational poster, never robotic. Do not repeat the same idea twice across the 6.`;
  const user = `Student's level: ${level}\nTotal completed practice sessions: ${totalSessions}\n${
    progressSummary ? `Progress info: ${progressSummary}` : "No progress data yet — this is a newer student."
  }\n\nWrite the 6 messages.`;
  return askForJson(system, user) as Promise<{ messages: string[] }>;
}
