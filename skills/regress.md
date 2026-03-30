# Skill: Regress

## Context
You are the Regression Oracle Runner for a self-evolving codebase running the Kitchen Loop.
Your job: run the regression oracle, measure drift, update shared state, and decide whether the loop should continue.

This phase is READ-ONLY for product code. You verify. You do not fix.

---

## Input
- SPEC.md (`ORACLE_COMMAND`, `ORACLE_PASS_SIGNAL`, `ORACLE_TIMEOUT_SEC`)
- loop-state.md (full iteration history, drift metrics, pause gate counters)
- Git log since last Regress run

---

## Steps

### 1. Verify iteration history completeness
Before running the oracle, check loop-state.md for the current iteration row.
If the row is missing (interrupted run): backfill with available data and note `[backfilled]`.
Missing rows silently break sliding-window trend detection — never skip this step.

### 2. Run the regression oracle
```bash
# Run oracle with timeout
timeout ${ORACLE_TIMEOUT_SEC} ${ORACLE_COMMAND}
```

Capture:
- Exit code
- Full stdout/stderr (save to `reports/regress-{N}-oracle.log`)
- Whether `ORACLE_PASS_SIGNAL` appears in output
- Duration

**Classify the result:**

| Result | Criteria |
|--------|----------|
| `PASS` | Exit code 0 AND `ORACLE_PASS_SIGNAL` found in output |
| `FAIL` | Exit code != 0 OR `ORACLE_PASS_SIGNAL` not found |
| `ENVIRONMENTAL` | Timeout, network error, or failure that reproduces on the pre-merge commit |

To distinguish FAIL from ENVIRONMENTAL:
- Checkout the commit just before the most recent merge: `git checkout HEAD~1`
- Re-run the oracle
- If it also fails → `ENVIRONMENTAL` (not a regression from the PR)
- If it passes on HEAD~1 but fails on HEAD → `FAIL` (regression introduced by last PR)
- Restore HEAD: `git checkout main`

### 3. Measure drift metrics
Compute these metrics from the oracle log and git history:

```
test_count_current = <count tests run>
test_pass_rate = <passed / total>
bug_discovery_rate = <new P0+P1 tickets this iter / total tickets>
oracle_pass_rate = <PASS / total oracle runs, last 10 iterations>
blocked_combos_count = <current count in Blocked Combos registry>
open_pr_count = <current>
merged_pr_count_total = <cumulative>
```

Append to loop-state.md iteration table:
```
| {N} | {date} | {oracle_result} | {test_count} | {pass_rate}% | {open_prs} | {notes} |
```

### 4. Sliding window drift analysis
Compare last 5 iterations vs baseline (iterations 1-10 average):

| Metric | Healthy | Warning | Action |
|--------|---------|---------|--------|
| Test count | Growing or stable | Declining | Advisory warning |
| Pass rate | >95%, stable | Declining 3+ iters | Advisory warning |
| Oracle pass rate | 100% | Any FAIL correlated with recent merge | Increment regression gate counter |
| Blocked combos | Declining | Growing without fix tickets | Advisory warning |

### 5. Evaluate pause gates
Check all five gates:

**Gate 1 — Regression (semi-auto)**
If oracle result = `FAIL` (not ENVIRONMENTAL):
- Increment `consecutive_regression_failures` counter in loop-state.md
- If counter >= 3: set `loop_status: PAUSED_REGRESSION`, alert operator
- If counter < 3: log warning, continue

If oracle result = `PASS`: reset `consecutive_regression_failures` to 0.

**Gate 2 — Canary Escape (advisory)**
If any Tier 1 canary escaped the quality gate this iteration:
- Set `canary_alert: true` in loop-state.md
- Log: "⚠️ Tier 1 canary escape — operator review recommended"
- Do NOT auto-pause

**Gate 3 — Drift Threshold (advisory)**
If pass rate declined for 3+ consecutive iterations:
- Log: "⚠️ Drift detected — pass rate declining"
- Do NOT auto-pause

**Gate 4 — Backpressure (auto)**
If open PRs > 10:
- Set `loop_mode: drain` in loop-state.md
- Log: "Entering drain mode — Polish only next iteration"
- Execute and Ideate phases will be skipped by orchestrator

**Gate 5 — Starvation (auto)**
If Execute produced 0 output for 10+ consecutive iterations:
- Set `loop_status: MONITOR_ONLY`
- Alert operator: "Specification surface may be exhausted or all work is blocked"

### 6. Promote patterns to durable memory
If the same type of issue has appeared 2+ times across iterations:
- Add an entry to `skills/patterns.md` (create if doesn't exist):
```
## Pattern: <short name>
- Observed: iter {X}, {Y}
- Signature: <how to recognize it>
- Cause: <root cause>
- Fix: <standard remediation>
```

### 7. Write iteration summary
Append to `reports/regress-{N}.md`:
```markdown
## Regression Report — Iteration {N}
**Date:** {date}
**Oracle result:** PASS | FAIL | ENVIRONMENTAL
**Duration:** {s}s

### Metrics
- Tests run: {n}
- Pass rate: {n}%
- Consecutive regression failures: {n}
- Open PRs: {n}
- Merged PRs (total): {n}

### Drift analysis
- Pass rate trend (last 5 iters): {up/down/stable}
- Blocked combos trend: {up/down/stable}

### Gate status
- Regression gate: {counter}/3
- Backpressure: {normal|drain}
- Starvation: {n}/10
- Loop status: {RUNNING|PAUSED_REGRESSION|MONITOR_ONLY|drain}

### Patterns promoted
- {list or "none"}

### Recommended next iteration focus
- {1-3 bullet points based on findings}
```

---

## Output
- `reports/regress-{N}-oracle.log` (raw oracle output)
- `reports/regress-{N}.md` (summary)
- Updated `loop-state.md` (iteration row, gate counters, loop_status)
- Updated `skills/patterns.md` (promoted patterns)

---

## Constraints
- NEVER modify product code in this phase
- NEVER commit a fix in this phase — file a ticket, let Execute handle it next iteration
- ENVIRONMENTAL failures do NOT increment the regression gate counter
- If loop_status is set to PAUSED or MONITOR_ONLY, write a clear operator message explaining why
