# FixLens AI — Phase 1 Foundation

A responsive React + TypeScript starter for the FixLens AI visual inspection platform.

## Included in Phase 1
- Futuristic responsive dashboard and navigation
- Landing/overview screen
- Image upload, drag-and-drop, validation, and preview
- Demo inspection workflow with explicit demo labeling
- Local scan history using browser localStorage
- Repair Assistant placeholder and safety notice
- Responsive mobile navigation and animated UI

## Important
The current inspection result is deliberately labeled as a demo. It does **not** analyze the uploaded image. A vision AI provider will be integrated in a later phase through a secure server-side endpoint. Never put a private API key in frontend code.

## Run locally
1. Install Node.js 20 or newer.
2. Extract this project.
3. Open a terminal in the project folder.
4. Run `npm install`
5. Run `npm run dev`
6. Open the local URL printed by Vite.

## Build check
Run `npm run build`.

## Next phase
Add a server-side vision API route, environment variable configuration, and real image analysis. Then add authentication and cloud-backed scan history.


## Phase 2 — Real Gemini Vision analysis

The scanner now sends uploaded images to the server-side `/api/analyze` endpoint. The API key stays on the server and is never bundled into browser code.

### Configure Vercel
1. Open the Vercel project connected to this repository.
2. Go to **Settings → Environment Variables**.
3. Add `GEMINI_API_KEY` with your Gemini API key. Do not use a `VITE_` prefix.
4. Optionally add `GEMINI_MODEL` (default: `gemini-3.8-flash`).
5. Apply the variables to Preview and Production, save, and redeploy.

### Local development
Vite does not automatically run Vercel serverless functions. To test `/api/analyze` locally, use the Vercel CLI with `vercel dev`, after adding the environment variables locally in an untracked `.env.local` file. Never commit `.env.local`.

The AI report is visual guidance only and may be wrong. It is not a substitute for professional inspection. High-risk work must be referred to a qualified professional.
