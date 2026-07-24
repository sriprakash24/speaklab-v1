import { useCallback, useEffect, useRef, useState } from "react";

function getRecognitionCtor(): { new (): SpeechRecognition } | null {
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getRecognitionCtor() !== null;
}

interface UseSpeechRecognitionOptions {
  onFinalChunk?: (chunk: string) => void;
}

/**
 * Live speech-to-text via the Web Speech API. Keeps a running transcript
 * (finalized text + current interim text) and exposes start/stop/reset.
 * Chrome/Edge only — Safari/Firefox do not implement SpeechRecognition.
 */
export function useSpeechRecognition(options: UseSpeechRecognitionOptions = {}) {
  const [isListening, setIsListening] = useState(false);
  const [finalText, setFinalText] = useState("");
  const [interimText, setInterimText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const onFinalChunkRef = useRef(options.onFinalChunk);
  onFinalChunkRef.current = options.onFinalChunk;

  const supported = isSpeechRecognitionSupported();

  const start = useCallback(() => {
    if (!supported) {
      setError("Speech recognition isn't supported in this browser. Try Chrome or Edge.");
      return;
    }
    setError(null);
    const Ctor = getRecognitionCtor()!;
    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcriptPiece = result[0]?.transcript ?? "";
        if (result.isFinal) {
          setFinalText((prev) => {
            const next = prev ? `${prev} ${transcriptPiece}`.trim() : transcriptPiece.trim();
            return next;
          });
          onFinalChunkRef.current?.(transcriptPiece.trim());
        } else {
          interim += transcriptPiece;
        }
      }
      setInterimText(interim);
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      setError(event.error === "no-speech" ? null : `Mic error: ${event.error}`);
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimText("");
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  }, [supported]);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  const reset = useCallback(() => {
    setFinalText("");
    setInterimText("");
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  return {
    supported,
    isListening,
    transcript: [finalText, interimText].filter(Boolean).join(" ").trim(),
    finalText,
    interimText,
    error,
    start,
    stop,
    reset,
    setFinalText,
  };
}

/**
 * Records microphone audio as a Blob (webm/opus) for upload to Storage,
 * independent of the live speech-to-text recognizer above (both can use
 * the mic at the same time).
 */
export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const start = useCallback(async () => {
    setError(null);
    setAudioBlob(null);
    chunksRef.current = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setAudioBlob(blob);
        streamRef.current?.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch (err) {
      setError("Couldn't access the microphone. Check browser permissions.");
    }
  }, []);

  const stop = useCallback(() => {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  }, []);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return { isRecording, audioBlob, error, start, stop, setAudioBlob };
}

/** Speak text aloud via the Speech Synthesis API. Resolves when speech ends. */
export const VOICE_STORAGE_KEY = "speaklab:voiceURI";

export function getStoredVoiceURI(): string | null {
  try {
    return window.localStorage.getItem(VOICE_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredVoiceURI(uri: string | null) {
  try {
    if (uri) window.localStorage.setItem(VOICE_STORAGE_KEY, uri);
    else window.localStorage.removeItem(VOICE_STORAGE_KEY);
  } catch {
    // ignore storage errors (e.g. private browsing)
  }
}

/** All voices this browser/device currently offers. Chrome loads voices
 *  asynchronously on first use, so this subscribes to the "voiceschanged"
 *  event and re-reads the list when it fires. */
export function useAvailableVoices(): SpeechSynthesisVoice[] {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.onvoiceschanged = load;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  return voices;
}

export function speak(text: string, opts: { rate?: number } = {}): Promise<void> {
  return new Promise((resolve) => {
    if (!("speechSynthesis" in window)) {
      resolve();
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = opts.rate ?? 1;
    const storedURI = getStoredVoiceURI();
    if (storedURI) {
      const match = window.speechSynthesis
        .getVoices()
        .find((v) => v.voiceURI === storedURI);
      if (match) utterance.voice = match;
    }
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    window.speechSynthesis.speak(utterance);
  });
}

export function stopSpeaking() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}
