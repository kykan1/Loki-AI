# Semantic Bridge

A three-phase cognitive scaffold for mathematical proof writing, built with React + Node.js + Lean 4.

## Architecture

- **Frontend** (`client/`): React + Vite + TypeScript + TailwindCSS + React Flow + RoughJS
- **Backend** (`server/`): Node.js + Express
- **Lean 4**: Spawns local `lean` subprocess for verification
- **LLM**: Abstracted layer supporting OpenAI GPT-4o and Anthropic Claude

## Setup

### Prerequisites

1. **Node.js** (v22+)
2. **Lean 4** — Install from [lean-lang.org](https://lean-lang.org/)

#### Installing Lean 4

**Windows:**
```powershell
# Using Chocolatey
choco install lean4

# Or download from https://github.com/leanprover/lean4/releases
# Add to PATH after installation
```

**macOS (Homebrew):**
```bash
brew install lean
```

**Linux:**
```bash
# See https://lean-lang.org/documentation/
# Typically via elan (Lean version manager)
curl https://raw.githubusercontent.com/leanprover/elan/master/elan-init.sh -sSf | sh
```

Verify installation:
```bash
lean --version
```

### 1. Install dependencies

```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 2. Configure environment

Copy `.env.example` to `.env` and fill in your API keys:

```bash
OPENAI_API_KEY=sk-...          # Your OpenAI API key
ANTHROPIC_API_KEY=sk-ant-...   # Your Anthropic API key (optional)
LLM_PROVIDER=openai             # or "anthropic"
LEAN_CMD=lean                   # Path to lean executable (default: "lean")
PORT=3001
```

### 3. Run the servers

Two terminals:

```bash
# Terminal 1: Backend
cd server
npm run dev

# Terminal 2: Frontend
cd client
npm run dev
```

Frontend opens at `http://localhost:5173`, backend at `http://localhost:3001`.

## Phase 1: Vague Sketchpad (Complete)

- Drag-and-drop Strategy Macro Blocks from the sidebar
- Create custom blocks — AI auto-tags them with semantic categories
- Connect blocks to form a proof strategy graph
- **Sanity Search**: Generates a `sorry`-filled Lean 4 skeleton via LLM, then runs Lean 4 to check structural feasibility
- Blocks glow green ✓ if the path looks traversable, red ✗ if a gap is detected

## Backend API Routes

| Route | Method | Purpose |
|-------|--------|---------|
| `/api/compile` | POST | Generates Lean 4 skeleton from block graph, runs structural check |
| `/api/compile/tag` | POST | AI-tags custom block descriptions with categories |
| `/api/lean` | POST | Runs Lean 4 verification on code (local subprocess) |
| `/api/nudge` | POST | Tiered AI hints for Phase 2 (not yet used) |

## License

© 2026 Semantic Bridge
