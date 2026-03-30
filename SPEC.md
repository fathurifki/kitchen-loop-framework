# Kitchen Loop — Domain Specification

> **Fill in this file before running the loop.**
> This is the single source of truth for your domain. All 6 phases read from here.

---

## Product Name
<!-- e.g. "Kuliner Tycoon", "Raven of Justice", "Face Liveness SDK" -->
PRODUCT_NAME=

## Product Description (1-3 sentences)
<!-- What does this product do? Who uses it? -->
PRODUCT_DESC=

## Specification Surface
<!-- List every dimension your product claims to support.
     Format: DIMENSION_NAME: item1, item2, item3
     Example for a mobile SDK:
       PLATFORMS: Android, iOS
       FEATURES: face detection, liveness check, blur detection
       ACTION_TYPES: detect, validate, enroll
-->

DIMENSION_1_NAME=
DIMENSION_1_VALUES=

DIMENSION_2_NAME=
DIMENSION_2_VALUES=

DIMENSION_3_NAME=
DIMENSION_3_VALUES=

## How to "Use the Product"
<!-- How does an agent exercise this product end-to-end?
     e.g. "Run the CLI: npm run dev, then call the API endpoint"
     e.g. "Open the Godot editor, run the scene, interact via keyboard"
     e.g. "npm install, import SDK, call detectFace(imagePath)"
-->
USAGE_METHOD=

## Regression Oracle
<!-- What command/script proves the system still works?
     This MUST be automatable. No manual steps.
     e.g. "npm test"
     e.g. "pytest tests/ -x"
     e.g. "node scripts/smoke-test.js"
-->
ORACLE_COMMAND=
ORACLE_PASS_SIGNAL=   # string that appears in stdout on success
ORACLE_TIMEOUT_SEC=   # default: 300

## Ticket Management
<!-- Where do tickets live?
     Options: github, linear, jira, local (uses loop-state.md)
-->
TICKET_BACKEND=local

## PR/Version Control
<!-- Where is the codebase? -->
REPO_PATH=./
MAIN_BRANCH=main
PR_BACKEND=github   # github | gitlab | none

## Quality Bar
<!-- Domain-specific quality principles (will be enforced in Polish phase)
     Add or remove as needed.
-->
QUALITY_PRINCIPLES=
- No placeholder code or TODO in shipped files
- Every PR includes at least one test
- No hardcoded credentials or magic strings
- Error paths are handled explicitly, never silently swallowed

## Three-Tier Scenario Weights
<!-- Must sum to 100 -->
TIER_1_FOUNDATION_PCT=30    # "Does the basic stuff work?"
TIER_2_COMPOSITION_PCT=50   # "What breaks when we combine things?"
TIER_3_FRONTIER_PCT=20      # "What's missing for the next level?"

## Blocked Combos
<!-- Machine-readable list of DIMENSION combos that are known-broken.
     Format: DIMENSION_VALUE_1 x DIMENSION_VALUE_2 — reason
     Remove a line when the blocking ticket is resolved.
-->
# BLOCKED=
