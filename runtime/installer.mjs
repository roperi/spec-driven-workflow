#!/usr/bin/env node

import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

import { AGENT_FILES, SHARED_WORKFLOW_FILE } from './agents.mjs'

const VERSION = '3.0.0-next'
// A download address that names a commit; only then is a remote revision known.
const PINNED_SOURCE = /^https:\/\/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/([0-9a-f]{40})\/?$/u
const MANIFEST = '.sdw/install.json'
// Present only while a run is writing, or after one stopped partway. Every new
// content is staged under a fresh name beside its destination and then renamed
// into place, so a planned write whose staged file is gone did happen; one still
// staged did not.
const PENDING = '.sdw/install.pending.json'
const STAGED_NAME = /^\.sdw-staged-[0-9a-f]{32}$/u
const CANONICAL_AGENTS = AGENT_FILES
const TEMPLATES = ['assess.md', 'scope.md', 'spec.md', 'plan.md', 'tasks.md', 'validation.md', 'retrospect.md', 'next.md', 'review.md', 'work.md', 'constitution.md', 'technical-context.md']
const DOCS = ['integrations.md']
const TOOLS = new Set(['codex', 'opencode', 'claude'])
// The opt-in coordinator skill (--skills). Codex and OpenCode get the shared
// folder and Claude Code its own; both hold real copies of the same files.
const SKILLS = new Set(['coordinator'])
const SKILL_FILES = ['SKILL.md', 'references/installed.md', 'references/harnesses.md']
const SHARED_SKILL_DIR = '.agents/skills/sdw-coordinator'
const CLAUDE_SKILL_DIR = '.claude/skills/sdw-coordinator'
const SKILL_DIRS = [SHARED_SKILL_DIR, CLAUDE_SKILL_DIR]
const BEGIN = '<!-- BEGIN SPEC-DRIVEN-WORKFLOW MANAGED BLOCK -->'
const END = '<!-- END SPEC-DRIVEN-WORKFLOW MANAGED BLOCK -->'
const CONTEXT_README = '.sdw/project-context/README.md'
const CONTEXT_README_CONTENT = `# Project context

**Status: not configured.**

SDW reads this directory for durable project context:

- \`constitution.md\` — development law governing how specifications become code.
- \`technical-context.md\` — stack, repository map, authoritative commands, and
  hard boundaries.

Normal SDW work needs both files before scope. Planning drafts them from
\`.sdw/templates/constitution.md\` and \`.sdw/templates/technical-context.md\`
with you and stops once for your approval; until then \`check <work> plan\`
blocks. Compact work does not need them. To decline project context, ask the
agent to record the line \`Status: declined - YYYY-MM-DD - <reason>\` here; only
the owner decides that, and it lifts the block.

This directory is user-owned. SDW reads it; install may seed this notice once
when the directory is absent; install and update never create, overwrite, or
modify \`constitution.md\`, \`technical-context.md\`, or any other file here.
`
const MODES = ['tracked', 'records-only', 'local-only']
const EXCLUDE_BEGIN = '# BEGIN SPEC-DRIVEN-WORKFLOW EXCLUDE BLOCK (managed by sdw; do not edit)'
const EXCLUDE_END = '# END SPEC-DRIVEN-WORKFLOW EXCLUDE BLOCK'
const EXCLUDE_LABEL = '.git/info/exclude'
const HOOK_MARKER = '# SPEC-DRIVEN-WORKFLOW PUSH GUARD (managed by sdw)'
const HOOK_LABEL = '.git/hooks/sdw-push-guard'
const MANUAL_GUARD_SNIPPET = `sdw_refs=$(cat); sdw_guard="$(git rev-parse --git-common-dir)/hooks/sdw-push-guard"
[ ! -e "$sdw_guard" ] || printf '%s\\n' "$sdw_refs" | "$sdw_guard" "$@" || exit 1
exec <<SDW_REFS
$sdw_refs
SDW_REFS`
const MACHINERY_EXCLUDES = ['/.sdw/sdw.mjs', '/.sdw/agents.mjs', '/.sdw/render.mjs', '/.sdw/installer.mjs', '/.sdw/agents/', '/.sdw/templates/', '/.sdw/docs/']
const LOCAL_ONLY_EXCLUDES = ['/.sdw/', ...SKILL_DIRS.map((directory) => `/${directory}`)]
const LOCAL_ONLY_WARNING = `Warning: local-only mode. SDW records (.sdw/work/ and .sdw/project-context/) now live only on this machine: they are excluded from Git, so you must back up that data yourself. A fresh clone has neither the exclusion nor SDW.`
const USAGE = 'Usage: installer.mjs install|update [--tools codex,opencode,claude] [--skills coordinator|none] [--dry-run] [--mode tracked|records-only|local-only] [--source-dir DIR]'

class InstallerError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
  }
}

const fail = (code, message) => { throw new InstallerError(code, message) }
const lstatOrNull = (target) => {
  try { return fs.lstatSync(target) } catch (error) { if (error.code === 'ENOENT') return null; throw error }
}
const sha256 = (content) => crypto.createHash('sha256').update(content).digest('hex')
const sourcePath = (root, relative) => path.join(root, relative)

// Shared managed-destination guard. The manifest is planned outside
// prepareFile, so it must use the same symlink refusal as every other managed
// file; otherwise a symlinked manifest can be read, compared, and reported as
// unchanged without ever replacing the link.
const assertSafeDestination = (targetRoot, relative) => {
  const target = path.join(targetRoot, relative)
  if (!target.startsWith(`${targetRoot}${path.sep}`)) fail('UNSAFE_PATH', `managed destination escapes target: ${relative}`)
  const parts = relative.split(/[\\/]/u)
  let parent = targetRoot
  for (const part of parts.slice(0, -1)) {
    parent = path.join(parent, part)
    if (lstatOrNull(parent)?.isSymbolicLink()) fail('UNSAFE_PATH', `${relative}: destination parent is a symlink`)
  }
  if (lstatOrNull(target)?.isSymbolicLink()) fail('UNSAFE_PATH', `${relative}: destination is a symlink`)
  return target
}

const gitRoot = () => {
  try { return execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim() } catch { fail('NOT_GIT_REPOSITORY', 'target must be an ordinary Git repository') }
}

const gitRevision = (directory) => {
  try { return execFileSync('git', ['-C', directory, 'rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() } catch { return null }
}

const isSourceRepository = (directory) => fs.existsSync(path.join(directory, 'maintainer', 'export', 'public-export.json')) && fs.existsSync(path.join(directory, 'agents'))

const parseArgs = (args) => {
  const values = { tools: null, dryRun: false, sourceDir: process.env.SPEC_DRIVEN_WORKFLOW_SOURCE_DIR ?? '', sourceUrl: process.env.SPEC_DRIVEN_WORKFLOW_REPO_URL ?? 'https://raw.githubusercontent.com/roperi/spec-driven-workflow/main' }
  const positional = []
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index]
    if (arg === '--dry-run') values.dryRun = true
    else if (arg === '--tools') {
      if (!args[index + 1]) fail('USAGE', '--tools requires a comma-separated tool list')
      values.tools = args[++index]
    } else if (arg === '--skills') {
      if (!args[index + 1]) fail('USAGE', '--skills requires coordinator, or none on update')
      values.skills = args[++index]
    } else if (arg === '--source-dir') {
      if (!args[index + 1]) fail('USAGE', '--source-dir requires a directory')
      values.sourceDir = args[++index]
    } else if (arg === '--source-url') {
      if (!args[index + 1]) fail('USAGE', '--source-url requires a URL')
      values.sourceUrl = args[++index]
    }
    else if (arg === '--mode') {
      const mode = args[++index]
      if (!MODES.includes(mode)) fail('USAGE', `--mode must be one of ${MODES.join(', ')}`)
      values.mode = mode
    }
    else if (arg === '--help' || arg === '-h') values.help = true
    else if (arg.startsWith('--')) fail('USAGE', `unknown option: ${arg}`)
    else positional.push(arg)
  }
  if (values.help) return values
  if (!['install', 'update'].includes(positional[0])) fail('USAGE', USAGE)
  if (positional.length !== 1) fail('USAGE', USAGE)
  values.command = positional[0]
  return values
}

const selectedTools = (raw, manifest, command) => {
  const selected = raw ?? (command === 'update' ? manifest?.selected_tools?.join(',') : null)
  if (!selected) fail('TOOLS_REQUIRED', `${command} requires --tools codex,opencode,claude${command === 'update' ? ' or an existing .sdw/install.json selection' : ''}`)
  const tools = [...new Set(selected.split(',').map((item) => item.trim()).filter(Boolean))]
  if (!tools.length || tools.some((tool) => !TOOLS.has(tool))) fail('TOOLS_INVALID', `supported tools are codex, opencode, and claude; received ${selected}`)
  return tools
}

// absent from the manifest means no skills; `none` exists only to clear it.
const selectedSkills = (raw, manifest, command) => {
  const recorded = manifest?.selected_skills ?? []
  if (!Array.isArray(recorded) || recorded.some((skill) => !SKILLS.has(skill))) fail('MANIFEST_INVALID', `${MANIFEST}: unknown selected_skills; repair or remove this installation manifest before retrying`)
  if (raw === undefined) return recorded
  if (command === 'update' && raw === 'none') return []
  const skills = [...new Set(raw.split(',').map((item) => item.trim()).filter(Boolean))]
  if (!skills.length || skills.some((skill) => !SKILLS.has(skill))) fail('SKILLS_INVALID', `--skills accepts coordinator${command === 'update' ? ' or none' : ''}; received ${raw}`)
  return skills
}

// Empty folders, and files an unfinished run staged, are nothing to preserve.
const holdsNothing = (targetRoot, directory, staged) => fs.readdirSync(path.join(targetRoot, directory), { withFileTypes: true })
  .every((entry) => entry.isDirectory() ? holdsNothing(targetRoot, `${directory}/${entry.name}`, staged) : staged.has(`${directory}/${entry.name}`))

// Skill folders SDW may not write into: a symlink, or anything present that it
// does not own.
const skillObstacles = (targetRoot, owned, staged = new Set()) => SKILL_DIRS.flatMap((directory) => {
  const target = path.join(targetRoot, directory)
  const stat = lstatOrNull(target)
  if (!stat) return []
  if (stat.isSymbolicLink()) return [{ directory, kind: 'symlink' }]
  if (owned.some((file) => file.startsWith(`${directory}/`))) return []
  if (stat.isDirectory() && holdsNothing(targetRoot, directory, staged)) return []
  return [{ directory, kind: stat.isDirectory() ? 'folder' : 'file' }]
})

// Only a link that resolves to the shared folder belongs to the old hand copy.
const linksToSharedSkill = (targetRoot) => {
  const link = path.join(targetRoot, CLAUDE_SKILL_DIR)
  return path.resolve(path.dirname(link), fs.readlinkSync(link)) === path.join(targetRoot, SHARED_SKILL_DIR)
}

// Names what blocks this request, plus the old hand copy's link to it. SDW
// cannot verify what a folder or file holds, so the user is told to move it
// aside, never to delete it; only the old link is simply removed.
const failHandCopy = (targetRoot, obstacles, destinations) => {
  const blocking = obstacles.filter((obstacle) => destinations.includes(obstacle.directory))
  if (!blocking.length) return
  const named = obstacles.filter((obstacle) => blocking.includes(obstacle) || (
    obstacle.directory === CLAUDE_SKILL_DIR && obstacle.kind === 'symlink' &&
    blocking.some((other) => other.directory === SHARED_SKILL_DIR) && linksToSharedSkill(targetRoot)
  ))
  const isOldLink = (obstacle) => obstacle.directory === CLAUDE_SKILL_DIR && obstacle.kind === 'symlink' && linksToSharedSkill(targetRoot)
  const phrase = (obstacles) => obstacles.map((obstacle) => `the ${obstacle.kind} ${obstacle.directory}`).join(' and ')
  const moved = named.filter((obstacle) => !isOldLink(obstacle))
  const removed = named.filter(isOldLink)
  const steps = [
    ...(moved.length ? [`move ${phrase(moved)} out of the skills folders and keep ${moved.length > 1 ? 'them' : 'it'}`] : []),
    ...(removed.length ? [`remove ${phrase(removed)}`] : []),
  ].join(', ')
  const afterwards = moved.length ? ' Delete what you moved only after checking that it is your old hand copy with nothing to keep.' : ''
  fail('OWNERSHIP_CONFLICT', `${blocking[0].directory}: not owned by SDW; it looks like a hand copy of the coordinator skill. To continue, ${steps}, then rerun.${afterwards}`)
}

const validateManifestPaths = (targetRoot, parsed, code = 'MANIFEST_INVALID', label = MANIFEST) => {
  const managedPaths = [...Object.keys(parsed.files), ...Object.keys(parsed.blocks ?? {})]
  for (const relative of managedPaths) {
    if (typeof relative !== 'string' || relative === '') fail(code, `${label}: managed path must be a non-empty string`)
    const segments = relative.split(/[\\/]/u)
    if (path.isAbsolute(relative) || segments.some((segment) => segment === '' || segment === '.' || segment === '..')) {
      fail(code, `${label}: unsafe managed path '${relative}'; repair or remove the unrecognized file before retrying`)
    }
    if (segments.includes('.git')) fail(code, `${label}: managed path '${relative}' targets Git metadata`)
    const target = path.join(targetRoot, relative)
    if (target !== path.join(targetRoot, ...segments) || !target.startsWith(`${targetRoot}${path.sep}`)) {
      fail(code, `${label}: managed path '${relative}' escapes the target repository`)
    }
    let current = targetRoot
    for (const [index, segment] of segments.entries()) {
      current = path.join(current, segment)
      if (!lstatOrNull(current)?.isSymbolicLink()) continue
      const directory = segments.slice(0, index + 1).join('/')
      if (SKILL_DIRS.includes(directory)) failHandCopy(targetRoot, skillObstacles(targetRoot, Object.keys(parsed.files)), [directory])
      fail(code, `${label}: managed path '${relative}' contains a symlink`)
    }
  }
}

const readManifest = (targetRoot) => {
  const filename = assertSafeDestination(targetRoot, MANIFEST)
  if (!fs.existsSync(filename)) return null
  try {
    const parsed = JSON.parse(fs.readFileSync(filename, 'utf8'))
    if (!Array.isArray(parsed.selected_tools) || !parsed.files || typeof parsed.files !== 'object') fail('MANIFEST_INVALID', `${MANIFEST}: repair or remove this unrecognized installation manifest before retrying`)
    validateManifestPaths(targetRoot, parsed)
    return parsed
  } catch (error) {
    if (error instanceof InstallerError) throw error
    fail('MANIFEST_INVALID', `${MANIFEST}: cannot read installation ownership: ${error.message}`)
  }
}

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const isHash = (value) => typeof value === 'string' && /^[0-9a-f]{64}$/u.test(value)
const isHashMap = (value) => isObject(value) && Object.values(value).every((hashes) => Array.isArray(hashes) && hashes.every(isHash))

const readPending = (targetRoot) => {
  const filename = assertSafeDestination(targetRoot, PENDING)
  const stat = lstatOrNull(filename)
  if (!stat) return null
  const invalid = (reason) => fail('PENDING_INVALID', `${PENDING}: ${reason}; repair this record of an interrupted run, or remove it (files that run wrote are then not owned by SDW) before retrying`)
  if (!stat.isFile()) invalid('not a regular file')
  let parsed
  try { parsed = JSON.parse(fs.readFileSync(filename, 'utf8')) } catch (error) { invalid(`cannot read: ${error.message}`) }
  if (!isObject(parsed) || parsed.schema_version !== 1 || !['staging', 'committing'].includes(parsed.phase) || typeof parsed.notice !== 'boolean' ||
    !isObject(parsed.written) || !isHashMap(parsed.written.files) || !isHashMap(parsed.written.blocks) ||
    !isObject(parsed.planned) || !Array.isArray(parsed.discard) || !Object.values(parsed.planned).every((entry) => isObject(entry) &&
      isHash(entry.hash) && typeof entry.staged === 'string' && [undefined, true].includes(entry.block))) invalid('unrecognized content')
  const staged = [...parsed.discard, ...Object.values(parsed.planned).map((entry) => entry.staged)]
  if (!staged.every((entry) => typeof entry === 'string' && STAGED_NAME.test(path.posix.basename(entry))) ||
    Object.entries(parsed.planned).some(([relative, entry]) => path.posix.dirname(entry.staged) !== path.posix.dirname(relative))) invalid('unsafe staged path')
  validateManifestPaths(targetRoot, { files: { ...parsed.written.files, ...parsed.planned }, blocks: parsed.written.blocks }, 'PENDING_INVALID', PENDING)
  validateManifestPaths(targetRoot, { files: Object.fromEntries(staged.map((entry) => [entry, true])) }, 'PENDING_INVALID', PENDING)
  return parsed
}

// What earlier unfinished runs are known to have written: the confirmed hashes
// they carried forward, and each planned write whose staged file is gone after
// every staged file had been created.
const writtenBy = (targetRoot, pending) => {
  const written = { files: { ...pending?.written.files }, blocks: { ...pending?.written.blocks } }
  if (pending?.phase !== 'committing') return written
  for (const [relative, { hash, staged, block }] of Object.entries(pending.planned)) {
    if (lstatOrNull(path.join(targetRoot, staged))) continue
    const listed = block ? written.blocks : written.files
    listed[relative] = [...new Set([...(listed[relative] ?? []), hash])]
  }
  return written
}

// The contents SDW is known to own at a path.
const ownedHashes = ({ manifest, written }, kind, relative) => [manifest?.[kind]?.[relative], ...(written[kind][relative] ?? [])].filter(Boolean)
const ownedFiles = ({ manifest, written }) => [...new Set([...Object.keys(manifest?.files ?? {}), ...Object.keys(written.files)])]

// Staged files an earlier run listed and left behind.
const leftStaged = (targetRoot, pending) => [...new Set([...(pending?.discard ?? []), ...Object.values(pending?.planned ?? {}).map((entry) => entry.staged)])]
  .filter((relative) => lstatOrNull(path.join(targetRoot, relative))?.isFile())

// A fresh name in the destination's own folder, so the rename stays on its mount.
const stagedName = () => `.sdw-staged-${crypto.randomBytes(16).toString('hex')}`
const stagedPathFor = (relative) => path.posix.join(path.posix.dirname(relative), stagedName())

// Exclusive create: a file that already has the name is never touched.
const createStaged = (filename, content) => {
  fs.mkdirSync(path.dirname(filename), { recursive: true })
  fs.writeFileSync(filename, content, { flag: 'wx', mode: 0o600 })
}

// For the two files the record cannot list: itself, and the exclude file.
const atomicWrite = (target, content, staged) => {
  try {
    createStaged(staged, content)
    if (process.env.SDW_TEST_INTERRUPT_BEFORE_RENAME === '1') throw new Error('injected interruption before rename')
    fs.renameSync(staged, target)
  } catch (error) {
    if (error.code !== 'EEXIST') try { fs.unlinkSync(staged) } catch {}
    throw error
  }
}

const writeRecord = (targetRoot, record) => atomicWrite(path.join(targetRoot, PENDING), `${JSON.stringify(record, null, 2)}\n`, path.join(targetRoot, stagedPathFor(PENDING)))

// Removes what installer runs staged: the listed files and, because the record
// cannot list its own, any staged name directly in .sdw/.
const discardStaged = (targetRoot, listed) => {
  const folder = path.dirname(PENDING)
  const own = lstatOrNull(path.join(targetRoot, folder))?.isDirectory()
    ? fs.readdirSync(path.join(targetRoot, folder)).filter((name) => STAGED_NAME.test(name)).map((name) => `${folder}/${name}`)
    : []
  for (const relative of new Set([...listed, ...own])) {
    const target = path.join(targetRoot, relative)
    if (lstatOrNull(target)?.isFile()) fs.unlinkSync(target)
  }
}

// Record first, with what is already confirmed; only then discard the earlier
// run's staged files, stage this run's, and declare the renames begun.
const stageRun = (targetRoot, writes, { written, stale, notice }) => {
  for (const plan of writes) plan.staged = stagedPathFor(plan.relative)
  const record = {
    schema_version: 1,
    phase: 'staging',
    written,
    planned: Object.fromEntries(writes.map(({ relative, hash, staged, block }) => [relative, { hash, staged, ...(block ? { block } : {}) }])),
    // Kept until they are gone, so a second interruption cannot strand them.
    discard: stale,
    notice,
  }
  writeRecord(targetRoot, record)
  discardStaged(targetRoot, stale)
  if (!writes.length) return
  for (const plan of writes) {
    try { createStaged(path.join(targetRoot, plan.staged), plan.content) } catch (error) {
      // Someone else's file has the name: take it off the list of ours.
      if (error.code === 'EEXIST') {
        delete record.planned[plan.relative]
        writeRecord(targetRoot, record)
      }
      throw error
    }
  }
  writeRecord(targetRoot, { ...record, phase: 'committing', discard: [] })
}

const modeOf = (values, manifest) => {
  if (manifest?.mode !== undefined && !MODES.includes(manifest.mode)) fail('MANIFEST_INVALID', `${MANIFEST}: unknown mode '${manifest.mode}'; repair or remove this installation manifest before retrying`)
  return values.mode ?? manifest?.mode ?? 'tracked'
}

// Exact generated paths only, so a user's own file of a similar shape is never
// ignored; every update rewrites the block, so a changed agent list follows.
const toolExcludes = (tools) => tools.flatMap((tool) => [
  ...CANONICAL_AGENTS.map((agent) => `/${nativeRelative(tool, agent)}`),
  ...(tool === 'claude' ? ['/.claude/rules/sdw.md'] : []),
])

const excludePatterns = (mode, tools) => {
  if (mode === 'tracked') return []
  const tool = toolExcludes(tools)
  return mode === 'records-only' ? [...MACHINERY_EXCLUDES, ...tool] : [...LOCAL_ONLY_EXCLUDES, ...tool]
}

const hookTarget = (targetRoot) => {
  let common
  try { common = execFileSync('git', ['-C', targetRoot, 'rev-parse', '--git-common-dir'], { encoding: 'utf8' }).trim() }
  catch { fail('NOT_GIT_REPOSITORY', 'target must be an ordinary Git repository') }
  return path.resolve(targetRoot, common, 'hooks')
}

const pushGuardContent = (patterns) => `#!/bin/sh\n${HOOK_MARKER}\nset -eu\nset -f\ntmp=$(mktemp) || exit 1\ntmpchanges=$(mktemp) || exit 1\ntrap \"rm -f \\"$tmp\\" \\"$tmpchanges\\"\" EXIT HUP INT TERM\npaths=${shellQuote(patterns.join(' '))}\nfailed() { echo "SDW push guard: cannot determine commits being sent: $*; refusing push" >&2; exit 1; }\nwhile IFS=' ' read -r local_ref local_oid remote_ref remote_oid; do\n  [ -n "\${local_ref:-}" ] || continue\n  case "$local_oid" in *[!0-9a-fA-F]*) failed "invalid local object id";; esac\n  case "$local_oid" in 0000000000000000000000000000000000000000*) continue;; esac\n  exclude=--not\n  if git cat-file -e "$remote_oid^{commit}" 2>/dev/null; then exclude="$exclude $remote_oid"; fi\n  commits=$(git rev-list "$local_oid" $exclude --remotes="$1") || failed "git rev-list failed"\n  [ -z "$commits" ] && continue\n  for commit in $commits; do\n    changes=$(git -c core.quotepath=false diff-tree --root --no-commit-id --name-only --diff-filter=d -r -c "$commit") || failed "git diff-tree failed"\n    printf \"%s\\n\" \"$changes\" >\"$tmpchanges\"\n    while IFS= read -r changed; do\n      for guarded in $paths; do base=\${guarded#/}; base=\${base%/}; changed=\${changed#/}; case "$changed" in "$base"|"$base"/*) printf '%s\\n' "$changed" >>"$tmp";; esac; done\n    done <\"$tmpchanges\"\n  done\ndone\ntest -s "$tmp" || exit 0\nsort -u "$tmp" | while IFS= read -r changed; do echo "  $changed" >&2; done\necho "SDW push guard: commits containing these SDW paths must be cleaned before pushing" >&2\nexit 1\n`

const preparePushGuard = (plans, targetRoot, patterns) => {
  const hooks = hookTarget(targetRoot)
  const guard = path.join(hooks, 'sdw-push-guard')
  const prePush = path.join(hooks, 'pre-push')
  if (lstatOrNull(guard)?.isSymbolicLink()) fail('UNSAFE_PATH', `${HOOK_LABEL}: destination is a symlink`)
  const prePushSymlink = Boolean(lstatOrNull(prePush)?.isSymbolicLink())
  let current = ''
  if (!prePushSymlink) try { current = fs.readFileSync(prePush, 'utf8') } catch (error) { if (error.code !== 'ENOENT') fail('TARGET_UNREADABLE', `.git/hooks/pre-push: cannot read destination: ${error.message}`) }
  let hooksPath = ''
  try { hooksPath = execFileSync('git', ['-C', targetRoot, 'config', '--get', 'core.hooksPath'], { encoding: 'utf8' }).trim() } catch {}
  if (patterns !== null) {
    const guardContent = pushGuardContent(patterns)
    try { fs.accessSync(lstatOrNull(guard) ? guard : hooks, fs.constants.W_OK) } catch (error) { if (error.code !== 'ENOENT') fail('TARGET_UNREADABLE', `${HOOK_LABEL}: cannot write destination: ${error.message}`) }
    const guardExists = fs.existsSync(guard)
    const guardMode = guardExists ? fs.statSync(guard).mode : 0
    const guardContentMatches = guardExists && fs.readFileSync(guard, 'utf8') === guardContent
    plans.push({ type: guardExists ? (guardContentMatches && (guardMode & 0o111) ? 'unchanged' : 'update') : 'create', relative: HOOK_LABEL, target: guard, content: Buffer.from(guardContent), executable: true, hook: true })
    const safePrePush = !hooksPath && !prePushSymlink && (!current || current.includes(HOOK_MARKER))
    if (safePrePush) {
      const wrapper = `#!/bin/sh\n${HOOK_MARKER}\nexec "$(dirname "$0")/sdw-push-guard" "$@"\n`
      const hookMode = fs.existsSync(prePush) ? fs.statSync(prePush).mode : 0
      plans.push({ type: current ? (current === wrapper && (hookMode & 0o111) ? 'unchanged' : 'update') : 'create', relative: '.git/hooks/pre-push', target: prePush, content: Buffer.from(wrapper), executable: true, hook: true })
    } else if (hooksPath || prePushSymlink || (current && !current.includes(HOOK_MARKER))) process.stdout.write(`Warning: pushes are NOT guarded because ${hooksPath ? 'core.hooksPath is set' : 'pre-push is not SDW-managed'}. Add the following snippet at the top of the active pre-push hook:\n${MANUAL_GUARD_SNIPPET}\n`)
    return
  }
  const count = worktreeCount(targetRoot)
  if (count !== 1) return
  for (const [target, label] of [[prePush, '.git/hooks/pre-push'], [guard, HOOK_LABEL]]) {
    if (target === prePush && prePushSymlink) continue
    if (!fs.existsSync(target)) continue
    let content
    try { content = fs.readFileSync(target, 'utf8') } catch (error) { fail('TARGET_UNREADABLE', `${label}: cannot read destination: ${error.message}`) }
    if (content.includes(HOOK_MARKER)) plans.push({ type: 'remove', relative: label, target, hook: true })
  }
}

// The exclude file is the one Git reads for this clone; in a linked worktree it
// lives in the shared Git directory, so one block covers every worktree.
const excludeTarget = (targetRoot) => {
  let named
  try { named = execFileSync('git', ['-C', targetRoot, 'rev-parse', '--git-path', 'info/exclude'], { encoding: 'utf8' }).trim() } catch { fail('NOT_GIT_REPOSITORY', 'target must be an ordinary Git repository') }
  return path.resolve(targetRoot, named)
}

const locateExcludeBlock = (current) => {
  const start = current.indexOf(EXCLUDE_BEGIN)
  const finish = current.indexOf(EXCLUDE_END)
  if ((start >= 0) !== (finish >= 0) || finish < start || (start >= 0 && (current.indexOf(EXCLUDE_BEGIN, start + 1) >= 0 || current.indexOf(EXCLUDE_END, finish + 1) >= 0))) fail('BLOCK_CONFLICT', `${EXCLUDE_LABEL}: exclude block markers are incomplete or duplicated; repair the file manually`)
  return { start, finish }
}

// null when Git cannot say: the caller then treats the clone as shared. A real
// listing always names at least this checkout, so a count below one means the
// output was unusable and is treated exactly like a failed call.
const worktreeCount = (targetRoot) => {
  try {
    const count = execFileSync('git', ['-C', targetRoot, 'worktree', 'list', '--porcelain'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter((line) => line.startsWith('worktree ')).length
    return count < 1 ? null : count
  } catch { return null }
}

// patterns === null removes the block (switch to tracked); the file is left
// alone when it holds no block. The block is shared by every worktree of the
// clone: with more than one worktree it is only widened (union), and removal is
// refused. Only the block and the separator the installer adds are ever touched.
// Returns the patterns now in force, or null when no block is written.
const prepareExclude = (plans, targetRoot, patterns) => {
  const target = excludeTarget(targetRoot)
  if (lstatOrNull(target)?.isSymbolicLink()) fail('UNSAFE_PATH', `${EXCLUDE_LABEL}: destination is a symlink`)
  let current = ''
  try { current = fs.readFileSync(target, 'utf8') } catch (error) { if (error.code !== 'ENOENT') fail('TARGET_UNREADABLE', `${EXCLUDE_LABEL}: cannot read destination: ${error.message}`) }
  const { start, finish } = locateExcludeBlock(current)
  if (patterns === null && start < 0) return null
  const count = worktreeCount(targetRoot)
  const unknown = count === null
  const shared = unknown || count > 1
  if (patterns === null && shared) fail('BLOCK_CONFLICT', unknown
    ? `${EXCLUDE_LABEL}: the number of worktrees could not be determined (git worktree list gave no usable answer), so the exclude block is treated as shared and cannot be removed here; edit ${EXCLUDE_LABEL} by hand to remove it`
    : `${EXCLUDE_LABEL}: the exclude block is shared with other worktrees of this clone, so one checkout cannot remove it; edit ${EXCLUDE_LABEL} by hand to narrow it`)
  try { fs.accessSync(lstatOrNull(target) ? target : path.dirname(target), fs.constants.W_OK) } catch (error) { if (error.code !== 'ENOENT') fail('TARGET_UNREADABLE', `${EXCLUDE_LABEL}: cannot write destination: ${error.message}`) }
  let content
  let written = patterns
  if (patterns === null) {
    // Exactly the block, its line ending, and the one blank separator line that
    // insertion adds; every other byte stays as it was.
    let before = current.slice(0, start)
    let after = current.slice(finish + EXCLUDE_END.length)
    if (after.startsWith('\n')) after = after.slice(1)
    if (before.endsWith('\n\n')) before = before.slice(0, -1)
    content = `${before}${after}`
  } else {
    if (shared && start >= 0) {
      const existing = current.slice(start + EXCLUDE_BEGIN.length, finish).split('\n').filter(Boolean)
      written = [...new Set([...existing, ...patterns])]
    }
    const block = `${EXCLUDE_BEGIN}\n${written.join('\n')}\n${EXCLUDE_END}`
    if (start >= 0) content = `${current.slice(0, start)}${block}${current.slice(finish + EXCLUDE_END.length)}`
    else if (!current) content = `${block}\n`
    else content = `${current}${current.endsWith('\n') ? '' : '\n'}\n${block}\n`
  }
  plans.push({ type: current ? (content === current ? 'unchanged' : 'update') : 'create', relative: EXCLUDE_LABEL, target, content: Buffer.from(content), exclude: true })
  return { patterns: written, shared, unknown }
}

const shellQuote = (value) => /^[\w@%+=:,./-]+$/u.test(value) ? value : `'${value.replaceAll("'", "'\\''")}'`

// Read-only: lists tracked files the mode excludes. The installer never
// untracks. A failed `git ls-files` is reported, never dropped.
const trackedExcluded = (targetRoot, patterns) => {
  const paths = []
  const failed = []
  for (const pattern of patterns) {
    const relative = pattern.replace(/^\//u, '').replace(/\/$/u, '')
    const glob = relative.includes('*')
    let listed
    try { listed = execFileSync('git', ['-C', targetRoot, 'ls-files', '-z', '--', `:(${glob ? 'glob' : 'literal'})${relative}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\0').filter(Boolean) } catch { failed.push(pattern); continue }
    if (glob) paths.push(...listed)
    else if (listed.length) paths.push(relative)
  }
  return { paths: [...new Set(paths)], failed }
}

const trackedReport = (paths) => `Warning: ${paths.length} excluded path${paths.length === 1 ? ' is' : 's are'} already tracked by Git, and an exclusion does not untrack: ${paths.join(', ')}
To stop tracking them (the files stay on disk), run:
  git rm -r --cached -- ${paths.map(shellQuote).join(' ')}
The installer does not run this, stage, or commit anything.`

const fetchText = async (base, relative) => {
  const response = await fetch(`${base.replace(/\/$/u, '')}/${relative}`)
  if (!response.ok) fail('SOURCE_UNAVAILABLE', `could not fetch ${relative}: HTTP ${response.status}`)
  return response.text()
}

const loadSource = async (values) => {
  if (values.sourceDir) {
    const root = path.resolve(values.sourceDir)
    if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) fail('SOURCE_UNAVAILABLE', `source directory does not exist: ${root}`)
    return { root, remote: false, identity: root }
  }
  return { root: null, remote: true, identity: values.sourceUrl, revision: PINNED_SOURCE.exec(values.sourceUrl)?.[1] ?? null }
}

const readSourceFile = async (source, relative) => source.remote ? fetchText(source.identity, relative) : fs.readFileSync(sourcePath(source.root, relative), 'utf8')

const removeTemporary = (directory) => fs.rmSync(directory, { recursive: true, force: true })

const loadRenderer = async (source, readFile) => {
  if (!source.remote) return import(pathToFileURL(sourcePath(source.root, 'runtime/render.mjs')).href)
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'sdw-installer-render-'))
  try {
    fs.mkdirSync(path.join(temporary, 'runtime'))
    fs.mkdirSync(path.join(temporary, 'agents'))
    fs.writeFileSync(path.join(temporary, 'runtime/render.mjs'), await readFile('runtime/render.mjs'))
    fs.writeFileSync(path.join(temporary, 'runtime/agents.mjs'), await readFile('runtime/agents.mjs'))
    for (const agent of CANONICAL_AGENTS) fs.writeFileSync(path.join(temporary, 'agents', agent), await readFile(`agents/${agent}`))
    // The caller removes the folder: the renderer reads from it while rendering.
    return { module: await import(pathToFileURL(path.join(temporary, 'runtime/render.mjs')).href), temporary, root: temporary }
  } catch (error) {
    removeTemporary(temporary)
    throw error
  }
}

const bootstrapBlock = () => `${BEGIN}
## Spec Driven Workflow

When the user explicitly asks for SDW, spec-driven, or session-based work, use
.sdw/agents/sdw.workflow.md as the primary entrypoint; use .sdw/agents/sdw.resume.md
to continue an existing work item, resolving a short work identity from direct
.sdw/work/<work-id>/ directories first. Do not activate SDW for unrelated requests.
The entrypoint owns creating .sdw/work/<work-id>/ and the initial artifacts; the
user does not need to run the helper first. Use node .sdw/sdw.mjs for start, saves,
checks, and read-only resume. Read the shared lifecycle instructions at
.sdw/agents/shared/workflow.md with the relevant canonical instruction.
Report to the user in plain language before technical detail, and keep material
decisions, rejected alternatives, and risks visible.
Respect explicit stops and preserve user-owned files, model settings, and unrelated configuration.

Before changing code, read .sdw/project-context/constitution.md and
.sdw/project-context/technical-context.md when they exist. A file whose approval
line still starts with TODO: is an unapproved draft and does not bind. Reading
them does not activate SDW.
${END}`

const replaceBlock = (current, block, owned, relative) => {
  const start = current.indexOf(BEGIN)
  const finish = current.indexOf(END)
  if ((start >= 0) !== (finish >= 0) || finish < start) fail('BLOCK_CONFLICT', `${relative}: managed block markers are incomplete; repair the file manually`)
  if (start < 0) return current ? `${current.replace(/\s*$/u, '')}\n\n${block}\n` : `${block}\n`
  const oldBlock = current.slice(start, finish + END.length)
  if (!owned.includes(sha256(oldBlock))) fail('BLOCK_CONFLICT', `${relative}: existing managed block is locally modified or unrecognized; preserve it and repair manually`)
  return `${current.slice(0, start)}${block}${current.slice(finish + END.length)}`
}

const prepareFile = (plans, targetRoot, relative, content, records) => {
  const target = assertSafeDestination(targetRoot, relative)
  const owned = ownedHashes(records, 'files', relative)
  let current
  try { current = fs.readFileSync(target) } catch (error) { if (error.code !== 'ENOENT') fail('TARGET_UNREADABLE', `${relative}: cannot read destination: ${error.message}`) }
  if (current && owned.length && !owned.includes(sha256(current))) fail('OWNERSHIP_CONFLICT', `${relative}: locally modified managed file; preserve it and retry after review`)
  if (current && !owned.length) fail('OWNERSHIP_CONFLICT', `${relative}: existing destination is not owned by SDW; preserve it and resolve the conflict manually`)
  const desired = Buffer.from(content)
  plans.push({ type: current ? (Buffer.compare(current, desired) === 0 ? 'unchanged' : 'update') : 'create', relative, content: desired, hash: sha256(desired) })
}

// The hash of the block now in the file, or null when there is none to read.
const blockOnDisk = (targetRoot, relative) => {
  const target = path.join(targetRoot, relative)
  if (!lstatOrNull(target)?.isFile()) return null
  const current = fs.readFileSync(target, 'utf8')
  const start = current.indexOf(BEGIN)
  const finish = current.indexOf(END)
  return start >= 0 && finish >= start ? sha256(current.slice(start, finish + END.length)) : null
}

const prepareBlock = (plans, targetRoot, relative, block, records) => {
  const target = path.join(targetRoot, relative)
  if (lstatOrNull(target)?.isSymbolicLink()) fail('UNSAFE_PATH', `${relative}: destination is a symlink`)
  let current = ''
  try { current = fs.readFileSync(target, 'utf8') } catch (error) { if (error.code !== 'ENOENT') fail('TARGET_UNREADABLE', `${relative}: cannot read destination: ${error.message}`) }
  const content = replaceBlock(current, block, ownedHashes(records, 'blocks', relative), relative)
  plans.push({ type: current ? (content === current ? 'unchanged' : 'update') : 'create', relative, content: Buffer.from(content), hash: sha256(block), block: true })
}

// A removed skill file leaves no empty skill folder behind; rmdir refuses a
// folder that still holds anything.
const removeEmptySkillFolders = (targetRoot, relative) => {
  const directory = SKILL_DIRS.find((candidate) => relative.startsWith(`${candidate}/`))
  if (!directory) return
  for (let current = path.posix.dirname(relative); current.length >= directory.length; current = path.posix.dirname(current)) {
    try { fs.rmdirSync(path.join(targetRoot, current)) } catch (error) { if (['ENOTEMPTY', 'ENOENT', 'ENOTDIR'].includes(error.code)) continue; throw error }
  }
}

// Removals and the folders they empty come before the manifest stops naming them.
const applyPlans = (plans, targetRoot, dryRun, vanished) => {
  for (const plan of plans) {
    if (plan.relative === MANIFEST && !dryRun) for (const relative of vanished) removeEmptySkillFolders(targetRoot, relative)
    if (plan.type === 'unchanged') {
      process.stdout.write(`Unchanged ${plan.relative}\n`)
      continue
    }
    process.stdout.write(`${dryRun ? 'Would ' : ''}${plan.type} ${plan.relative}\n`)
    if (dryRun) continue
    if (plan.type === 'remove') {
      if (plan.hook) fs.unlinkSync(plan.target)
      else fs.unlinkSync(path.join(targetRoot, plan.relative))
      removeEmptySkillFolders(targetRoot, plan.relative)
    } else if (plan.exclude) {
      atomicWrite(plan.target, plan.content, path.join(path.dirname(plan.target), stagedName()))
    } else if (plan.executable) {
      fs.mkdirSync(path.dirname(plan.target), { recursive: true })
      atomicWrite(plan.target, plan.content, path.join(path.dirname(plan.target), stagedName()))
      fs.chmodSync(plan.target, 0o755)
    } else {
      fs.renameSync(path.join(targetRoot, plan.staged), path.join(targetRoot, plan.relative))
    }
  }
}

const main = async (values) => {
  const targetRoot = gitRoot()
  if (isSourceRepository(targetRoot)) fail('SOURCE_REPOSITORY_TARGET', 'refusing to install into the Spec Driven Workflow source repository')
  const manifest = readManifest(targetRoot)
  const pending = readPending(targetRoot)
  const records = { manifest, written: writtenBy(targetRoot, pending) }
  const stale = leftStaged(targetRoot, pending)
  const staged = new Set(stale)
  const tools = selectedTools(values.tools, manifest, values.command)
  const mode = modeOf(values, manifest)
  const skills = selectedSkills(values.skills, manifest, values.command)
  const source = await loadSource(values)
  if (!source.remote && path.resolve(source.root) === path.resolve(targetRoot) && isSourceRepository(source.root)) fail('SOURCE_REPOSITORY_TARGET', 'source and target are the same Spec Driven Workflow source repository')
  const readFile = (relative) => readSourceFile(source, relative)
  const plans = []
  const desiredPaths = new Set([MANIFEST])

  for (const relative of ['runtime/sdw.mjs', 'runtime/agents.mjs', 'runtime/render.mjs', 'runtime/installer.mjs']) {
    const content = await readFile(relative)
    const destination = `.sdw/${path.basename(relative)}`
    desiredPaths.add(destination)
    prepareFile(plans, targetRoot, destination, content, records)
  }
  for (const agent of CANONICAL_AGENTS) {
    const content = await readFile(`agents/${agent}`)
    const destination = `.sdw/agents/${agent}`
    desiredPaths.add(destination)
    prepareFile(plans, targetRoot, destination, content, records)
  }
  const sharedContent = await readFile(`agents/${SHARED_WORKFLOW_FILE}`)
  const sharedDestination = `.sdw/agents/${SHARED_WORKFLOW_FILE}`
  desiredPaths.add(sharedDestination)
  prepareFile(plans, targetRoot, sharedDestination, sharedContent, records)
  for (const template of TEMPLATES) {
    const content = await readFile(`templates/${template}`)
    const destination = `.sdw/templates/${template}`
    desiredPaths.add(destination)
    prepareFile(plans, targetRoot, destination, content, records)
  }
  for (const doc of DOCS) {
    const content = await readFile(`docs/${doc}`)
    const destination = `.sdw/docs/${doc}`
    desiredPaths.add(destination)
    prepareFile(plans, targetRoot, destination, content, records)
  }

  const rendererLoaded = await loadRenderer(source, readFile)
  const renderer = rendererLoaded.module ?? rendererLoaded
  const rendererRoot = rendererLoaded.root ?? source.root
  try {
    for (const tool of tools) {
      for (const agent of CANONICAL_AGENTS) {
        const content = tool === 'codex'
          ? renderer.renderCodex(sourcePath(rendererRoot, `agents/${agent}`))
          : tool === 'claude'
            ? renderer.renderClaude(sourcePath(rendererRoot, `agents/${agent}`))
            : renderer.renderOpenCode(sourcePath(rendererRoot, `agents/${agent}`))
        const destination = nativeRelative(tool, agent)
        desiredPaths.add(destination)
        prepareFile(plans, targetRoot, destination, content, records)
      }
    }
  } finally {
    if (rendererLoaded.temporary) removeTemporary(rendererLoaded.temporary)
  }
  if (tools.includes('claude')) {
    const destination = '.claude/rules/sdw.md'
    desiredPaths.add(destination)
    // The rule is a standalone generated file, so it carries the final newline
    // that the managed-block path adds for AGENTS.md.
    prepareFile(plans, targetRoot, destination, `${bootstrapBlock()}\n`, records)
  }
  if (skills.includes('coordinator')) {
    const directories = [
      ...(tools.some((tool) => tool === 'codex' || tool === 'opencode') ? [SHARED_SKILL_DIR] : []),
      ...(tools.includes('claude') ? [CLAUDE_SKILL_DIR] : []),
    ]
    failHandCopy(targetRoot, skillObstacles(targetRoot, ownedFiles(records), staged), directories)
    for (const file of SKILL_FILES) {
      const content = await readFile(`skills/sdw-coordinator/${file}`)
      for (const directory of directories) {
        const destination = `${directory}/${file}`
        desiredPaths.add(destination)
        prepareFile(plans, targetRoot, destination, content, records)
      }
    }
  }
  // local-only never edits AGENTS.md: an existing block stays (and its recorded
  // hash is kept so a later switch back still recognizes it). An owned block on
  // disk wins: an unfinished run may have written a newer one.
  let keptAgentsHash
  if (mode === 'local-only') {
    const onDisk = blockOnDisk(targetRoot, 'AGENTS.md')
    keptAgentsHash = ownedHashes(records, 'blocks', 'AGENTS.md').includes(onDisk) ? onDisk : manifest?.blocks?.['AGENTS.md']
  }
  if (mode !== 'local-only') prepareBlock(plans, targetRoot, 'AGENTS.md', bootstrapBlock(), records)
  const exclusion = mode !== 'tracked'
    ? prepareExclude(plans, targetRoot, excludePatterns(mode, tools))
    : (values.mode || manifest?.mode) ? prepareExclude(plans, targetRoot, null) : null
  if (mode === 'local-only') preparePushGuard(plans, targetRoot, excludePatterns(mode, tools))
  else if (values.mode || manifest?.mode) preparePushGuard(plans, targetRoot, null)
  const patterns = exclusion?.patterns ?? []
  // The tracked-paths report follows this checkout's own mode, never a block
  // another worktree widened.
  const ownPatterns = excludePatterns(mode, tools)

  // Recorded files this run no longer ships. One already gone may still have
  // left its skill folder behind, if a run stopped between the two removals.
  const vanished = []
  // A path an unfinished run only planned is listed too: a file there that SDW
  // cannot show it wrote is refused, never removed.
  const planned = Object.entries(pending?.planned ?? {}).filter(([, entry]) => !entry.block).map(([relative]) => relative)
  for (const relative of new Set([...ownedFiles(records), ...planned])) {
    if (relative === MANIFEST || desiredPaths.has(relative)) continue
    const prunable = ['.codex/agents/', '.opencode/agents/', '.claude/agents/', '.claude/rules/', '.sdw/agents/', ...SKILL_DIRS.map((directory) => `${directory}/`)]
    if (!prunable.some((prefix) => relative.startsWith(prefix))) continue
    const target = path.join(targetRoot, relative)
    if (!fs.existsSync(target)) { vanished.push(relative); continue }
    const current = fs.readFileSync(target)
    const owned = ownedHashes(records, 'files', relative)
    if (!owned.includes(sha256(current))) fail('OWNERSHIP_CONFLICT', `${relative}: ${owned.length ? 'locally modified obsolete file' : 'obsolete destination is not owned by SDW'}; preserve it and remove it manually`)
    plans.push({ type: 'remove', relative })
  }

  const files = {}
  for (const plan of plans) if (!plan.block && !plan.seed && !plan.exclude && !plan.hook && plan.type !== 'remove') files[plan.relative] = plan.hash
  const blocks = mode === 'local-only' ? (keptAgentsHash ? { 'AGENTS.md': keptAgentsHash } : {}) : { 'AGENTS.md': sha256(bootstrapBlock()) }
  const nextManifest = {
    schema_version: 1,
    product: 'Spec Driven Workflow',
    version: VERSION,
    installed_at: manifest?.installed_at ?? new Date().toISOString(),
    source: { identity: source.identity, revision: source.remote ? source.revision : gitRevision(source.root) },
    selected_tools: tools,
    ...(skills.length ? { selected_skills: skills } : {}),
    ...(mode === 'tracked' ? {} : { mode }),
    files,
    blocks,
  }
  const manifestContent = `${JSON.stringify(nextManifest, null, 2)}\n`
  const manifestTarget = assertSafeDestination(targetRoot, MANIFEST)
  if (!manifest && fs.existsSync(manifestTarget)) fail('OWNERSHIP_CONFLICT', `${MANIFEST}: existing file is not a recognized SDW manifest`)
  let currentManifest = null
  try { currentManifest = fs.readFileSync(manifestTarget) } catch (error) { if (error.code !== 'ENOENT') fail('TARGET_UNREADABLE', `${MANIFEST}: cannot read destination: ${error.message}`) }
  const manifestBuffer = Buffer.from(manifestContent)
  if (!manifest) {
    // Fresh install only: seed one unconfigured notice when the user-owned
    // directory is absent, or still empty after a run that planned the notice.
    // Never follow a symlinked path or touch a directory with anything in it,
    // and keep the notice out of the manifest.
    let blocked = false
    let walk = targetRoot
    for (const part of ['.sdw', 'project-context']) {
      walk = path.join(walk, part)
      const stat = lstatOrNull(walk)
      if (stat?.isSymbolicLink()) blocked = true
      if (part === 'project-context' && stat) blocked ||= !(pending?.notice && stat.isDirectory() && fs.readdirSync(walk).every((name) => staged.has(`.sdw/project-context/${name}`)))
    }
    if (!blocked) plans.push({ type: 'create', relative: CONTEXT_README, content: Buffer.from(CONTEXT_README_CONTENT), hash: sha256(CONTEXT_README_CONTENT), seed: true })
  }
  plans.push({
    type: currentManifest ? (Buffer.compare(currentManifest, manifestBuffer) === 0 ? 'unchanged' : 'update') : 'create',
    relative: MANIFEST,
    content: manifestBuffer,
    hash: sha256(manifestBuffer),
  })
  // Every check has passed. A record is needed to write anything, and to discard
  // a listed leftover outside .sdw/ without losing track of it.
  const changes = plans.some((plan) => plan.type !== 'unchanged')
  const recording = changes || stale.some((relative) => path.posix.dirname(relative) !== path.posix.dirname(PENDING))
  const pendingTarget = path.join(targetRoot, PENDING)
  if (!values.dryRun && recording) {
    const writes = plans.filter((plan) => ['create', 'update'].includes(plan.type) && !plan.exclude && !plan.hook)
    stageRun(targetRoot, writes, { written: records.written, stale, notice: plans.some((plan) => plan.seed) })
  }
  applyPlans(plans, targetRoot, values.dryRun, vanished)
  if (!values.dryRun) {
    // The record goes before any leftover it does not need to account for.
    if (lstatOrNull(pendingTarget)) fs.unlinkSync(pendingTarget)
    discardStaged(targetRoot, [])
  }
  process.stdout.write(`${values.dryRun ? 'Dry run complete' : `${values.command} complete`} for tools: ${tools.join(',')}\n`)
  if (values.dryRun && patterns.length) process.stdout.write(`Would exclude:\n${patterns.map((pattern) => `  ${pattern}`).join('\n')}\n`)
  if (exclusion?.unknown) process.stdout.write(`Warning: could not determine the number of worktrees (git worktree list failed), so ${EXCLUDE_LABEL} is treated as shared: the block only widens and cannot be removed here.\n`)
  if (exclusion?.shared) process.stdout.write(`Note: ${EXCLUDE_LABEL} is shared by every worktree of this clone, so the block only widens and the widest mode wins. To narrow it, edit ${EXCLUDE_LABEL} by hand.\n`)
  const tracked = ownPatterns.length ? trackedExcluded(targetRoot, ownPatterns) : { paths: [], failed: [] }
  for (const pattern of tracked.failed) process.stdout.write(`Warning: could not check whether ${pattern} is tracked (git ls-files failed); check it yourself with git ls-files.\n`)
  if (tracked.paths.length) process.stdout.write(`${trackedReport(tracked.paths)}\n`)
  if (mode === 'local-only') process.stdout.write(`${LOCAL_ONLY_WARNING}\n`)
  if (keptAgentsHash) process.stdout.write('Note: AGENTS.md still carries an SDW block from an earlier mode; SDW did not edit it. You may remove it by hand.\n')
  const missing = missingContextFiles(targetRoot)
  if (missing.length) process.stdout.write(`${nextStepMessage(missing)}\n`)
}

// Presence only: a context file counts when it is a regular file reached
// without a symlink. A decline is the exact README line the helper reads. The
// installer never creates the files and never judges whether they are finished.
const CONTEXT_FILES = ['constitution.md', 'technical-context.md']
const DECLINE_LINE = /^Status: declined - \d{4}-\d{2}-\d{2} - \S.*$/mu

const regularContextFile = (targetRoot, name) => {
  let current = targetRoot
  for (const part of ['.sdw', 'project-context', name]) {
    current = path.join(current, part)
    const stat = lstatOrNull(current)
    if (!stat || stat.isSymbolicLink()) return null
  }
  return lstatOrNull(current)?.isFile() ? current : null
}

const missingContextFiles = (targetRoot) => {
  const missing = CONTEXT_FILES.filter((name) => !regularContextFile(targetRoot, name))
  if (!missing.length) return []
  const readme = regularContextFile(targetRoot, 'README.md')
  if (readme) {
    try { if (DECLINE_LINE.test(fs.readFileSync(readme, 'utf8'))) return [] } catch { /* unreadable: not a decline */ }
  }
  return missing
}

const nextStepMessage = (missing) => `Next step: project context is not established (missing: ${missing.map((name) => `.sdw/project-context/${name}`).join(', ')}).
Start an SDW work item: planning drafts both files with you and stops once for your approval before writing scope; until then \`check <work> plan\` blocks.
To decline project context, the owner asks the agent to record \`Status: declined - YYYY-MM-DD - <reason>\` in .sdw/project-context/README.md.
Install and update never create these files.`

const nativeRelative = (tool, agent) => {
  if (tool === 'codex') return `.codex/agents/${agent.replace(/\.md$/u, '.toml')}`
  if (tool === 'claude') return `.claude/agents/${agent}`
  return `.opencode/agents/${agent}`
}

try {
  const args = parseArgs(process.argv.slice(2))
  if (args.help) process.stdout.write(`${USAGE}\n`)
  else await main(args)
} catch (error) {
  process.stderr.write(`sdw installer: ${error.code ?? 'ERROR'}: ${error.message}\n`)
  process.exitCode = 1
}
