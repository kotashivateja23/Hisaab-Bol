# Hisaab Bol (హిసాబ్ బోల్)

Voice-first daily wage and payment ledger in Telugu (Telangana), Hindi, Tamil, Marathi, and English for construction workers.

## Features

- **Hands-Free Wake Word (`OK Hisaab` / `Hey Hisaab`)**: Uses continuous Web Speech recognition (with regional equivalents like `హే హిసాబ్` / `ओके हिसाब`) and keep-alive wake support so the primary mic activates automatically—even when switching back or running in a backgrounded mobile tab.
- **Proactive Regional AI Assistant**: Suggests timely voice/chat prompts based on time of day and recent contractor activity (e.g., recording today's shift or checking pending balances) and speaks back in the selected regional language.
- **Monthly & Searchable Ledger**: Filter entries by calendar month with an instant earnings/payments/balance summary card, contractor/date search, and Firebase Auth + Cloud Firestore sync alongside offline local storage.

## Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Set `GEMINI_API_KEY` in your environment (or `.env`) for Gemini audio transcription (`gemini-3.5-transcribe`), multi-region NLU & assistant chat (`gemini-4-hydrogen`), and spoken TTS (`gemini-3.8-flash-lite-tts`).
3. Start the full-stack server on port 3000:
   ```bash
   npm run dev
   ```
4. Build for production and start:
   ```bash
   npm run build
   npm start
   ```

## Running with Docker Compose

1. Copy `.env.example` to `.env` and add your `GEMINI_API_KEY` (optional—offline/local parsing still works without it):
   ```bash
   cp .env.example .env
   ```
2. Start the Node.js development environment (exposes ports `3000`, `80`, and `8080` for standard web serving):
   ```bash
   docker compose up --build
   ```
3. Or build and run the production container via the `prod` profile:
   ```bash
   docker compose --profile prod up --build -d
   ```

## Keeping API Keys Out of GitHub

- `GEMINI_API_KEY` stays strictly server-side via environment variables or `.env` (all `.env*` files are gitignored).
- `firebase-applet-config.json` is gitignored so Firebase config keys are not pushed to GitHub. Copy `firebase-applet-config.example.json` to `firebase-applet-config.json` locally (or set `VITE_FIREBASE_*` in `.env`).
- If `firebase-applet-config.json` was already committed to an existing GitHub repository, untrack it from Git without deleting your local file:
  ```bash
  git rm --cached firebase-applet-config.json
  git commit -m "Remove firebase config with API key from Git tracking"
  git push
  ```

## Testing on an Android Phone

- Open the hosted HTTPS URL (or `http://<your-lan-ip>:3000` over local Wi-Fi — Chrome requires HTTPS for microphone access on non-localhost origins, or enable `chrome://flags/#unsafely-treat-insecure-origin-as-secure` for LAN testing).
- Tap the microphone button and tap **Allow** when Chrome asks for microphone permission.
- Toggle **OK / Hey Hisaab** wake mode to keep listening continuously; recognition pauses automatically while replies play so it never hears itself.
- Tap Chrome Menu → **Add to Home screen** to pin Hisaab Bol like a native app.

## Example Telugu & Mixed Phrases

- Wake Word: `OK Hisaab, రమేష్ దగ్గర కూలి ఏడు వందలు` or `Hey Hisaab`
- Shift + Payment: `ఈరోజు రమేష్ దగ్గర పని చేశా. కూలి ఏడు వందలు. రెండు వందలు ఇచ్చాడు.`
- Mixed Telugu-English: `రమేష్ దగ్గర కూలి seven hundred, two hundred ఇచ్చాడు.`
- Field Correction: `ఇచ్చింది రెండు వందలు`
- Ambiguous Payment: `రమేష్ మూడు వందలు` → `రమేష్ ఇచ్చాడు`
- Balance Check: `రమేష్ దగ్గర ఇంకా ఎంత రావాలి?`
- History Check: `రమేష్ దగ్గర నా పని, పేమెంట్ల వివరాలు చెప్పు`
- Replay Last Reply: `మళ్లీ చెప్పు`

