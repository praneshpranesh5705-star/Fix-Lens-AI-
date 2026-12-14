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
