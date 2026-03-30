# Kitchen Loop — Shared State

> Auto-managed by loop.js. Human edits allowed for gates and config overrides.

---

## Loop Configuration
```
loop_mode: normal          # normal | drain | ideate-only | dev-only
loop_status: RUNNING       # RUNNING | PAUSED_REGRESSION | MONITOR_ONLY
current_iteration: 01
last_run: 2026-03-30T02:19:01.942Z
```

## Pause Gate Counters
```
consecutive_regression_failures: 0   # auto-pause at 3
consecutive_zero_execute_iters: 0    # monitor-only at 10
drain_entries: 0
canary_alert: false
```

## PR State
```
open_pr_count: 0
merged_pr_count_total: 0
```

## Blocked Combos Registry
<!-- Format: DIMENSION_VALUE x DIMENSION_VALUE — reason — ticket: #id — added: iter N -->
<!-- Remove a line when blocking ticket is resolved -->

## Iteration History
| Iter | Date | Oracle | Tests | Pass% | Open PRs | Notes |
|------|------|--------|-------|-------|----------|-------|

## Pattern Library
<!-- Promoted from Regress phase when a pattern appears 2+ times -->
<!-- See skills/patterns.md for details -->
