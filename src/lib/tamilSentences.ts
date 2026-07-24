import type { Level } from "./level";

export interface TamilSentence {
  tamil: string; // Tamil source sentence (shown to the student)
  english: string; // one natural reference translation (used as a hint for the AI grader, not shown up front)
}

// Short Tamil sentences with a reference English translation, grouped by
// level. Kept simple even at higher levels for the same reason
// copyMeSentences.ts does — the point here is translation confidence, not
// sentence complexity outrunning the student's vocabulary.
export const TAMIL_SENTENCES: Record<Level, TamilSentence[]> = {
  beginner: [
    { tamil: "நான் தண்ணீர் குடிக்கிறேன்.", english: "I drink water." },
    { tamil: "இது என் புத்தகம்.", english: "This is my book." },
    { tamil: "அவள் என் தோழி.", english: "She is my friend." },
    { tamil: "நான் மகிழ்ச்சியாக இருக்கிறேன்.", english: "I am happy." },
    { tamil: "இன்று திங்கள்கிழமை.", english: "Today is Monday." },
    { tamil: "நான் பள்ளிக்குச் செல்கிறேன்.", english: "I go to school." },
    { tamil: "அவன் காபி விரும்புகிறான்.", english: "He likes coffee." },
    { tamil: "பூனை சிறியது.", english: "The cat is small." },
    { tamil: "நாங்கள் ஒரு நகரத்தில் வசிக்கிறோம்.", english: "We live in a city." },
    { tamil: "நான் ஒரு மாணவன்.", english: "I am a student." },
  ],
  intermediate: [
    { tamil: "நான் வழக்கமாக காலையில் சீக்கிரம் எழுவேன்.", english: "I usually wake up early in the morning." },
    { tamil: "அவள் அடுத்த வாரம் தேர்வுக்குப் படித்துக் கொண்டிருக்கிறாள்.", english: "She is studying for her exam next week." },
    { tamil: "நாங்கள் மலைகளுக்குப் பயணம் திட்டமிடுகிறோம்.", english: "We are planning a trip to the mountains." },
    { tamil: "அவன் தன் வீட்டிற்கு அருகில் உள்ள மருத்துவமனையில் வேலை செய்கிறான்.", english: "He works at a hospital near his house." },
    { tamil: "நான் இதற்கு முன் ஜப்பானுக்குப் போனதே இல்லை.", english: "I have never been to Japan before." },
    { tamil: "தயவுசெய்து உப்பை எனக்குக் கொடுக்க முடியுமா?", english: "Could you please pass me the salt?" },
    { tamil: "என் தம்பி கிட்டார் வாசிக்கக் கற்றுக் கொண்டிருக்கிறான்.", english: "My brother is learning to play the guitar." },
    { tamil: "ஜூலை மாதத்தில் பொதுவாக நிறைய மழை பெய்யும்.", english: "It usually rains a lot in July." },
    { tamil: "நான் இந்த அறிக்கையை வெள்ளிக்கிழமைக்குள் முடிக்க வேண்டும்.", english: "I need to finish this report by Friday." },
    { tamil: "அவர்கள் இப்போது ஒரு படம் பார்த்துக் கொண்டிருக்கிறார்கள்.", english: "They are watching a movie right now." },
  ],
  advanced: [
    { tamil: "கனமழை பெய்தும், அணி போட்டியைத் தொடர முடிவு செய்தது.", english: "Despite the heavy rain, the team decided to continue the match." },
    { tamil: "பேச்சுவார்த்தைகள் ஒரே ஒரு சர்ச்சைக்குரிய விதியில் முறிந்தன.", english: "The negotiations broke down over a single disputed clause." },
    { tamil: "இந்த பிரச்சினை மேலும் தீவிரமடையும் முன் நாம் இதை கையாள வேண்டும் என்று நான் விரும்புகிறேன்.", english: "I'd rather we addressed this issue before it escalates further." },
    { tamil: "குழு திருத்தப்பட்ட பட்ஜெட் திட்டத்தை ஒருமனதாக அங்கீகரித்தது.", english: "The committee unanimously approved the revised budget proposal." },
    { tamil: "அவன் பல ஆண்டுகால பயிற்சியில் இருந்து வரும் நம்பிக்கையுடன் பேசுகிறான்.", english: "He speaks with a confidence that comes from years of practice." },
    { tamil: "நேர்மையாகச் சொன்னால், முடிவுகள் நாங்கள் எதிர்பார்த்ததை விட சிறப்பாக இருந்தன.", english: "The results were, quite frankly, better than we'd anticipated." },
    { tamil: "இந்த சூழ்நிலையைப் பொறுத்தவரை, நாம் இதை நியாயமான முறையில் கையாண்டோம் என்று நினைக்கிறேன்.", english: "Given the circumstances, I think we handled it reasonably well." },
    { tamil: "அவளுடைய வாதம் முழுமையாக நியாயப்படுத்தப்படாத ஒரு அனுமானத்தை சார்ந்துள்ளது.", english: "Her argument hinges on an assumption that isn't fully justified." },
    { tamil: "நகரம் கடந்த பத்தாண்டுகளில் குறிப்பிடத்தக்க அளவில் மாறியுள்ளது.", english: "The city has transformed remarkably over the past decade." },
    { tamil: "அவள் தன் பட்டப்படிப்பை முடிக்கும் போது இரண்டு வேலைகளை ஒருங்கே சமாளித்து வந்தாள்.", english: "She's been juggling two jobs while finishing her degree." },
  ],
};

export function randomTamilSentence(level: Level, exclude?: string): TamilSentence {
  const pool = TAMIL_SENTENCES[level];
  if (pool.length === 1) return pool[0];
  let next = pool[Math.floor(Math.random() * pool.length)];
  while (next.tamil === exclude) {
    next = pool[Math.floor(Math.random() * pool.length)];
  }
  return next;
}
