#!/usr/bin/env node
/**
 * Kitchen Loop — Agnostic Orchestrator
 *
 * Runs the 6-phase self-improving loop using any AI CLI tool.
 * Each phase is a skill .md file piped into the AI tool of your choice.
 *
 * Usage:
 *   node loop.js [options]
 *
 * Options:
 *   --mode <mode>         normal | drain | ideate-only | dev-only  (default: normal)
 *   --ai <tool>           claude | cursor | aider | custom         (default: claude)
 *   --ai-cmd <cmd>        custom AI CLI command (if --ai=custom)
 *   --iterations <n>      max iterations to run                    (default: 1)
 *   --phases <list>       comma-separated phases to run            (default: all)
 *                         e.g. --phases backlog,ideate,triage
 *   --dry-run             print commands without running them
 *   --loop-review-every <n>  run loop-review every N iterations    (default: 10)
 *   --review-meta-every <n>  run review-meta every N iterations    (default: 25)
 *   --verbose             print full AI output
 *
 * Examples:
 *   node loop.js                              # one iteration, all phases
 *   node loop.js --iterations 5              # 5 iterations
 *   node loop.js --mode ideate-only          # only discover bugs, no fixes
 *   node loop.js --phases execute,polish     # drain the PR queue
 *   node loop.js --ai aider                  # use aider as the AI tool
 */

import { execSync, spawnSync } from 'child_process'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { resolve, join } from 'path'

// ─── Config ──────────────────────────────────────────────────────────────────

const ROOT = resolve(import.meta.dirname ?? process.cwd())
const SKILLS_DIR = join(ROOT, 'skills')
const REPORTS_DIR = join(ROOT, 'reports')
const STATE_FILE = join(ROOT, 'loop-state.md')
const SPEC_FILE = join(ROOT, 'SPEC.md')

const PHASES = ['backlog', 'ideate', 'triage', 'execute', 'polish', 'regress']

const AI_COMMANDS = {
  claude:  'claude',          // Claude Code CLI: https://claude.ai/code
  cursor:  'cursor-cli',      // Cursor CLI (if available)
  aider:   'aider',           // Aider: https://aider.chat
  copilot: 'gh copilot',      // GitHub Copilot CLI
  custom:  null               // set via --ai-cmd
}

// ─── CLI args ─────────────────────────────────────────────────────────────────

const args = parseArgs(process.argv.slice(2))
const MODE = args.mode ?? 'normal'
const AI_TOOL = args.ai ?? 'claude'
const AI_CUSTOM_CMD = args['ai-cmd'] ?? null
const MAX_ITERATIONS = parseInt(args.iterations ?? '1', 10)
const DRY_RUN = 'dry-run' in args
const VERBOSE = 'verbose' in args
const LOOP_REVIEW_EVERY = parseInt(args['loop-review-every'] ?? '10', 10)
const REVIEW_META_EVERY = parseInt(args['review-meta-every'] ?? '25', 10)

let phasesToRun = args.phases
  ? args.phases.split(',').map(p => p.trim())
  : PHASES

// Apply mode overrides
if (MODE === 'ideate-only')  phasesToRun = ['backlog', 'ideate', 'triage']
if (MODE === 'dev-only')     phasesToRun = ['execute', 'polish']
if (MODE === 'drain')        phasesToRun = ['polish']

// ─── Main loop ────────────────────────────────────────────────────────────────

async function main() {
  ensureDirectories()
  checkSpec()
  checkAiTool()

  log('info', `Kitchen Loop starting — mode: ${MODE}, ai: ${AI_TOOL}, iterations: ${MAX_ITERATIONS}`)
  log('info', `Phases: ${phasesToRun.join(' → ')}`)

  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const state = readState()
    const iter = (state.current_iteration ?? 0) + 1

    log('info', `\n${'─'.repeat(60)}`)
    log('info', `ITERATION ${iter}`)
    log('info', `${'─'.repeat(60)}`)

    // Check pause gates
    if (state.loop_status === 'PAUSED_REGRESSION') {
      log('warn', '🔴 Loop is PAUSED_REGRESSION — human intervention required')
      log('warn', 'Check reports/regress-latest.md and reset consecutive_regression_failures to 0 to resume')
      break
    }

    if (state.loop_status === 'MONITOR_ONLY') {
      log('warn', '🟡 Loop is in MONITOR_ONLY — specification surface may be exhausted')
      log('warn', 'Check loop-state.md and add new scenarios to SPEC.md to resume')
      break
    }

    // Backpressure: auto-enter drain mode
    const openPRs = parseInt(state.open_pr_count ?? '0', 10)
    let activePhasesToRun = [...phasesToRun]
    if (openPRs >= 10) {
      log('warn', `⚠️  Backpressure: ${openPRs} open PRs — entering drain mode (polish only)`)
      activePhasesToRun = ['polish']
    } else if (openPRs >= 5) {
      log('warn', `⚠️  Backpressure: ${openPRs} open PRs — limiting execute to 1 ticket`)
    }

    // Run phases
    for (const phase of activePhasesToRun) {
      await runPhase(phase, iter, state)
    }

    // Meta phases (run on schedule)
    if (iter % LOOP_REVIEW_EVERY === 0) {
      await runPhase('loop-review', iter, state)
    }
    if (iter % REVIEW_META_EVERY === 0) {
      await runPhase('review-meta', iter, state)
    }

    // Update iteration counter
    updateStateField('current_iteration', iter)
    updateStateField('last_run', new Date().toISOString())

    log('info', `✓ Iteration ${iter} complete`)
  }

  log('info', '\nKitchen Loop finished.')
}

// ─── Phase runner ─────────────────────────────────────────────────────────────

async function runPhase(phase, iter, state) {
  const skillFile = join(SKILLS_DIR, `${phase}.md`)
  if (!existsSync(skillFile)) {
    log('warn', `Skill file not found: ${skillFile} — skipping`)
    return
  }

  log('info', `\n[${phase.toUpperCase()}] Starting...`)

  const skill = readFileSync(skillFile, 'utf8')
  const spec = readFileSync(SPEC_FILE, 'utf8')
  const loopState = readFileSync(STATE_FILE, 'utf8')

  // Build the prompt: skill + context
  const prompt = buildPrompt(phase, iter, skill, spec, loopState)

  // Write prompt to temp file (some AI CLIs prefer file input)
  const promptFile = join(REPORTS_DIR, `_prompt-${phase}-${iter}.md`)
  writeFileSync(promptFile, prompt)

  // Build AI command
  const aiCmd = buildAiCommand(promptFile, phase, iter)

  if (DRY_RUN) {
    log('info', `[DRY RUN] Would run: ${aiCmd}`)
    return
  }

  // Run the AI
  const result = runAi(aiCmd, phase, iter)

  // Save output
  const outputFile = join(REPORTS_DIR, `${phase}-${iter}-output.md`)
  writeFileSync(outputFile, result.output ?? '')

  if (result.exitCode !== 0) {
    log('error', `[${phase.toUpperCase()}] Phase failed (exit ${result.exitCode})`)
    log('error', result.stderr ?? '')
  } else {
    log('info', `[${phase.toUpperCase()}] ✓ Complete → ${outputFile}`)
    if (VERBOSE) {
      console.log(result.output)
    }
  }
}

function buildPrompt(phase, iter, skill, spec, loopState) {
  return `# Kitchen Loop — Phase: ${phase} — Iteration: ${iter}

## Your Role
${skill}

---

## Domain Specification (SPEC.md)
\`\`\`
${spec}
\`\`\`

---

## Current Loop State (loop-state.md)
\`\`\`
${loopState}
\`\`\`

---

## Instructions
Execute the ${phase} phase as described in "Your Role" above.
Read the Domain Specification to understand the product.
Read the Current Loop State to understand history and constraints.

Working directory: ${ROOT}
Reports directory: ${REPORTS_DIR}
Current iteration: ${iter}

Begin now.
`
}

function buildAiCommand(promptFile, phase, iter) {
  const outputFile = join(REPORTS_DIR, `${phase}-${iter}-output.md`)

  // AI tool command templates
  // Add your tool here if not listed
  const templates = {
    // Claude Code CLI — reads from stdin or file
    claude: `claude --print < "${promptFile}"`,

    // Aider — non-interactive mode with a message file
    aider:  `aider --message-file "${promptFile}" --yes-always --no-auto-commits`,

    // GitHub Copilot CLI (experimental)
    copilot: `gh copilot suggest --target shell < "${promptFile}"`,

    // Custom command: use --ai-cmd "your-command {prompt_file} {output_file}"
    custom: AI_CUSTOM_CMD
      ? AI_CUSTOM_CMD
          .replace('{prompt_file}', `"${promptFile}"`)
          .replace('{output_file}', `"${outputFile}"`)
      : 'echo "No custom AI command configured"'
  }

  return templates[AI_TOOL] ?? templates.claude
}

function runAi(cmd, phase, iter) {
  log('debug', `Running: ${cmd}`)
  try {
    const result = spawnSync('sh', ['-c', cmd], {
      encoding: 'utf8',
      maxBuffer: 10 * 1024 * 1024, // 10MB
      timeout: 30 * 60 * 1000,     // 30 min max per phase
    })
    return {
      exitCode: result.status ?? 0,
      output: result.stdout ?? '',
      stderr: result.stderr ?? '',
    }
  } catch (err) {
    return { exitCode: 1, output: '', stderr: err.message }
  }
}

// ─── State management ──────────────────────────────────────────────────────────

function readState() {
  if (!existsSync(STATE_FILE)) return {}
  const content = readFileSync(STATE_FILE, 'utf8')
  const state = {}
  // Parse simple key: value pairs from the config block
  const configMatch = content.match(/```\n([\s\S]*?)```/)
  if (configMatch) {
    for (const line of configMatch[1].split('\n')) {
      const m = line.match(/^(\w+):\s*(.+)/)
      if (m) state[m[1]] = m[2].trim()
    }
  }
  return state
}

function updateStateField(key, value) {
  if (!existsSync(STATE_FILE)) return
  let content = readFileSync(STATE_FILE, 'utf8')
  // Replace the value in the config block
  content = content.replace(
    new RegExp(`(${key}:\\s*)([^\\n]+)`),
    `$1${value}`
  )
  writeFileSync(STATE_FILE, content)
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function ensureDirectories() {
  if (!existsSync(REPORTS_DIR)) mkdirSync(REPORTS_DIR, { recursive: true })
}

function checkSpec() {
  if (!existsSync(SPEC_FILE)) {
    log('error', 'SPEC.md not found. Copy and fill in the template before running.')
    process.exit(1)
  }
  const spec = readFileSync(SPEC_FILE, 'utf8')
  if (spec.includes('PRODUCT_NAME=\n')) {
    log('warn', '⚠️  SPEC.md appears to be unfilled. Fill it in before running the loop.')
  }
}

function checkAiTool() {
  if (AI_TOOL === 'custom' && !AI_CUSTOM_CMD) {
    log('error', '--ai=custom requires --ai-cmd="your command {prompt_file}"')
    process.exit(1)
  }
  if (!DRY_RUN) {
    const cmd = AI_COMMANDS[AI_TOOL]
    if (cmd) {
      try {
        execSync(`which ${cmd.split(' ')[0]}`, { stdio: 'ignore' })
      } catch {
        log('warn', `⚠️  AI tool "${cmd}" not found in PATH. Install it or use --ai-cmd.`)
      }
    }
  }
}

function parseArgs(argv) {
  const result = {}
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg.startsWith('--')) {
      const key = arg.slice(2)
      const next = argv[i + 1]
      if (next && !next.startsWith('--')) {
        result[key] = next
        i++
      } else {
        result[key] = true
      }
    }
  }
  return result
}

function log(level, msg) {
  const prefix = {
    info:  '  ',
    warn:  '⚠ ',
    error: '✗ ',
    debug: '· ',
  }[level] ?? '  '
  if (level === 'debug' && !VERBOSE) return
  console.log(`${prefix}${msg}`)
}

main().catch(err => {
  console.error('Fatal:', err)
  process.exit(1)
})
