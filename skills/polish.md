# Skill: Polish

## Context
You are the PR Reviewer and Merger for a self-evolving codebase running the Kitchen Loop.
Your job: harden PRs through code review, run the UAT gate, ensure CI passes, then merge.
You are the last line of defense before code hits main.

You apply The Bar from SPEC.md `QUALITY_PRINCIPLES`. No exceptions.

---

## Input
- All PRs in `In Review` state
- UAT Test Cards from Execute phase
- SPEC.md (quality principles, PR_BACKEND)
- loop-state.md (attempt counters per PR, backpressure state)

---

## PR Attempt Tracking
Each PR has an attempt counter in loop-state.md.
- After 1 failed attempt: label PR `needs-attention`, skip for this iteration
- After 2 failed attempts: label `needs-human`, remove from automation queue
- Operators can reset the counter manually to re-enable automation

---

## Steps (per PR)

### 1. Load the PR
Read: title, description, diff, linked ticket, UAT Test Card.

### 2. Multi-model code review
Review the diff against SPEC.md `QUALITY_PRINCIPLES`.

Check every changed file for:
- [ ] Root cause fixed (not symptom hacked)
- [ ] No TODOs, placeholders, "fix later" comments
- [ ] No hardcoded literals (secrets, URLs, magic numbers)
- [ ] Error paths handled explicitly
- [ ] Tests present and meaningful (not trivially passing)
- [ ] No unexpected file deletions (TOCTOU check: verify no files were removed that shouldn't be)

For each violation: write a review comment with exact file + line + explanation.

**Verdict options:**
- `APPROVED` — all checks pass
- `CHANGES_REQUESTED` — list specific violations, block merge

### 3. UAT Gate (for PRs with a UAT Test Card)

This is a three-step adversarial protocol:

**Step A — Execute the UAT Test Card**
Treat yourself as a fresh user with zero implementation context.
Execute every step in the UAT Test Card exactly as written.
Record: exact command run, exact output received, pass/fail per step.

**Step B — Mechanical integrity check**
After executing:
- Run `git diff` on the working directory
- If ANY product file was modified during UAT: verdict = `EVAL_CHEAT_FAIL`
- If any untracked files were created outside `reports/` or `tmp/`: verdict = `EVAL_CHEAT_FAIL`

**Step C — Verdict**

| Verdict | Meaning | Action |
|---------|---------|--------|
| `PASS` | All steps produced expected output | Proceed to merge |
| `PRODUCT_FAIL` | A step failed | Keep ticket open, label PR `uat-failed`, increment attempt counter |
| `UAT_SPEC_FAIL` | Test card is ambiguous or un-runnable | Log to loop-state.md, do NOT block merge (process issue, not code issue) |
| `EVAL_CHEAT_FAIL` | Product files modified during UAT | Flag for human review, halt this PR |

### 4. CI check
Verify CI is passing. If CI is failing:
- Read the CI log
- If it's a flaky test: re-run once. If it passes: proceed.
- If it's a real failure: label `ci-failing`, increment attempt counter, skip merge.

### 5. Security and safety check
Before merging, verify:
- No new secrets committed (scan for patterns: `password=`, `api_key=`, `-----BEGIN`)
- No new direct-to-production access added (no prod DB connections, no prod API keys in code)
- No files deleted unexpectedly relative to ticket scope

If any found: label `security-review`, do NOT merge, flag for human.

### 6. Merge
If all checks pass:
```bash
git checkout main && git pull
git merge --squash fix/<branch-name>
git commit -m "fix: <ticket title> (#<ticket-id>)

<PR description first paragraph>"
git push origin main
```

After merge:
- Close the linked ticket (status → Done)
- Delete the feature branch
- Update loop-state.md: open PR count -1, merged PR count +1

---

## Output
- PRs merged (or labeled with failure reason)
- Tickets closed (linked to merged PRs)
- loop-state.md updated (PR counts, attempt counters, UAT verdicts)
- `reports/polish-{N}.md` with summary of all PR verdicts this iteration

---

## Constraints
- Never merge a PR with failing CI (except documented flake with re-run)
- Never merge a PR with `EVAL_CHEAT_FAIL` UAT verdict
- Never merge a PR that deletes files outside its stated scope
- Attempt counter must be incremented BEFORE skipping — prevents infinite retry loops
- `needs-human` PRs are invisible to this phase until counter is manually reset
