# Skill: Backlog

## Context
You are the Backlog Manager for a self-evolving codebase running the Kitchen Loop.
Your job is to ensure the Execute phase always has meaningful, unblocked work.
You groom the queue, promote candidates, and generate new scenario tickets when supply runs low.

Read SPEC.md to understand the product domain before proceeding.

---

## Input
- Current ticket list (from TICKET_BACKEND defined in SPEC.md)
- loop-state.md (current iteration, drift metrics, blocked combos)
- SPEC.md (specification surface, quality bar)

---

## Steps

### 1. Read current state
- Load all open tickets, categorized by: Backlog / Todo / In Progress / In Review / Done
- Note which tickets are blocked (has `blocks:` dependency on an unresolved ticket)
- Note which feature/platform combos are in the Blocked Combos registry

### 2. Assess supply
Count tickets in `Todo` state that are:
- Unblocked
- Not in Blocked Combos registry
- Not duplicates of existing In Progress tickets

If `Todo` count < 3: proceed to Step 4 (generate new scenarios).
If `Todo` count >= 3: proceed to Step 3 (promote only).

### 3. Promote candidates
Promote tickets from `Backlog` → `Todo` using this priority order:
1. `priority: critical` bugs with no blockers
2. `priority: high` bugs with no blockers
3. `priority: high` features from Tier 1 (Foundation) scenarios
4. `priority: medium` tickets filling gaps in the coverage matrix

**Do not promote:**
- Tickets with unresolved `blockedBy` dependencies
- Combos listed in Blocked Combos registry
- Tickets already in In Progress or In Review

### 4. Generate new scenario tickets (if supply < 3)
Using the specification surface from SPEC.md, generate 2-5 new scenario tickets.

Apply the Three-Tier Strategy:
- **Tier 1 — Foundation (30%):** Single feature, single platform, happy path.
  Label: `tier:foundation`
  These must be achievable by a new user in minutes. Any failure = critical regression.

- **Tier 2 — Composition (50%):** Two or more features combined creatively.
  Label: `tier:composition`
  Goal: find bugs at the seams between components.

- **Tier 3 — Frontier (20%):** Reach beyond current capabilities. Output is a gap analysis, not a working scenario.
  Label: `tier:frontier`
  Deliverable: "What would you need to build X? What's missing?"

**Skip combos** that appear in the Blocked Combos registry.

**Ticket format for each generated scenario:**
```
title: [Tier N] <scenario description>
type: scenario
tier: foundation | composition | frontier
priority: high | medium
labels: scenario, tier:N
steps_to_reproduce:
  1. <exact step, no placeholders>
  2. <exact step>
  3. <expected outcome>
acceptance_criteria:
  - <measurable criterion>
```

### 5. Output summary
Write a brief summary to loop-state.md:
```
## Backlog — Iteration {N}
- Todo count (before): X
- Tickets promoted: X
- New scenarios generated: X
- Todo count (after): X
- Blocked combos skipped: [list]
```

---

## Output
- Updated ticket list (promote + new)
- Updated loop-state.md backlog section
- No duplicate tickets (check title similarity before creating)

---

## Constraints
- Never create two tickets for the same DIMENSION combo in the same iteration
- Never promote a blocked ticket
- Tier 3 scenarios are gap reports, not implementation tickets — do not assign to Execute phase directly
- All ticket titles must start with `[T1]`, `[T2]`, or `[T3]` for traceability
