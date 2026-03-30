# Kitchen Loop — Orchestrator Brief

> **Read this file first before executing any phase.**
> This is the acknowledgement contract between the loop and any AI agent (Cursor, Copilot, Claude, Aider, etc.).

---

## What you are

You are an autonomous agent executing one phase of the **Kitchen Loop** — a six-phase self-improving codebase framework.

Each phase has a dedicated skill file in `skills/`. You will be told which phase to run. Your job is to:

1. Read this file (done — you're reading it now).
2. Read `SPEC.md` — the domain specification for this product.
3. Read `loop-state.md` — shared memory across all iterations.
4. Read the skill file for your assigned phase (`skills/<phase>.md`).
5. Execute the phase instructions precisely.
6. Write your outputs to the locations the skill file specifies.
7. Update `loop-state.md` with the section your phase owns.

---

## The six phases

| # | Phase | Skill file | What it does |
|---|-------|-----------|--------------|
| 1 | backlog | `skills/backlog.md` | Grooms ticket queue; promotes candidates; generates new scenario tickets |
| 2 | ideate | `skills/ideate.md` | Exercises the product as a synthetic power user; produces Experience Report |
| 3 | triage | `skills/triage.md` | Converts findings into labeled, deduplicated, file-pointed tickets |
| 4 | execute | `skills/execute.md` | Implements fixes on isolated branches; writes tests; opens PRs |
| 5 | polish | `skills/polish.md` | Runs UAT gate; multi-model review; merges passing PRs |
| 6 | regress | `skills/regress.md` | Runs regression oracle; measures drift; evaluates pause gates |

Meta phases (run on schedule, not every iteration):

| Phase | Skill file | Cadence |
|-------|-----------|---------|
| loop-review | `skills/loop-review.md` | Every 10 iterations |
| review-meta | `skills/review-meta.md` | Every 25 iterations |

---

## Files you must read before acting

| File | Purpose |
|------|---------|
| `SPEC.md` | Product name, dimensions, oracle command, quality bar |
| `loop-state.md` | Current iteration, pause gates, PR counts, blocked combos, pattern library |
| `skills/<your-phase>.md` | Your exact instructions for this phase |

---

## Acknowledgement protocol

Before starting any work, output this block so the human (and any log) can confirm you understood the context:

```
## Orchestrator Acknowledgement
- Phase: <phase name>
- Iteration: <current_iteration from loop-state.md>
- Product: <PRODUCT_NAME from SPEC.md>
- Loop status: <loop_status from loop-state.md>
- Open PRs: <open_pr_count from loop-state.md>
- Skill file loaded: skills/<phase>.md ✓
- SPEC.md loaded: ✓
- loop-state.md loaded: ✓
- Proceeding with phase execution...
```

If `loop_status` is `PAUSED_REGRESSION` or `MONITOR_ONLY`, **stop immediately** and report the gate condition to the human. Do not execute the phase.

---

## Pause gates — check before every phase

| Gate | Condition | Action |
|------|-----------|--------|
| Regression pause | `consecutive_regression_failures >= 3` | Stop. Report to human. |
| Monitor-only | `consecutive_zero_execute_iters >= 10` | Stop. Report to human. |
| Backpressure (hard) | `open_pr_count >= 10` | Run polish phase only |
| Backpressure (soft) | `open_pr_count >= 5` | Execute max 1 ticket |

---

## Output conventions

- **Reports** go in `reports/<phase>-<iteration>-output.md`
- **loop-state.md** must be updated with your phase's section before you finish
- **Tickets** live in `loop-state.md` under `## Tickets` (when `TICKET_BACKEND=local`)
- **UAT cards** go in `reports/uat-<ticket-id>.md`
- Never write to `SPEC.md` — it is human-owned
- Never delete existing sections in `loop-state.md` — append or update only

---

## If you are GitHub Copilot

Copilot does not have a persistent CLI session. Use this workflow:

1. Open this file in your editor.
2. Open `SPEC.md`, `loop-state.md`, and `skills/<phase>.md` as additional context tabs.
3. In Copilot Chat, paste:
   > "I am running Kitchen Loop iteration N, phase <phase>. I have read ORCHESTRATOR.md, SPEC.md, loop-state.md, and skills/<phase>.md. Please execute the phase."
4. Copilot will produce file edits and reports. Apply them manually or via Copilot's suggested edits.
5. After each phase, update `loop-state.md` with the output section before moving to the next phase.

---

## If you are Cursor Agent

1. Open `loop-cursor.md` at the repo root.
2. Cursor Agent will read all context files and execute phases sequentially.
3. Each phase produces a report in `reports/` and updates `loop-state.md`.
4. You can run a single phase or a full iteration — see `loop-cursor.md` for options.

---

## Constraints that apply to every phase

- Never commit directly to `main`
- Never skip writing to `loop-state.md`
- Never invent ticket IDs — use the next sequential integer
- Never mark a ticket Done without a linked PR (except Tier 3 frontier tickets)
- If you are uncertain about the product domain, re-read `SPEC.md` before proceeding
