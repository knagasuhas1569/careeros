# CareerNova AI — Personal AI Career Operating System

CareerNova AI is a full-stack, accessible, security-hardened AI Career Operating System powered by Google Gemini (`@google/genai`) and Firebase (Authentication & Firestore).

## Key Capabilities

- **First-Time Entry & Accessibility**: Dark obsidian animated welcome screen respecting `prefers-reduced-motion` with keyboard navigation and WCAG 2.2 AA contrast.
- **7-Step Personalized Onboarding**: Collects personal info, academic stage (Class 10 through Graduate), career interests, skill ratings, 6-month goals, and learning preferences with Zod validation and explicit consent.
- **AI Career Discovery & Adaptive Roadmap**: Recommends top 3 career paths tailored to the student's profile and builds actionable 30-day, 3-month, and 6-month roadmaps with interactive task tracking.
- **Learn & Upskill**: Skill gap analysis, beginner-friendly concept explainer, and daily coding challenges.
- **Build & Showcase Projects**: Personalized project blueprints and a persistent GitHub portfolio manager.
- **Opportunity Radar**: Curated directory distinguishing `Verified Program` portals from `Sample Demonstration` entries—never fabricating live deadlines.
- **Professional Identity**: Grounded resume builder with `jsPDF` download, LinkedIn headline/bio generator, and interview prep.
- **AI Career Agent**: Context-aware conversational assistant that proposes roadmap additions only after explicit student confirmation.
- **Security & Privacy**: Server-side Gemini API execution, cryptographic Firebase ID token verification, rate limiting, Zod validation, Firestore Eight-Pillar security rules, JSON data export, and account deletion.

## Setup & Deployment

1. **Environment Secrets**:
   - Configure `GEMINI_API_KEY` in the AI Studio **Settings > Secrets** panel (never exposed to browser code).
2. **Firebase**:
   - Provisioned via `firebase-applet-config.json` with Google Authentication and hardened `firestore.rules`.
3. **Run Locally / Verify**:
   - `npm run dev` — Starts the Express + Vite full-stack server on port `3000`.
   - `npm run test` — Runs automated Vitest validation and security rule tests.
   - `npm run lint` — Typechecks the entire TypeScript codebase (`tsc --noEmit`).
   - `npm run build` — Builds the production client bundle into `dist/`.
   - `npm start` — Serves the production full-stack application (`node server.ts`).
