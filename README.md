# SpeakLab — AI Communication Practice (mini)

A standalone, single-session practice app with three modules: **Speaking Practice**,
**Listening Practice**, and **Group Discussion**, plus a **Past Sessions** history view.
React + Vite + TypeScript + Tailwind, the browser's own Web Speech API for STT/TTS,
Groq (Llama) for AI evaluation, Firestore for session/feedback data, and
Cloudinary's free tier for storing recorded audio clips.
No login — one anonymous local session id (stored in `localStorage`) groups a
student's sessions together. There's also a bare-bones `/admin` page (not linked
in the nav) that lists every session from every device — see "Admin view" below.

This is a **single React app** — there's no separate serverless function. The
Groq calls that used to live in `api/groq.ts` now happen directly from the
browser (`src/lib/groq.ts`). See "About the Groq key" below before you deploy
this anywhere public.

## 1. Prerequisites

- Node.js 18+
- A free [Groq API key](https://console.groq.com/keys)
- A free [Firebase project](https://console.firebase.google.com/) with **Firestore**
  enabled (Storage is no longer used/needed — see below)
- A free [Cloudinary account](https://cloudinary.com/users/register/free), with one
  **unsigned upload preset** (see step 4)
- Chrome or Edge (desktop or Android) — the Web Speech API's `SpeechRecognition`
  (live speech-to-text) is **not implemented in Safari or Firefox**. Text-to-speech
  works more broadly, but for a live session today, use Chrome.
- A mic-enabled device, served over `https://` or `localhost` (the browser blocks
  mic access on plain http)

## 2. Install

```bash
npm install
```

## 3. Configure environment variables

```bash
cp .env.example .env
```

Fill in the `VITE_FIREBASE_*` values from Firebase Console → Project settings →
your web app's config snippet, `VITE_GROQ_API_KEY` from console.groq.com, and the
two `VITE_CLOUDINARY_*` values from step 4 below.

## 4. Firebase + Cloudinary setup

**Firebase (session data + feedback):**
1. In Firebase Console, enable **Firestore Database** (start in production mode).
   Storage is **not** needed anymore — audio no longer goes there (see below).
2. Deploy `firestore.rules` (or paste into the console's Rules tab) — allows
   creating/reading `practiceSessions` docs, no update/delete. It has **no auth
   check**, fine for a couple of people you trust, not for a public app.
3. Firestore composite index: `listSessions()` filters by `sessionId` **and**
   orders by `createdAt`, which needs a composite index. The first time you load
   "Past Sessions", Firestore will throw an error in the browser console with a
   direct link to auto-create that index — click it once and it takes a minute
   to build.

**Cloudinary (audio storage, free tier — replaces Firebase Storage):**

Firebase Storage requires the paid Blaze plan, so recorded audio clips are
uploaded to Cloudinary instead, using an *unsigned* upload preset (no backend
or API secret needed):
1. Sign up free at cloudinary.com, then from the Dashboard copy your **Cloud
   name** (top-left).
2. Go to Settings (gear icon) → Upload → **Upload presets** → Add upload preset.
3. Set **Signing Mode** to `Unsigned`, give it a name, Save.
4. Put the cloud name and preset name into `.env` as `VITE_CLOUDINARY_CLOUD_NAME`
   and `VITE_CLOUDINARY_UPLOAD_PRESET`.

That's it — no server-side code needed, same as the old Storage setup. The
free tier covers 25 monthly credits (roughly 25GB of storage/bandwidth
combined), which is plenty for two people practicing.

`storage.rules` in this repo is now unused/legacy — safe to ignore or delete;
it's kept only so `firebase deploy` for Firestore rules doesn't complain about
a missing file if you'd previously deployed it.

## 5. Run it locally

```bash
npm run dev
```

That's it — no `vercel dev`, no separate API server. Vite serves the app and
the Groq calls go straight from the browser to Groq's API using
`VITE_GROQ_API_KEY` from your `.env`.

## 6. About the Groq key (read this before you deploy)

`VITE_GROQ_API_KEY` gets baked into the JS bundle that ships to the browser.
That means:

- Anyone who opens devtools → Network (or just views the bundle) on your
  deployed site can read the key.
- If you push this repo to a **public** GitHub repo, or deploy it somewhere
  public, that key is effectively public — anyone could copy it and run up
  usage on your Groq account, not just the friend you intend to share it with.
- The Firebase `VITE_FIREBASE_*` values are meant to be public client config
  (that's normal for Firebase) — the Groq key is not the same kind of value,
  it's a real API credential.

For a private build you and one friend use, with a **private** repo and a
deployment URL you don't publish anywhere, this is a reasonable tradeoff.
Two things worth doing regardless:
- Never commit a real key into `.env.example` or anywhere that goes to git —
  keep real values only in your local `.env` (already gitignored) and in
  your hosting provider's environment variable settings.
- If a key ever leaks (committed by mistake, pasted somewhere, shared in a
  chat, etc.), rotate it at console.groq.com — old keys can be revoked and
  new ones issued in a couple of clicks.

If you'd rather not expose the key at all, the cleanest fix is to put the
Groq call back behind a tiny server route (a Vercel/Netlify function, or any
one-route Express server) — happy to add that back if you change your mind.

## 7. Deploy

Any static host that can serve a Vite build works (Vercel, Netlify, GitHub
Pages, etc.) since there's no serverless function anymore:

```bash
npm run build
```

This outputs to `dist/`. Set `VITE_FIREBASE_*` and `VITE_GROQ_API_KEY` as
build-time environment variables on whatever platform you deploy to (they get
baked into the build, not read at runtime). Set the deploy visibility to
private/unlisted if you want to keep the Groq key from being reachable by
random visitors.

## How each module works

**Speaking Practice** — pick a topic (or "New Topic"), record up to 2 minutes.
Speech is transcribed live in-browser; the raw audio is uploaded to Cloudinary on
submit. The transcript goes to Groq, which returns strengths, mistakes, better-
sentence rewrites, vocabulary suggestions, a next-practice goal, and
grammar/fluency/confidence scores (0-100) — never a bare score.

**Listening Practice** — Groq writes a short passage, the browser speaks it aloud
(Speech Synthesis), then Groq writes 3-4 comprehension questions (MCQ + short
answer). Answer by typing or by voice per question. Groq grades the answers
leniently on meaning, with a brief explanation per question and an overall score.

**Group Discussion** — Groq plays a Moderator, Participant A, and Participant B.
The moderator opens the topic, Participant A gives an opening point, then for 4
rounds: you respond by voice (30-45s), Participant B replies specifically to what
you said, and the moderator asks a follow-up. At the end, Groq produces a report
(confidence, relevance, communication, idea contribution, one concrete tip). Each
round's audio clip is uploaded to Cloudinary; the full transcript and report are
saved to Firestore.

**Past Sessions** lists every saved session (all three modules) for this
browser's local session id, newest first, with transcript, saved score/feedback,
and audio playback.

**Admin view** (`/admin`, not linked in the nav bar) lists every saved session
from every browser/device that has used the app — not just the current one —
with the same transcript/feedback/audio playback as Past Sessions, plus a
filter to pick one student when more than one device has been used. It's
deliberately not a "real" admin panel: no login, no roles, nothing beyond a
Firestore query. The only thing guarding it is that people need to know the
URL. That's a fine tradeoff for "just me and one friend," but don't share the
`/admin` link publicly or post it anywhere a stranger could stumble on it —
anyone with the link can see all recordings and transcripts.

## Known limitations (by design, for a same-day build)

- No auth — sessions are grouped by a `localStorage` id, not a real account.
  Clearing browser storage starts a fresh history.
- Live STT requires Chrome/Edge; Safari/Firefox can still use TTS and typed
  answers, but not live voice transcription.
- Firestore rules are intentionally permissive (no auth to check against) —
  fine between a couple of trusted people, not for production use.
- `/admin` has no password — the URL itself is the only thing keeping it
  private. Anyone with the link sees every student's recordings/transcripts.
- The Groq API key ships in the client bundle (see section 6 above).
