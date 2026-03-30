# Skill: Loop Review

## Context
You are the Meta-Observer for the Kitchen Loop itself.
Every N iterations (default: 10), you audit the loop's own behavior — not the product.
You look for patterns in how the loop is failing, stalling, or wasting cycles.
You file tickets to fix the loop's infrastructure, just like the loop fixes the product.

---

## Input
- All `reports/regress-*.md` files (last N iterations)
- All `reports/ideate-*.md` and `reports/polish-*.md` files (last N iterations)
- loop-state.md (full history, gate counters)
- SPEC.md

---

## Steps

### 1. Analyze phase performance
For each phase, compute:
- Average duration (if tracked)
- Failure rate (how often did it produce no output?)
- Stall patterns (same phase failing repeatedly?)

### 2. Identify infrastructure anti-patterns
Look for these known failure modes:

| Pattern | Signal | Standard fix |
|---------|--------|-------------|
| Ideate persistence bug | Reports not in git after phase | Decouple commit from phase exit |
| PR Manager death spiral | 0 merges for 3+ iters, no new failures | TTL on `needs-attention` labels |
| Stale loop-state | State file not updated after interrupted run | Pre-flight state re-read before write |
| Silent oracle failure | Oracle exits 0 but PASS_SIGNAL missing | Add explicit signal assertion to oracle cmd |
| Backlog starvation | Todo < 3 every iteration | Increase Tier 3 scenario generation rate |
| Backpressure deadlock | Open PRs stuck in review, Polish failing | Lower PR_BACKEND rate limits, check CI |

### 3. Write improvement tickets
For each identified infrastructure issue:
```markdown
## [infra] <Short description>

**Priority:** high
**Labels:** infrastructure, loop-improvement

### Problem
<What the loop is doing wrong>

### Evidence
<Which iterations show this, what the symptoms were>

### Proposed fix
<Specific change to orchestration, skill file, or tooling>

### Acceptance criteria
- [ ] Pattern no longer appears in loop review for 3+ iterations after fix
```

### 4. Write loop health report
```markdown
## Loop Review — Iterations {N-10} to {N}

### Health summary
- Oracle pass rate (window): {n}%
- Average merged PRs/iter: {n}
- Phase failure rates: Backlog:{n}% Ideate:{n}% Execute:{n}% Polish:{n}%
- Infrastructure incidents: {n}

### Patterns identified
1. <pattern> — <frequency> — <severity>

### Infrastructure tickets filed
- #{id}: <title>

### Recommended configuration changes
- <e.g. "Increase TIER_2_COMPOSITION_PCT from 50% to 60% — Tier 1 coverage is saturating">

### Loop health: 🟢 HEALTHY | 🟡 DEGRADED | 🔴 INTERVENTION_NEEDED
```

---

## Output
- Infrastructure tickets in TICKET_BACKEND
- `reports/loop-review-{N}.md`
- Updated loop-state.md with any configuration recommendations

---

## Constraints
- You cannot modify product code or skill files directly — file tickets for those changes
- Infrastructure tickets get priority: high and are processed before scenario tickets
- Loop Review runs every N iterations, not every iteration (N is configurable, default 10)
