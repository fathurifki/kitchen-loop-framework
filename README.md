# Kitchen Loop

Agnostic implementation of the [Kitchen Loop](https://arxiv.org/abs/2603.25697) — a six-phase autonomous self-improving codebase framework.

Works with Claude Code, Cursor, Aider, GitHub Copilot CLI, or any AI tool that accepts stdin/file prompts.

---

## Quick Start

```bash
# 1. Fill in your domain config
cp SPEC.md.example SPEC.md
# Edit SPEC.md — describe your product, spec surface, and oracle command

# 2. Run one iteration (all 6 phases)
node loop.js

# 3. Run continuously
node loop.js --iterations 10
```

---

## Folder Structure

```
kitchen-loop/
├── skills/
│   ├── ORCHESTRATOR.md  Agent orientation — read this first (all AI tools)
│   ├── backlog.md       Phase 1 — Groom the ticket queue
│   ├── ideate.md        Phase 2 — Exercise the product as a user
│   ├── triage.md        Phase 3 — Convert findings to tickets
│   ├── execute.md       Phase 4 — Implement fixes, write tests, open PRs
│   ├── polish.md        Phase 5 — Review, UAT gate, merge PRs
│   ├── regress.md       Phase 6 — Run oracle, measure drift, check gates
│   ├── loop-review.md   Meta — Audit loop behavior every 10 iters
│   └── review-meta.md   Meta — Strategic analysis every 25 iters
├── loop.js              CLI orchestrator (automated / CI use)
├── loop-cursor.md       No-CLI runner (Cursor Agent / Copilot Chat)
├── loop-state.md        Shared memory (auto-managed)
├── SPEC.md              Your domain config (you fill this in)
└── reports/             Auto-generated per-iteration reports
```

---

## Supported AI Tools

### With CLI (`loop.js`)

| Tool | Flag | Notes |
|------|------|-------|
| Claude Code | `--ai claude` | Default. Requires `claude` CLI installed |
| Aider | `--ai aider` | Requires `aider` installed |
| GitHub Copilot CLI | `--ai copilot` | Experimental |
| Custom | `--ai custom --ai-cmd "cmd {prompt_file}"` | Any tool that reads a file |

### Without CLI (`loop-cursor.md`)

No terminal required. Works with any AI that can read files.

| Tool | How |
|------|-----|
| **Cursor Agent** | Open Agent panel → "Read loop-cursor.md and run it." |
| **GitHub Copilot Chat** | Open `loop-cursor.md` + `SPEC.md` + `loop-state.md` as tabs → paste prompt in chat |
| **ChatGPT / Claude web** | Paste `loop-cursor.md` + `SPEC.md` + `loop-state.md` contents into the chat |
| **Any AI with file context** | Point it at `loop-cursor.md` — instructions are self-contained |

The agent reads `skills/ORCHESTRATOR.md` first (the acknowledgement contract), then executes phases sequentially, writing reports to `reports/` and updating `loop-state.md` after each phase.

---

## Modes

| Mode | Phases run | Use when |
|------|-----------|---------|
| `normal` (default) | All 6 | Standard autonomous operation |
| `ideate-only` | Backlog, Ideate, Triage | Backlog is empty, need discovery |
| `dev-only` | Execute, Polish | Backlog full, need throughput |
| `drain` | Polish only | PR queue is overflowing |

```bash
node loop.js --mode ideate-only   # discovery run
node loop.js --mode dev-only      # drain tickets
node loop.js --phases execute,polish  # custom phase selection
```

---

## The Six Phases

### 1. Backlog
Grooms the ticket queue. Promotes candidates from Backlog → Todo. Generates new scenario tickets using the **Three-Tier Strategy**:
- **Tier 1 Foundation (30%)** — Does the basic stuff work?
- **Tier 2 Composition (50%)** — What breaks when we combine things?
- **Tier 3 Frontier (20%)** — What's missing for the next level?

### 2. Ideate
Exercises the product end-to-end as a synthetic power user. Runs 4-layer verification (L1 Compile → L2 Execute → L3 Output → L4 State Delta). Produces an Experience Report.

### 3. Triage
Converts findings into labeled, deduplicated, file-pointed tickets. Every ticket gets a root cause hypothesis and measurable acceptance criteria.

### 4. Execute
Implements fixes on isolated branches. Writes tests that fail before the fix and pass after. Writes UAT Test Cards for P0/P1 issues.

### 5. Polish
Runs the adversarial **UAT Gate** (fresh evaluator, zero implementation context, mechanical integrity check). Multi-model code review. Merges passing PRs.

### 6. Regress
Runs the regression oracle. Measures drift across iterations. Evaluates 5 pause gates. Promotes patterns to durable memory.

---

## Pause Gates

The loop auto-pauses or alerts when:

| Gate | Trigger | Response |
|------|---------|---------|
| Regression | Oracle fails 3× in a row | Auto-pause, human required |
| Canary Escape | Tier 1 canary passes quality gate | Alert only |
| Drift Threshold | Pass rate declining 3+ iters | Alert only |
| Backpressure | Open PRs ≥ 10 | Auto drain mode |
| Starvation | Execute produces 0 output × 10 iters | Monitor-only mode |

---

## SPEC.md — The Key File

This is the only thing you need to customize per domain:

```markdown
PRODUCT_NAME=My App
PRODUCT_DESC=A mobile SDK that detects faces in real-time.

DIMENSION_1_NAME=PLATFORMS
DIMENSION_1_VALUES=Android, iOS

DIMENSION_2_NAME=FEATURES
DIMENSION_2_VALUES=face detection, liveness check, blur detection

USAGE_METHOD=npm install && node examples/detect.js <image_path>

ORACLE_COMMAND=npm test
ORACLE_PASS_SIGNAL=Tests passed
ORACLE_TIMEOUT_SEC=120
```

---

## Adapting to Your Domain

The two things you must define:
1. **Specification Surface** — What does your product claim to do? (SPEC.md dimensions)
2. **Regression Oracle** — What command proves the system still works? (`ORACLE_COMMAND`)

Everything else (backlog management, phase sequencing, drift control, self-improvement) transfers intact.

---

## Based on
Roy, Yannick. "The Kitchen Loop: User-Spec-Driven Development for a Self-Evolving Codebase." arXiv:2603.25697, March 2026.
https://github.com/0xagentkitchen/kitchenloop
