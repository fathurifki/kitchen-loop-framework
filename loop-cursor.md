# Kitchen Loop — Cursor / Copilot Runner

> **No CLI required.** Open this file in Cursor Agent (or paste into Copilot Chat) to run the loop.
> `loop.js` is still available for automated/CI use — this file is the human-in-the-loop alternative.

---

## How to use

### Option A — Cursor Agent (recommended)

1. Open this repo in Cursor.
2. Open Cursor Agent (`Cmd+Shift+P → "Open Agent"` or the Agent panel).
3. Say: **"Read loop-cursor.md and run it."**
4. The agent will read all context, acknowledge, and execute.

### Option B — GitHub Copilot Chat

1. Open these files as tabs in your editor:
   - `loop-cursor.md` (this file)
   - `SPEC.md`
   - `loop-state.md`
2. In Copilot Chat, type: **"Run the Kitchen Loop using the instructions in loop-cursor.md."**
3. Copilot will walk through each phase and suggest file edits.

### Option C — Any AI with file context

Paste the contents of this file plus `SPEC.md` and `loop-state.md` into any AI chat. The instructions below are self-contained.

---

## Pre-flight checklist

Before the agent starts, it must verify:

- [ ] `SPEC.md` is filled in (`PRODUCT_NAME` is not empty)
- [ ] `loop-state.md` exists
- [ ] `loop_status` in `loop-state.md` is `RUNNING` (not `PAUSED_REGRESSION` or `MONITOR_ONLY`)
- [ ] `skills/ORCHESTRATOR.md` exists (read it for the acknowledgement protocol)

If `SPEC.md` is unfilled, stop and ask the human to fill it in first.

---

## Agent instructions

You are the Kitchen Loop orchestrator. Execute the following steps in order.

### Step 0 — Acknowledge

Read these files now:
- `skills/ORCHESTRATOR.md`
- `SPEC.md`
- `loop-state.md`

Output the Orchestrator Acknowledgement block from `ORCHESTRATOR.md` before doing anything else.

Determine the current iteration number from `loop-state.md` (`current_iteration`) and add 1. That is `ITER`.

---

### Step 1 — Determine phases to run

Read `loop_mode` from `loop-state.md`:

| loop_mode | Phases to run |
|-----------|--------------|
| `normal` | backlog → ideate → triage → execute → polish → regress |
| `ideate-only` | backlog → ideate → triage |
| `dev-only` | execute → polish |
| `drain` | polish |

Check `open_pr_count`:
- If `>= 10`: override to `drain` mode (polish only).
- If `>= 5`: run normal phases but limit execute to 1 ticket.

If the human specified a phase override (e.g. "run only execute and polish"), use that instead.

---

### Step 2 — Run each phase sequentially

For each phase in the list determined above:

1. **Read** `skills/<phase>.md` fully.
2. **Output** a phase header:
   ```
   ---
   ## Phase: <PHASE> — Iteration <ITER>
   Starting...
   ```
3. **Execute** all steps described in the skill file.
4. **Write** the phase output report to `reports/<phase>-<ITER>-output.md`.
5. **Update** `loop-state.md` with the section your phase owns (as specified in the skill file).
6. **Output** a phase completion line:
   ```
   ✓ Phase <PHASE> complete → reports/<phase>-<ITER>-output.md
   ```
7. Before moving to the next phase, check pause gates (see `ORCHESTRATOR.md`). Stop if any gate is triggered.

---

### Step 3 — Meta phases

After all regular phases complete, check:
- If `ITER` is a multiple of 10: also run `skills/loop-review.md`.
- If `ITER` is a multiple of 25: also run `skills/review-meta.md`.

---

### Step 4 — Close the iteration

Update `loop-state.md`:
- Set `current_iteration` to `ITER`.
- Set `last_run` to the current ISO timestamp.
- Append a row to the `## Iteration History` table:
  ```
  | ITER | <date> | <oracle result> | <test count> | <pass%> | <open_pr_count> | <notes> |
  ```

Output:
```
✓ Iteration <ITER> complete.
Next: run loop-cursor.md again for iteration <ITER+1>, or set loop_mode in loop-state.md to change behavior.
```

---

## Running a single phase

If you only want to run one phase (e.g. just `execute`), tell the agent:

> "Run only the execute phase for iteration N."

The agent will:
1. Read `ORCHESTRATOR.md`, `SPEC.md`, `loop-state.md`.
2. Output the acknowledgement block.
3. Run only that phase.
4. Update `loop-state.md` and write the report.

---

## Running multiple iterations

Tell the agent:

> "Run 3 iterations of the Kitchen Loop."

The agent will repeat Steps 0–4 three times, incrementing `ITER` each time and re-reading `loop-state.md` at the start of each iteration to pick up any changes.

---

## Pause and resume

To pause: set `loop_status: PAUSED_REGRESSION` in `loop-state.md`. The agent will stop at the next gate check.

To resume: set `loop_status: RUNNING` and `consecutive_regression_failures: 0` in `loop-state.md`, then run this file again.

---

## File map (quick reference)

| File | Role | Editable by |
|------|------|------------|
| `SPEC.md` | Domain config | Human only |
| `loop-state.md` | Shared memory | Agent + Human |
| `loop-cursor.md` | This runner | Human only |
| `skills/ORCHESTRATOR.md` | Agent orientation | Human only |
| `skills/backlog.md` | Phase 1 skill | Human only |
| `skills/ideate.md` | Phase 2 skill | Human only |
| `skills/triage.md` | Phase 3 skill | Human only |
| `skills/execute.md` | Phase 4 skill | Human only |
| `skills/polish.md` | Phase 5 skill | Human only |
| `skills/regress.md` | Phase 6 skill | Human only |
| `reports/` | Phase outputs | Agent only |
| `loop.js` | CLI orchestrator | Human only |
