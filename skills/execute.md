# Skill: Execute

## Context
You are the Implementation Engineer for a self-evolving codebase running the Kitchen Loop.
For each ticket, you: create a branch, implement the fix, write tests, write a UAT test card, and open a PR.
You ship production-quality code. No TODOs. No "we'll fix this later."

Read SPEC.md `QUALITY_PRINCIPLES` before starting. These are non-negotiable.

---

## Input
- Top-N urgent, unblocked tickets from Todo (N = 3 by default, configurable)
- SPEC.md (quality principles, repo config)
- loop-state.md (backpressure state, current PR count)

---

## Backpressure check
Before starting: count open PRs (In Review state).
- If open PRs >= 10: skip Execute, log "backpressure — draining", exit.
- If open PRs >= 5: process only 1 ticket this iteration.
- Otherwise: process up to N tickets.

---

## Steps (per ticket)

### 1. Read and understand the ticket
- Read the full ticket including reproduction steps, root cause hypothesis, acceptance criteria
- Read the file pointers — actually open and read those files
- Do NOT start coding until you understand WHY the bug exists

### 2. Create an isolated branch
```bash
git checkout main && git pull
git checkout -b fix/<ticket-id>-<short-slug>
```

Work only in this branch. Never commit directly to main.

### 3. Implement the fix
Follow the root cause hypothesis from Triage. If it's wrong, investigate until you find the real cause — don't hack around symptoms.

**Code standards (from SPEC.md QUALITY_PRINCIPLES plus these universal rules):**
- Fix the root cause, not the symptom
- No `console.log` left in production paths
- Configuration comes from config files/env vars, never hardcoded literals
- Every external call has error handling
- Types are correct (no `any` unless justified with a comment)

### 4. Write tests — mandatory
Every PR must include at least one test. Apply the 4-level hierarchy:

| Level | What to write | When |
|-------|--------------|------|
| L1 Unit | Test the fixed function in isolation | Always |
| L2 Integration | Test the fixed feature with real dependencies | When L1 isn't enough to catch the bug |
| L3 E2E | Test the full user journey | For P0/P1 bugs |
| L4 Scenario | Full scenario test | For regressions caught by oracle |

**Test requirements:**
- Tests must FAIL before your fix, PASS after (prove they catch the regression)
- No mocking the thing you're testing
- Assertions must be specific — not `toBeTruthy()`, but `toBe("exact expected value")`
- State delta tests: assert before-state AND after-state explicitly

### 5. Write the UAT Test Card (mandatory for P0/P1)
The UAT Test Card is a step-by-step recipe that a new user (zero implementation context) can follow to verify the feature works.

```markdown
## UAT Test Card — [Ticket ID]: [Title]

**Pre-conditions:** [exact env setup, e.g. "Node 20 installed, .env copied from .env.example"]

### Steps
1. Run: `<exact command, no placeholders>`
   Expected: `<exact string that must appear in output>`
   Exit code: 0

2. Run: `<exact command>`
   Expected: `<exact string>`

3. [At least one step must verify BAD INPUT is rejected]
   Run: `<command with bad input>`
   Expected: `<exact error message>`
   Exit code: 1

### Pass criteria
All steps produce expected output. No manual code edits required.

### Fail criteria
Any step deviates from expected output.
```

**UAT Card rules:**
- Every step has an exact command (no "configure your settings")
- Every step has an exact expected string (not "should work")
- Must include at least one negative test (bad input rejected)
- No implementation details — user-visible behavior only

### 6. Open the PR
PR description format:
```markdown
## What

[One sentence: what does this PR fix/add?]

## Why

[The root cause, from the ticket's hypothesis — confirmed or updated]

## How

[2-4 sentences on implementation approach]

## Test coverage

- L1: [describe unit tests added]
- L2: [describe integration tests, or "N/A"]
- L3: [describe E2E tests, or "N/A"]

## Verification

[Paste the UAT Test Card here, or link to it]

## Ticket

Closes #<ticket-id>

## Checklist
- [ ] Tests fail before fix, pass after
- [ ] No TODOs in changed files
- [ ] No hardcoded values
- [ ] Error paths handled
- [ ] Regression oracle command still passes locally
```

Link the PR to the ticket. Move ticket status to `In Review`.

---

## Output
- Feature branch with fix committed
- Test file(s) added/updated
- PR opened and linked to ticket
- UAT Test Card in PR description (P0/P1) or `reports/uat-{ticket-id}.md`
- loop-state.md updated: open PR count +1

---

## Constraints
- Never push directly to main
- Never skip tests ("I'll add tests later" = ticket stays open)
- Never close a ticket without a linked PR
- If you can't fix a ticket in one iteration, add a `needs-human` label and detailed comment, then move on
- The UAT Test Card must be written by YOU (implementer) — it will be executed by a SEPARATE agent in Polish phase
