import type { Level } from "./level";

// Short model sentences for the "Copy Me" module, grouped by level. Kept
// intentionally simple even at higher levels — the point of this module is
// clean repetition/pronunciation practice, not sentence complexity.
export const COPY_ME_SENTENCES: Record<Level, string[]> = {
  beginner: [
    "I like tea.",
    "I am a student.",
    "Today is Monday.",
    "This is my book.",
    "She is my friend.",
    "I am happy.",
    "He likes coffee.",
    "We live in a city.",
    "The cat is small.",
    "I go to school.",
  ],
  intermediate: [
    "I usually wake up early in the morning.",
    "She is studying for her exam next week.",
    "We are planning a trip to the mountains.",
    "He works at a hospital near his house.",
    "I have never been to Japan before.",
    "They are watching a movie right now.",
    "Could you please pass me the salt?",
    "My brother is learning to play the guitar.",
    "It usually rains a lot in July.",
    "I need to finish this report by Friday.",
  ],
  advanced: [
    "Despite the heavy rain, the team decided to continue the match.",
    "She's been juggling two jobs while finishing her degree.",
    "The negotiations broke down over a single disputed clause.",
    "I'd rather we addressed this issue before it escalates further.",
    "The committee unanimously approved the revised budget proposal.",
    "He speaks with a confidence that comes from years of practice.",
    "The results were, quite frankly, better than we'd anticipated.",
    "Given the circumstances, I think we handled it reasonably well.",
    "Her argument hinges on an assumption that isn't fully justified.",
    "The city has transformed remarkably over the past decade.",
  ],
};

export function randomCopyMeSentence(level: Level, exclude?: string): string {
  const pool = COPY_ME_SENTENCES[level];
  if (pool.length === 1) return pool[0];
  let next = pool[Math.floor(Math.random() * pool.length)];
  while (next === exclude) {
    next = pool[Math.floor(Math.random() * pool.length)];
  }
  return next;
}
