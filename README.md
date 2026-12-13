# Project Desk

Project managers paste meeting notes or an RFI into Project Desk. It uses Claude to pull out:

- **Action items**: what needs to happen, who owns it, when it's due, status and priority
- **Open questions**: what is still unresolved, and who asked

<!-- TODO (Nate): add a screenshot here, e.g. ![Project Desk screenshot](docs/screenshot.png) -->
<!-- TODO (Nate): add the live URL here once the app is deployed -->

## Why
Architecture, engineering and survey projects produce a lot of meeting notes and RFIs.
Action items get buried in them. Project Desk turns unstructured notes into a clear list of next steps.

## How it works

```
Browser (React + TypeScript)
   |  POST /api/extract  { notes }
   v
Vite dev proxy  (/api -> http://localhost:8787)
   |
   v
Cloudflare Worker  (worker/)
   |  1. validate the request (400 / 413 on bad input)
   |  2. call Claude with a system prompt + a zod schema
   |  3. return structured JSON (502 if the AI service fails)
   v
Claude API
```

- **The API key never reaches the browser.** The front end only talks to the Worker. The key is a Worker secret (`ANTHROPIC_API_KEY`).
- **The AI's output is validated.** A zod schema (`ExtractionResultSchema`) describes the shape Claude must return, and the app re-checks every response against it, so it works with typed, predictable data instead of free text.
- **Bad input is rejected before it costs money.** Empty, blank or oversized notes (over 20,000 characters) never reach Claude.
- **Prompts are tested like code.** `samples/` holds messy example notes, and `npm run test:samples` runs them through the Worker and checks the results.

## Tech stack
- **Frontend:** React + TypeScript (Vite)
- **Backend:** Cloudflare Worker that calls the Claude API with `@anthropic-ai/sdk`
- **Validation:** zod
- **Tests:** vitest (Worker), plus a sample-notes runner for the prompt

## Project layout

| Path | What it is |
| --- | --- |
| `src/` | React app: components, `api.ts` (calls the Worker), `schema.ts` (zod schema), `types.ts` |
| `worker/src/index.ts` | The Worker: validation, system prompt, Claude call, error handling |
| `worker/test/` | Worker tests (they never call Claude) |
| `samples/` | Messy meeting notes used to test the prompt |
| `scripts/run-samples.mjs` | Runs every sample through the Worker and checks the output |

## Run locally

You need two terminals: one for the Worker, one for the app.

**1. Install packages**
```bash
npm install
cd worker && npm install && cd ..
```

**2. Add your API key (local only, never commit it)**

Create `worker/.dev.vars` with one line:
```
ANTHROPIC_API_KEY=your-key-here
```
This file is git-ignored.

**3. Start the Worker** (terminal 1)
```bash
cd worker
npm run dev
```

**4. Start the app** (terminal 2, from the project root)
```bash
npm run dev
```

Then open http://localhost:5173 and paste some notes (the text of any file in `samples/` works well).

## Checks

```bash
npm run build              # type-checks and builds the front end
cd worker && npm test      # Worker tests (no API calls)
npm run test:samples       # needs the Worker running; calls Claude with the sample notes
```

`npm run test:samples` checks every extraction against the schema and expects the "no action items" sample to return nothing. It uses real API calls, so it costs a small amount each run.

## Deploy

- **Worker:** `cd worker && npx wrangler deploy`, then set the secret with `npx wrangler secret put ANTHROPIC_API_KEY`.
- **Front end:** build with `npm run build` and host the `dist/` folder (for example on Cloudflare Pages).
- **Connecting them:** the app calls `/api/extract` on its own domain (locally, the Vite proxy forwards that to the Worker). In production, route `/api/*` on the same domain to the Worker, or change the URL in `src/api.ts` to the Worker's address.

## Status
Core app working: paste notes, extract action items and open questions with Claude, validated input and errors, tested prompt. Deployment and a live demo link are next.
