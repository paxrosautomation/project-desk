# Project Desk

Project managers paste meeting notes or an RFI into Project Desk. It uses Claude to pull out:

- **Action items**: what needs to happen
- **Owners**: who is responsible
- **Due dates**: when it's due
- **Open questions**: what is still unresolved

## Why
Architecture, engineering and survey projects produce a lot of meeting notes and RFIs.
Action items get buried in them. Project Desk turns unstructured notes into a clear list of next steps.

## Tech stack
- **Frontend:** React + TypeScript (Vite)
- **Backend:** Cloudflare Worker that calls the Claude API (the API key stays on the server, never in the browser)

## Run locally
```bash
npm install
npm run dev
```

Then open http://localhost:5173.

## Status
Day 1 of a 10-day build: project scaffold and README.
