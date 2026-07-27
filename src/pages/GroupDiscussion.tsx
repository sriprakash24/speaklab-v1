import { useState } from "react";
import Card from "../components/Card";
import RecorderPanel from "../components/RecorderPanel";
import ScoreBar from "../components/ScoreBar";
import { gdHint, gdKeyPoints, gdOpening, gdReport, gdSampleAnswer, gdTurn } from "../lib/api";
import { saveSession, uploadSessionAudio } from "../lib/sessions";
import { speak, stopSpeaking } from "../lib/speech";
import { useLevel } from "../context/LevelContext";
import type { GDParticipantId, GDReport, GDTurn } from "../types";

const TOPICS = [
  "Should social media platforms verify every user's identity?",
  "Is remote work better than working from an office?",
  "Should college education be free for everyone?",
  "Is artificial intelligence a threat to jobs?",
  "Should plastic packaging be banned?",
];

const ROUNDS = 4;

const ALL_PARTICIPANTS: GDParticipantId[] = [
  "participantA",
  "participantB",
  "participantC",
  "participantD",
];

const speakerLabel: Record<GDTurn["speaker"], string> = {
  moderator: "🧑‍⚖️ Moderator",
  participantA: "🗣️ Participant A",
  participantB: "🗣️ Participant B",
  participantC: "🗣️ Participant C",
  participantD: "🗣️ Participant D",
  student: "🎓 You",
};

type Stage = "setup" | "opening" | "discussing" | "processing" | "report";

export default function GroupDiscussion() {
  const { level } = useLevel();
  const [topic, setTopic] = useState(TOPICS[0]);
  const [customTopic, setCustomTopic] = useState("");
  const [showCustomTopic, setShowCustomTopic] = useState(false);
  const [participantCount, setParticipantCount] = useState<3 | 4>(3);
  const [stage, setStage] = useState<Stage>("setup");
  const [turns, setTurns] = useState<GDTurn[]>([]);
  const [round, setRound] = useState(0);
  const [audioBlobs, setAudioBlobs] = useState<Blob[]>([]);
  const [report, setReport] = useState<GDReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // AI Hint / Key Points / Sample Answer helper panel shown before recording each turn.
  const [helperTab, setHelperTab] = useState<"hint" | "keywords" | "sample" | null>(null);
  const [hintPoints, setHintPoints] = useState<string[] | null>(null);
  const [keywords, setKeywords] = useState<string[] | null>(null);
  const [sampleLines, setSampleLines] = useState<string[] | null>(null);
  const [helperLoading, setHelperLoading] = useState(false);
  const [helperError, setHelperError] = useState<string | null>(null);

  // Moderator/participant voice narration — muted by default; the student
  // can unmute if they want to hear the discussion read aloud.
  const [muted, setMuted] = useState(true);
  const speakIfUnmuted = (text: string) => (muted ? Promise.resolve() : speak(text));
  const toggleMute = () => {
    setMuted((m) => {
      const next = !m;
      if (next) stopSpeaking();
      return next;
    });
  };

  const participantIds = ALL_PARTICIPANTS.slice(0, participantCount);

  const start = async () => {
    const activeTopic = customTopic.trim() || topic;
    setTopic(activeTopic);
    setError(null);
    setStage("opening");
    try {
      const { moderator, participantA } = await gdOpening(activeTopic, level, participantIds);
      const openingTurns: GDTurn[] = [
        { speaker: "moderator", text: moderator },
        { speaker: "participantA", text: participantA },
      ];
      setTurns(openingTurns);
      await speakIfUnmuted(moderator);
      await speakIfUnmuted(participantA);
      setStage("discussing");
    } catch (e: any) {
      setError(e.message || "Couldn't start the discussion.");
      setStage("setup");
    }
  };

  const handleStudentTurn = async ({
    transcript,
    blob,
  }: {
    transcript: string;
    blob: Blob | null;
  }) => {
    if (!transcript.trim()) {
      setError("No speech captured for this round — try recording again.");
      return;
    }
    setError(null);
    const studentTurn: GDTurn = { speaker: "student", text: transcript };
    const turnsWithStudent = [...turns, studentTurn];
    setTurns(turnsWithStudent);
    if (blob) setAudioBlobs((prev) => [...prev, blob]);
    setStage("processing");

    // Rotate which AI participant responds each round so everyone in the
    // group gets involved over the course of the discussion.
    const respondingParticipant = participantIds[(round + 1) % participantIds.length];

    try {
      const { participantResponse, moderatorFollowup } = await gdTurn(
        topic,
        turnsWithStudent,
        transcript,
        level,
        respondingParticipant
      );
      const nextTurns: GDTurn[] = [
        ...turnsWithStudent,
        { speaker: respondingParticipant, text: participantResponse },
        { speaker: "moderator", text: moderatorFollowup },
      ];
      setTurns(nextTurns);
      await speakIfUnmuted(participantResponse);
      await speakIfUnmuted(moderatorFollowup);

      const completedRounds = round + 1;
      setRound(completedRounds);

      // Hints/keywords are tied to the transcript so far — stale once a new
      // round starts, since the AI participants just said something new.
      setHelperTab(null);
      setHintPoints(null);
      setKeywords(null);
      setSampleLines(null);

      if (completedRounds >= ROUNDS) {
        await finish(nextTurns);
      } else {
        setStage("discussing");
      }
    } catch (e: any) {
      setError(e.message || "Couldn't continue the discussion.");
      setStage("discussing");
    }
  };

  const toggleHelper = async (tab: "hint" | "keywords" | "sample") => {
    if (helperTab === tab) {
      setHelperTab(null);
      return;
    }
    setHelperTab(tab);
    setHelperError(null);

    if (tab === "hint" && hintPoints) return;
    if (tab === "keywords" && keywords) return;
    if (tab === "sample" && sampleLines) return;

    setHelperLoading(true);
    try {
      if (tab === "hint") {
        const { points } = await gdHint(topic, turns, level);
        setHintPoints(points);
      } else if (tab === "keywords") {
        const { keywords: kw } = await gdKeyPoints(topic, turns, level);
        setKeywords(kw);
      } else {
        const { sample } = await gdSampleAnswer(topic, turns, level);
        setSampleLines(sample);
      }
    } catch (e: any) {
      setHelperError(e.message || "Couldn't load that right now.");
    } finally {
      setHelperLoading(false);
    }
  };

  const finish = async (finalTurns: GDTurn[]) => {
    setStage("processing");
    try {
      const rep = await gdReport(topic, finalTurns, level);
      setReport(rep);
      setStage("report");
      // Auto-save as soon as we have the AI's report, so the session is
      // never lost to a forgotten click.
      await saveToHistory(rep, finalTurns);
    } catch (e: any) {
      setError(e.message || "Couldn't generate the report.");
      setStage("report");
    }
  };

  const saveToHistory = async (report: GDReport, finalTurns: GDTurn[]) => {
    setSaving(true);
    setError(null);
    try {
      const audioUrls = await Promise.all(
        audioBlobs.map((blob) => uploadSessionAudio(blob, "group-discussion"))
      );
      const transcript = finalTurns.map((t) => `${speakerLabel[t.speaker]}: ${t.text}`).join("\n\n");
      await saveSession({
        module: "group-discussion",
        topic,
        transcript,
        audioUrl: audioUrls[0],
        audioUrls,
        score: null,
        feedback: report,
        level,
      });
      setSaved(true);
    } catch (e: any) {
      setError(e.message || "Couldn't save this session — check your connection.");
    } finally {
      setSaving(false);
    }
  };

  const resetAll = () => {
    setStage("setup");
    setTurns([]);
    setRound(0);
    setAudioBlobs([]);
    setReport(null);
    setSaved(false);
    setError(null);
    setHelperTab(null);
    setHintPoints(null);
    setKeywords(null);
    setSampleLines(null);
    setHelperError(null);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-6">
      {stage !== "setup" && (
        <div className="flex justify-end">
          <button
            onClick={toggleMute}
            className="flex items-center gap-1.5 rounded-full border border-ink-600 px-3 py-1.5 text-xs font-medium text-slate-400 hover:border-cyan-400 hover:text-cyan-300"
          >
            {muted ? "🔇 Voice muted" : "🔊 Voice on"}
          </button>
        </div>
      )}

      {stage === "setup" && (
        <Card>
          <p className="text-xs uppercase tracking-wide text-cyan-300">Group discussion topic</p>
          <select
            value={topic}
            onChange={(e) => {
              setTopic(e.target.value);
              setCustomTopic("");
            }}
            className="mt-2 w-full rounded-lg border border-ink-600/50 bg-ink-950/60 px-3 py-2 text-sm text-slate-200 focus:border-cyan-400 focus:outline-none"
          >
            {TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          {!showCustomTopic ? (
            <button
              onClick={() => setShowCustomTopic(true)}
              className="mt-2 text-xs font-medium text-cyan-300 hover:underline"
            >
              + Use my own topic instead
            </button>
          ) : (
            <input
              type="text"
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              placeholder="Type any topic, e.g. Should students wear uniforms?"
              className="mt-2 w-full rounded-lg border border-ink-600/50 bg-ink-950/60 px-3 py-2 text-sm text-slate-200 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          )}

          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Number of AI participants
            </p>
            <div className="flex gap-2">
              {[3, 4].map((n) => (
                <button
                  key={n}
                  onClick={() => setParticipantCount(n as 3 | 4)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    participantCount === n
                      ? "bg-cyan-400/15 text-cyan-300"
                      : "border border-ink-600 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {n} participants
                </button>
              ))}
            </div>
          </div>

          <p className="mt-3 text-sm text-slate-400">
            A Moderator and {participantCount} AI participants will discuss this topic with you for{" "}
            {ROUNDS} rounds, taking turns responding directly to what you say.
          </p>
          <button
            onClick={start}
            className="mt-4 w-full rounded-xl bg-cyan-400 py-3 text-sm font-semibold text-ink-950 hover:bg-cyan-300"
          >
            Start Discussion
          </button>
        </Card>
      )}

      {stage === "opening" && (
        <Card>
          <p className="text-sm text-slate-400">🔊 The moderator is introducing the topic…</p>
        </Card>
      )}

      {stage !== "setup" && turns.length > 0 && (
        <div className="space-y-3">
          {turns.map((t, i) => (
            <div
              key={i}
              className={`rounded-xl border p-3 text-sm ${
                t.speaker === "student"
                  ? "border-cyan-400/40 bg-cyan-400/5"
                  : "border-ink-600/50 bg-ink-800/50"
              }`}
            >
              <p className="mb-1 text-xs font-semibold text-slate-400">{speakerLabel[t.speaker]}</p>
              <p className="text-slate-200">{t.text}</p>
            </div>
          ))}
        </div>
      )}

      {error && <p className="text-sm text-rose-400">{error}</p>}

      {stage === "discussing" && (
        <Card>
          <p className="mb-2 text-xs uppercase tracking-wide text-cyan-300">
            Round {round + 1} of {ROUNDS} — your turn (30-45s)
          </p>

          <div className="mb-3 flex gap-2">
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
              🔑 Key Points
            </button>
            <button
              onClick={() => toggleHelper("sample")}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                helperTab === "sample"
                  ? "bg-cyan-400/15 text-cyan-300"
                  : "border border-ink-600 text-slate-400 hover:text-slate-200"
              }`}
            >
              📝 Sample Answer
            </button>
          </div>

          {helperTab && (
            <div className="mb-3 rounded-xl border border-cyan-400/30 bg-ink-950/40 p-3">
              {helperLoading && (
                <p className="text-xs text-slate-400">Thinking of something useful…</p>
              )}
              {!helperLoading && helperError && (
                <p className="text-xs text-rose-400">{helperError}</p>
              )}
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
              {!helperLoading && !helperError && helperTab === "sample" && sampleLines && (
                <>
                  <p className="mb-1.5 text-[11px] italic text-slate-500">
                    An example — use it as a guide, not a script to copy word for word.
                  </p>
                  <ol className="space-y-1.5">
                    {sampleLines.map((line, i) => (
                      <li key={i} className="flex gap-2 text-sm text-slate-200">
                        <span className="text-cyan-300">{i + 1}.</span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ol>
                </>
              )}
            </div>
          )}

          <RecorderPanel
            key={round}
            maxSeconds={45}
            onStop={handleStudentTurn}
            compact
            reviewBeforeSubmit
          />
        </Card>
      )}

      {stage === "processing" && (
        <Card>
          <p className="flex items-center gap-2 text-sm text-slate-400">
            <span className="flex items-end gap-[2px]">
              <span className="wave-bar h-3" />
              <span className="wave-bar h-4" />
              <span className="wave-bar h-2" />
            </span>
            The discussion is continuing…
          </p>
        </Card>
      )}

      {stage === "report" && report && (
        <>
          <Card>
            <h3 className="mb-3 font-display text-sm font-semibold text-slate-300">
              Group Discussion Report
            </h3>
            <div className="space-y-3">
              <ScoreBar label="Confidence" value={report.confidence} />
              <ScoreBar label="Relevance" value={report.relevance} />
              <ScoreBar label="Communication" value={report.communication} />
              <ScoreBar label="Idea Contribution" value={report.ideaContribution} />
            </div>
            <p className="mt-4 text-sm text-slate-300">{report.summary}</p>
          </Card>
          <Card className="border-cyan-400/30">
            <h3 className="mb-2 font-display text-sm font-semibold text-cyan-300">
              🎯 Tip for Next Time
            </h3>
            <p className="text-sm text-slate-200">{report.tip}</p>
          </Card>
          {saving && (
            <p className="text-center text-sm font-medium text-slate-400">Saving…</p>
          )}
          {saved && (
            <p className="text-center text-sm font-medium text-cyan-300">Saved ✓</p>
          )}
          {!saving && !saved && (
            <button
              onClick={() => saveToHistory(report, turns)}
              className="w-full rounded-xl border border-cyan-400/50 py-3 text-sm font-semibold text-cyan-300 hover:bg-cyan-400/10"
            >
              Retry Save
            </button>
          )}
          <button
            onClick={resetAll}
            className="w-full rounded-xl border border-ink-600 py-3 text-sm font-semibold text-slate-300 hover:border-cyan-400 hover:text-cyan-300"
          >
            New Discussion
          </button>
        </>
      )}
    </div>
  );
}
