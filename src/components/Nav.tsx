import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useLevel } from "../context/LevelContext";
import { LEVELS } from "../lib/level";
import { getStoredVoiceURI, setStoredVoiceURI, speak, useAvailableVoices } from "../lib/speech";
import VinothaBar from "./VinothaBar";

const tabs = [
  { to: "/speaking", label: "Speaking" },
  { to: "/copy-me", label: "Copy Me" },
  { to: "/tamil-to-english", label: "Tamil → English" },
  { to: "/sentence-builder", label: "Sentence Builder" },
  { to: "/listening", label: "Listening" },
  { to: "/group-discussion", label: "Group Discussion" },
  { to: "/mock-interview-1", label: "Mock Interview 1" },
  { to: "/history", label: "Past Sessions" },
];

function LevelSwitcher() {
  const { level, setLevel } = useLevel();
  return (
    <div
      className="flex items-center gap-1 rounded-full border border-ink-600/60 bg-ink-900/60 p-1"
      title="Sets how the AI evaluates and generates content across every module"
    >
      {LEVELS.map((l) => (
        <button
          key={l.value}
          onClick={() => setLevel(l.value)}
          className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
            level === l.value
              ? "bg-cyan-400 text-ink-950"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}

function VoicePicker() {
  const voices = useAvailableVoices();
  const [voiceURI, setVoiceURI] = useState<string>(() => getStoredVoiceURI() || "");
  const [previewing, setPreviewing] = useState(false);

  if (voices.length === 0) return null;

  // English voices first (most relevant for this app), then everything else,
  // each alphabetized by name.
  const englishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
  const otherVoices = voices.filter((v) => !v.lang.toLowerCase().startsWith("en"));
  const sortedVoices = [...englishVoices, ...otherVoices].sort((a, b) =>
    a.lang === b.lang ? a.name.localeCompare(b.name) : 0
  );

  const handleChange = (uri: string) => {
    setVoiceURI(uri);
    setStoredVoiceURI(uri || null);
  };

  const preview = async () => {
    setPreviewing(true);
    await speak("Hello! This is how I sound when reading your practice passages.");
    setPreviewing(false);
  };

  return (
    <div
      className="flex items-center gap-1.5 rounded-full border border-ink-600/60 bg-ink-900/60 py-1 pl-3 pr-1"
      title="Choose which voice reads passages and AI dialogue aloud — the list shows every voice available on this device/browser"
    >
      <span className="text-xs text-slate-400">🔊</span>
      <select
        value={voiceURI}
        onChange={(e) => handleChange(e.target.value)}
        className="max-w-[9rem] bg-transparent text-xs text-slate-300 focus:outline-none sm:max-w-[12rem]"
      >
        <option value="" className="bg-ink-900">
          Browser default
        </option>
        {sortedVoices.map((v) => (
          <option key={v.voiceURI} value={v.voiceURI} className="bg-ink-900">
            {v.name} ({v.lang})
          </option>
        ))}
      </select>
      <button
        onClick={preview}
        disabled={previewing}
        className="rounded-full px-2 py-1 text-xs font-semibold text-cyan-300 hover:bg-cyan-400/10 disabled:opacity-50"
      >
        {previewing ? "…" : "Test"}
      </button>
    </div>
  );
}

export default function Nav() {
  return (
    <header className="static sm:sticky sm:top-0 z-20 border-b border-ink-700/60 bg-ink-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="flex items-end gap-[2px]" aria-hidden>
            <span className="wave-bar h-3" />
            <span className="wave-bar h-4" />
            <span className="wave-bar h-2" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            Speak<span className="text-cyan-400">Lab</span>
          </span>
        </div>
        <nav className="flex flex-wrap items-center justify-end gap-1 text-sm">
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `rounded-full px-3 py-1.5 font-medium transition-colors ${
                  isActive
                    ? "bg-cyan-400/15 text-cyan-300"
                    : "text-slate-400 hover:text-slate-200"
                }`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex flex-wrap items-center gap-2">
          <LevelSwitcher />
          <VoicePicker />
        </div>
      </div>
      <VinothaBar />
    </header>
  );
}
