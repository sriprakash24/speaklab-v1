import { useEffect, useRef, useState } from "react";
import { useAudioRecorder, useSpeechRecognition } from "../lib/speech";

interface RecorderPanelProps {
  maxSeconds: number;
  onStop: (result: { transcript: string; blob: Blob | null }) => void;
  disabled?: boolean;
  compact?: boolean;
}

/** Formats seconds as m:ss */
function fmt(s: number) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

export default function RecorderPanel({
  maxSeconds,
  onStop,
  disabled,
  compact,
}: RecorderPanelProps) {
  const stt = useSpeechRecognition();
  const rec = useAudioRecorder();
  const [elapsed, setElapsed] = useState(0);
  const [active, setActive] = useState(false);
  const intervalRef = useRef<number | null>(null);
  const stoppedRef = useRef(false);

  const finishRecording = () => {
    if (stoppedRef.current) return;
    stoppedRef.current = true;
    stt.stop();
    rec.stop();
    setActive(false);
    if (intervalRef.current) window.clearInterval(intervalRef.current);
  };

  useEffect(() => {
    if (!active) return;
    if (elapsed >= maxSeconds) finishRecording();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed, active, maxSeconds]);

  // once the audio blob is finalized after stop(), report result upward
  useEffect(() => {
    if (!stoppedRef.current) return;
    if (rec.audioBlob === null && rec.isRecording) return;
    // small delay isn't necessary; MediaRecorder.onstop already fired by now
    onStop({ transcript: stt.transcript, blob: rec.audioBlob });
    stoppedRef.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rec.audioBlob]);

  const handleStart = async () => {
    stoppedRef.current = false;
    stt.reset();
    setElapsed(0);
    setActive(true);
    stt.start();
    await rec.start();
    intervalRef.current = window.setInterval(() => {
      setElapsed((e) => e + 1);
    }, 1000);
  };

  const handleStop = () => finishRecording();

  useEffect(() => {
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, []);

  return (
    <div className={compact ? "" : "rounded-xl border border-ink-600/50 bg-ink-900/60 p-4"}>
      {!stt.supported && (
        <p className="mb-2 text-xs text-amber-400">
          Live speech-to-text isn't supported in this browser — try Chrome or Edge on desktop or
          Android.
        </p>
      )}
      <div className="flex items-center gap-3">
        {!active ? (
          <button
            onClick={handleStart}
            disabled={disabled}
            className="flex items-center gap-2 rounded-full bg-cyan-400 px-4 py-2 text-sm font-semibold text-ink-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-ink-950" /> Record
          </button>
        ) : (
          <button
            onClick={handleStop}
            className="flex items-center gap-2 rounded-full bg-rose-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-400"
          >
            <span className="h-2.5 w-2.5 rounded-sm bg-white" /> Stop
          </button>
        )}
        {active && (
          <span className="flex items-end gap-[2px]" aria-hidden>
            <span className="wave-bar h-3" />
            <span className="wave-bar h-4" />
            <span className="wave-bar h-2" />
            <span className="wave-bar h-4" />
            <span className="wave-bar h-3" />
          </span>
        )}
        <span className="font-display text-sm text-slate-400">
          {fmt(elapsed)} / {fmt(maxSeconds)}
        </span>
      </div>

      {(stt.error || rec.error) && (
        <p className="mt-2 text-xs text-rose-400">{stt.error || rec.error}</p>
      )}

      <div className="mt-3 min-h-[3rem] rounded-lg bg-ink-950/60 p-3 text-sm text-slate-300">
        {stt.transcript || (
          <span className="text-slate-500">Your live transcript will appear here as you speak…</span>
        )}
      </div>
    </div>
  );
}
