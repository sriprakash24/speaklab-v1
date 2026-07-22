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

const MODEL = "llama-3.3-70b-versatile";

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

export async function speakingFeedback(payload: { topic: string; transcript: string }) {
  const { topic, transcript } = payload;
  const system = `You are an encouraging but honest English-speaking coach for ESL students.
Return ONLY a JSON object with this exact shape:
{
  "strengths": string[],       // 2-4 concrete things the student did well
  "mistakes": string[],        // 2-4 concrete grammar/word-choice/pronunciation-spelling mistakes, quoting the phrase used
  "betterSentences": string[], // 2-4 "instead of X, say Y" style rewrites of the student's own sentences
  "vocabulary": string[],      // 3-5 richer/alternative words or phrases the student could use for this topic, each as "word/phrase — meaning or example"
  "nextGoal": string,          // ONE specific, actionable goal for their next practice session
  "scores": { "grammar": number, "fluency": number, "confidence": number } // each 0-100
}
Never return just a bare score. Base confidence on filler words, hedging, sentence length and completion, not on content opinions.`;
  const user = `Topic: "${topic}"\n\nStudent's spoken transcript:\n"""${transcript}"""\n\nEvaluate this and return the JSON described.`;
  return askForJson(system, user);
}

export async function listeningPassage(payload: { topic?: string }) {
  const topic = payload.topic || "an everyday topic useful for English learners";
  const system = `You write short listening-comprehension passages for ESL learners (intermediate level).
Return ONLY JSON: { "title": string, "passage": string }.
The passage should be 120-180 words, natural spoken style (it will be read aloud by text-to-speech), on the given topic, with a clear beginning, middle, and end so comprehension questions can be written about it.`;
  const user = `Write a passage about: ${topic}`;
  return askForJson(system, user);
}

export async function listeningQuestions(payload: { passage: string }) {
  const system = `You write reading/listening comprehension questions for ESL learners.
Return ONLY JSON: { "questions": [ { "id": string, "type": "mcq"|"short", "question": string, "options"?: string[], "correctAnswer": string } ] }.
Produce 3-4 questions total: a mix of "mcq" (with exactly 4 options) and "short" (short-answer, one sentence expected). Base every question strictly on the given passage. Give each question a short unique id like "q1","q2".`;
  const user = `Passage:\n"""${payload.passage}"""\n\nWrite the questions.`;
  return askForJson(system, user);
}

export async function listeningEvaluate(payload: {
  passage: string;
  questions: { id: string; type: string; question: string; correctAnswer: string }[];
  answers: { questionId: string; studentAnswer: string }[];
}) {
  const system = `You grade a student's answers to listening-comprehension questions.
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

export async function gdOpening(payload: { topic: string }) {
  const system = `You simulate a group discussion (GD) practice session with three AI roles: a Moderator, and two participants A and B, plus a real student who will speak live.
Return ONLY JSON: { "moderator": string, "participantA": string }.
Moderator: 1-2 sentences introducing the topic and inviting discussion.
Participant A: 2-3 sentences giving an opening point of view on the topic, natural and slightly opinionated (something the student can react to).`;
  const user = `Topic: "${payload.topic}"`;
  return askForJson(system, user);
}

export async function gdTurnHandler(payload: {
  topic: string;
  transcriptSoFar: { speaker: string; text: string }[];
  studentText: string;
}) {
  const system = `You continue a live group discussion (GD) simulation. Roles: Moderator, Participant A, Participant B, and the Student (a real person, live transcript given).
Return ONLY JSON: { "participantB": string, "moderatorFollowup": string }.
participantB: 2-3 sentences. Participant B must respond SPECIFICALLY to the content the student just said (agree, push back, or extend it) — not generic.
moderatorFollowup: 1 short sentence, a follow-up question to the student that moves the discussion forward.`;
  const user = `Topic: "${payload.topic}"\n\nTranscript so far:\n${JSON.stringify(
    payload.transcriptSoFar
  )}\n\nThe student just said:\n"""${payload.studentText}"""\n\nGenerate Participant B's response and the moderator's follow-up.`;
  return askForJson(system, user);
}

export async function gdReportHandler(payload: {
  topic: string;
  transcript: { speaker: string; text: string }[];
}) {
  const system = `You are a communication skills evaluator reviewing a student's performance in a group discussion practice session.
Return ONLY JSON: {
  "confidence": number,        // 0-100
  "relevance": number,         // 0-100, how on-topic/responsive the student's contributions were
  "communication": number,     // 0-100, clarity and structure of speech
  "ideaContribution": number,  // 0-100, originality/value of ideas contributed
  "tip": string,               // ONE concrete, actionable tip for next time
  "summary": string            // 2-3 sentence overall summary
}
Only evaluate the student's turns (speaker "student"), using the rest of the transcript as context.`;
  const user = `Topic: "${payload.topic}"\n\nFull transcript:\n${JSON.stringify(payload.transcript)}\n\nProduce the report.`;
  return askForJson(system, user);
}
