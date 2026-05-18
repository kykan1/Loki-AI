# Semantic Bridge — Build Plan

Full-stack math proof scaffolding tool (Phase 1 + Phase 2 MVP) with a React frontend, Node.js/Express backend, flexible LLM abstraction (OpenAI + Anthropic), and remote Lean 4 verification.

---

## Stack

| Layer | Choice |
|---|---|
| Frontend | React + Vite, TailwindCSS, shadcn/ui |
| Block Graph | React Flow (node/edge workspace) |
| Sketch Aesthetic | RoughJS (hand-drawn strokes, parchment tones) |
| Diagrams | D3.js (ε-boxes, Euler circles, squeeze animation) |
| Backend | Node.js + Express |
| LLM Layer | Abstracted provider interface → OpenAI GPT-4o & Anthropic Claude |
| Lean 4 | Remote HTTP calls to hosted Lean 4 web service |
| Styling | Parchment palette, serif fonts, red-pen error marks (per Addendum) |

---

## Project Structure

```
semantic-bridge/
├── client/               # React + Vite frontend
│   ├── src/
│   │   ├── phases/
│   │   │   ├── Phase1Sketchpad/
│   │   │   └── Phase2DraftingTable/
│   │   ├── components/
│   │   │   ├── BlockGraph/       # React Flow canvas + custom nodes
│   │   │   ├── DiagramPane/      # D3 interactive diagram
│   │   │   ├── LemmaLibrary/     # Sidebar trick/lemma cards
│   │   │   └── CorrectionGhost/  # Ghost Step overlay
│   │   └── lib/
│   │       └── roughTheme.js     # RoughJS style config
├── server/               # Express API
│   ├── routes/
│   │   ├── compile.js    # POST /api/compile  → Semantic Compiler
│   │   ├── lean.js       # POST /api/lean     → Remote Lean 4
│   │   └── nudge.js      # POST /api/nudge    → AI Correction Gradient
│   └── llm/
│       ├── index.js      # Provider abstraction
│       ├── openai.js
│       └── anthropic.js
└── .env                  # LLM API keys (never committed)
```

---

## Build Steps

### 1. Project Scaffold
- Init monorepo (`client/` + `server/`)
- Configure Vite, Tailwind, shadcn/ui
- Set up Express server with CORS + dotenv
- Add `.env.example` with `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `LLM_PROVIDER`

### 2. LLM Abstraction Layer
- `server/llm/index.js` exports `llm.complete(prompt, options)`
- Reads `LLM_PROVIDER` env var to route to OpenAI or Anthropic
- Shared system prompt templates for Lean 4 skeleton generation and nudge calibration

### 3. Lean 4 Remote Integration
- `server/routes/lean.js` wraps HTTP POST to the Lean 4 web service
- Returns `{ success: boolean, goals: string[], error?: string }`
- Boolean result only surfaces to frontend — no raw compiler output shown to student

### 4. Phase 1 — Vague Sketchpad
- **Block Canvas**: React Flow workspace with custom `StrategyMacroBlock` nodes
  - Pre-built blocks: *Bound by ε*, *Assume ¬P → Contradiction*, *Induct on n*, *Make Small to Bypass*, *Use Bypass → Contradiction*
  - Custom block creation: text input → LLM auto-tags semantic category
- **Lemma Sidebar**: Hot-swappable `LemmaLibrary` panel (ε/2, Zero-Addition, Triangle Inequality, ×(a/a), Squeeze)
- **Semantic Compiler** (`POST /api/compile`):
  1. Block sequence → LLM generates `sorry`-filled Lean 4 skeleton
  2. Backend sends skeleton to remote Lean 4 → structural path check only
  3. Response: blocks glow green (valid path) or red link highlights gap
- UI constraint: compiler result shows "path could work" — never "proof is correct"

### 5. Phase 2 — Drafting Table
- **Three-Pane Sandwich UI**:
  - Left: Natural language intent textarea (references Phase 1 blocks)
  - Center: Proof text editor with live Lean 4 validation on keypress debounce (`POST /api/lean`)
  - Right: `DiagramPane` — D3 renders ε-boxes, Euler circles, squeeze lines based on current proof state
- **Correction Gradient** (`POST /api/nudge`):
  - Backend classifies proof state (wrong direction / right path + major gap / minor gap / correct-informal)
  - Returns tiered AI response; Ghost Steps rendered as faint overlay in center pane
  - Ghost Steps disabled by default unless student triggers hint
- **Phase 1 context**: block graph summary injected into LLM context for Phase 2 translation

### 6. Phase Navigation
- Top-level tab bar: `Sketchpad → Drafting Table` (Phase 3 tab shown but locked in MVP)
- Phase 1 block sequence persists into Phase 2 session context
- UX milestone toasts: Onboarding → Sketchpad Fluency → Drafting milestones

### 7. UI Polish (Addendum)
- RoughJS applied to block borders, canvas edges, diagram strokes
- Parchment color palette (`#f5f0e8` bg, `#3b2f2f` ink, `#c0392b` red-pen errors)
- Serif fonts (e.g. Lora or Crimson Pro)
- Errors shown as "pencil circles" / sticky notes — no red compile banners
- No AI prompt boxes in student-facing UI

---

## Environment Variables (`.env`)

```
LLM_PROVIDER=openai          # or "anthropic"
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
LEAN4_API_URL=https://...    # hosted Lean 4 service endpoint
```

---

## Out of Scope (MVP)

- Phase 3 Independence mode
- Domain packs beyond v3.0 starter lemma set
- User accounts / proof history persistence
- Mobile layout
