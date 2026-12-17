# Rajshahi AI 3rd Batch Content Writer

**Tagline:** *Create Smarter. Write Better. Grow with AI.*

An all-in-one AI content writing, SEO, social media, digital marketing, business, productivity, prompt engineering, and video script platform powered by Google Gemini AI and Firebase.

## Key Capabilities
- **119+ Specialized AI Tools** across AI Writing, SEO, Social Media, Digital Marketing, Business, and Productivity.
- **Multilingual Generation:** Full support for **English**, **Bengali (বাংলা)**, and **Arabic (العربية)** including RTL editor rendering and instant cross-language translation.
- **Video Studio:** Scene-by-scene production scripts, camera directions, dialogue, voiceover scripts, SFX/music cues, and AI video prompts.
- **Prompt Generator & Library:** Craft and refine prompts for ChatGPT, Gemini, Claude, Midjourney, and AI video engines.
- **Document & Template Management:** Edit, rename, save to Firestore, and export to **TXT**, **Markdown**, **PDF**, and **DOCX**.
- **Open Member Access:** Zero subscription plans, paywalls, or credit counters.
- **Admin Console:** Role-based user management, AI tool enable/disable/creation, public template publishing, announcements, and provider diagnostics.

## Environment Setup
Configure server environment variables (never exposed to the browser):
- `GEMINI_API_KEY`: Server-side Google Gemini API key.
- `APP_URL`: Hosted application URL.

Firebase client configuration is loaded from `firebase-applet-config.json`.

## Scripts
- `npm run dev` — Start Express + Vite full-stack server on port 3000.
- `npm run build` — Build frontend assets into `dist/`.
- `npm start` — Run the production server (`node server.ts`).
- `npm run lint` — TypeScript type check (`tsc --noEmit`).
