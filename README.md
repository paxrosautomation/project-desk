# Project Desk

Project managers paste meeting notes or an RFI into Project Desk. It uses Claude to pull out:

- **Action items**: what needs to happen, who owns it, when it's due, status and priority
- **Open questions**: what is still unresolved, and who asked

Then they can **ask follow-up questions** ("What's blocking the permit?") and get answers taken only from their notes. If the notes don't cover a question, the app says so instead of guessing.

<!-- TODO (Nate): add a screenshot here, e.g. ![Project Desk screenshot](docs/screenshot.png) -->
<!-- TODO (Nate): add the live URL here once the app is deployed -->

## Why
Architecture, engineering and survey projects produce a lot of meeting notes and RFIs.
Action items get buried in them. Project Desk turns unstructured notes into a clear list of next steps, and lets a PM check the details without re-reading the whole document.

## How it works

```
Browser (React + TypeScript)
   |  POST /api/extract  { notes }
   |  POST /api/ask      { notes, question, history }
   v
Cloudflare Worker  (worker/)          one Worker, one URL:
   |  1. validate the request          - /api/*      -> Worker code
   |     (400 / 413 on bad input)      - everything else -> the built React app (dist/)
   |  2. rate limit: 10 Claude calls per minute per visitor (429 if exceeded)
   |  3. call Claude (system prompt; zod schema for extraction)
   |  4. return JSON (502 if the AI service fails)
   v
Claude API
```

In development, Vite serves the app on port 5173 and forwards `/api/*` to the Worker on port 8787.

- **The API key never reaches the browser.** The front end only talks to the Worker. The key is a Worker secret (`ANTHROPIC_API_KEY`), and the Worker's code and settings are never sent to the browser.
- **The AI's output is validated.** A zod schema (`ExtractionResultSchema`) describes the shape Claude must return, and the browser re-checks every response against it, so the app works with typed, predictable data instead of free text.
- **Answers stay grounded in the notes.** The `/ask` prompt tells Claude to answer only from the notes, and to reply "That isn't covered in the notes." when they don't contain the answer. The notes are sent inside `<notes>` tags and treated as data, not instructions.
- **Bad input is rejected before it costs money.** Empty, blank or oversized notes (over 20,000 characters) and oversized questions never reach Claude.
- **Strangers can't run up the bill.** A rate limit allows each visitor (by IP address) 10 Claude calls per minute.
- **Prompts are tested like code.** `samples/` holds messy example notes, and `npm run test:samples` runs them through the Worker and checks the results.

## Decisions and trade-offs

| Decision | Why | Trade-off |
| --- | --- | --- |
| Backend in a Cloudflare Worker, not in the browser | Keeps the API key secret | One more piece to run and deploy |
| Structured output with a zod schema, validated again in the browser | Typed data the UI can trust; bad AI output shows an error instead of crashing | Schema must be kept in step in two places (`src/schema.ts`, `worker/src/index.ts`) |
| Site and API served by one Worker | One deploy, one URL, no CORS setup | Front end and backend are deployed together |
| Chat history kept in the browser, last 6 messages sent | No database needed, and each request stays small and cheap | History is lost on refresh |
| Whole notes sent with each question, no search index | Simple, and accurate for one meeting's notes | Doesn't scale to hundreds of documents (that would need retrieval: search first, send only the relevant parts) |
| Rate limit per IP, 10 per minute | Simple protection for a public demo | Not real user accounts; a determined abuser could change IP |

## Tech stack
- **Frontend:** React + TypeScript (Vite)
- **Backend:** Cloudflare Worker that calls the Claude API with `@anthropic-ai/sdk`
- **Validation:** zod
- **Tests:** vitest (Worker), plus a sample-notes runner for the prompt

## Project layout

| Path | What it is |
| --- | --- |
| `src/` | React app: components, `api.ts` (calls the Worker), `schema.ts` (zod schema), `types.ts` |
| `src/components/AskBox.tsx` | The follow-up question chat |
| `worker/src/index.ts` | The Worker: routing, validation, rate limit, prompts, Claude calls, error handling |
| `worker/wrangler.jsonc` | Worker settings: static site, rate limit |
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
This builds the front end once (the Worker serves it), then starts the Worker on http://localhost:8787.

**4. Start the app** (terminal 2, from the project root)
```bash
npm run dev
```

Then open http://localhost:5173 and paste some notes (the text of any file in `samples/` works well). After extracting, ask a question in the box under the results.

## Checks

```bash
npm run build              # type-checks and builds the front end
npm run lint               # code style and common mistakes
cd worker && npm test      # Worker tests (no API calls)
npm run test:samples       # needs the Worker running; calls Claude with the sample notes
```

`npm run test:samples` checks every extraction against the schema and expects the "no action items" sample to return nothing. It uses real API calls, so it costs a small amount each run.

## Deploy

Everything deploys as one Cloudflare Worker.

```bash
cd worker
npx wrangler login                          # once: connect to your Cloudflare account
npx wrangler secret put ANTHROPIC_API_KEY   # once: store the key as a secret in Cloudflare
npm run deploy                              # builds the front end, then deploys site + API
```

Wrangler prints the live URL (`https://project-desk-worker.<your-subdomain>.workers.dev`).

Also set a monthly spend limit in the Claude Console, as a second safety net after the rate limit.

## If the app is down

Check these in order:

1. **Browser dev tools (F12):** the **Console** tab for front-end errors, and the **Network** tab for the `/api/extract` request. A 4xx status means the request was rejected (400 bad input, 429 rate limit). A 5xx status means the Worker or Claude failed. No request at all means the front end broke before sending.
2. **Worker logs** (Cloudflare dashboard → Workers → project-desk-worker → Logs, or `npx wrangler tail`): look for `Claude request failed` and the error under it, for example a bad or missing API key, or a timeout.
3. **Claude Console and the Anthropic status page:** an expired key, no credit left, the spend limit reached, or an outage on Anthropic's side.

## Status
Working: paste notes, extract action items and open questions, ask follow-up questions grounded in the notes, validated input and AI output, rate limit, tested prompt. Next: deploy and add the live link.
