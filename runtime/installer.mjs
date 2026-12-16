#!/usr/bin/env node

import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

import { AGENT_FILES, SHARED_WORKFLOW_FILE } from './agents.mjs'

const VERSION = '3.0.0-next'
const MANIFEST = '.sdw/install.json'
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

// Skill folders SDW may not write into: a symlink, or anything present that the
// manifest does not own. An empty folder holds nothing to preserve.
const skillObstacles = (targetRoot, owned) => SKILL_DIRS.flatMap((directory) => {
  const target = path.join(targetRoot, directory)
  const stat = lstatOrNull(target)
  if (!stat) return []
  if (stat.isSymbolicLink()) return [{ directory, kind: 'symlink' }]
  if (owned.some((file) => file.startsWith(`${directory}/`))) return []
  if (stat.isDirectory() && !fs.readdirSync(target).length) return []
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

const validateManifestPaths = (targetRoot, parsed) => {
  const managedPaths = [...Object.keys(parsed.files), ...Object.keys(parsed.blocks ?? {})]
  for (const relative of managedPaths) {
    if (typeof relative !== 'string' || relative === '') fail('MANIFEST_INVALID', `${MANIFEST}: managed path must be a non-empty string`)
    const segments = relative.split(/[\\/]/u)
    if (path.isAbsolute(relative) || segments.some((segment) => segment === '' || segment === '.' || segment === '..')) {
      fail('MANIFEST_INVALID', `${MANIFEST}: unsafe managed path '${relative}'; repair or remove the unrecognized manifest before retrying`)
    }
    if (segments.includes('.git')) fail('MANIFEST_INVALID', `${MANIFEST}: managed path '${relative}' targets Git metadata`)
    const target = path.join(targetRoot, relative)
    if (target !== path.join(targetRoot, ...segments) || !target.startsWith(`${targetRoot}${path.sep}`)) {
      fail('MANIFEST_INVALID', `${MANIFEST}: managed path '${relative}' escapes the target repository`)
    }
    let current = targetRoot
    for (const [index, segment] of segments.entries()) {
      current = path.join(current, segment)
      if (!lstatOrNull(current)?.isSymbolicLink()) continue
      const directory = segments.slice(0, index + 1).join('/')
      if (SKILL_DIRS.includes(directory)) failHandCopy(targetRoot, skillObstacles(targetRoot, Object.keys(parsed.files)), [directory])
      fail('MANIFEST_INVALID', `${MANIFEST}: managed path '${relative}' contains a symlink`)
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
  return { root: null, remote: true, identity: values.sourceUrl }
}

const readSourceFile = async (source, relative) => source.remote ? fetchText(source.identity, relative) : fs.readFileSync(sourcePath(source.root, relative), 'utf8')

const loadRenderer = async (source, readFile) => {
  if (!source.remote) return import(pathToFileURL(sourcePath(source.root, 'runtime/render.mjs')).href)
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'sdw-installer-render-'))
  fs.mkdirSync(path.join(temporary, 'runtime'))
  fs.mkdirSync(path.join(temporary, 'agents'))
  fs.writeFileSync(path.join(temporary, 'runtime/render.mjs'), await readFile('runtime/render.mjs'))
  fs.writeFileSync(path.join(temporary, 'runtime/agents.mjs'), await readFile('runtime/agents.mjs'))
  for (const agent of CANONICAL_AGENTS) fs.writeFileSync(path.join(temporary, 'agents', agent), await readFile(`agents/${agent}`))
  return { module: await import(pathToFileURL(path.join(temporary, 'runtime/render.mjs')).href), temporary, root: temporary }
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

const replaceBlock = (current, block, expectedHash, relative, manifest) => {
  const start = current.indexOf(BEGIN)
  const finish = current.indexOf(END)
  if ((start >= 0) !== (finish >= 0) || finish < start) fail('BLOCK_CONFLICT', `${relative}: managed block markers are incomplete; repair the file manually`)
  if (start < 0) return current ? `${current.replace(/\s*$/u, '')}\n\n${block}\n` : `${block}\n`
  const oldBlock = current.slice(start, finish + END.length)
  if (!expectedHash || sha256(oldBlock) !== expectedHash) fail('BLOCK_CONFLICT', `${relative}: existing managed block is locally modified or unrecognized; preserve it and repair manually`)
  return `${current.slice(0, start)}${block}${current.slice(finish + END.length)}`
}

const prepareFile = (plans, targetRoot, relative, content, manifest) => {
  const target = assertSafeDestination(targetRoot, relative)
  const expected = manifest?.files?.[relative]
  let current
  try { current = fs.readFileSync(target) } catch (error) { if (error.code !== 'ENOENT') fail('TARGET_UNREADABLE', `${relative}: cannot read destination: ${error.message}`) }
  if (current && expected && sha256(current) !== expected) fail('OWNERSHIP_CONFLICT', `${relative}: locally modified managed file; preserve it and retry after review`)
  if (current && !expected) fail('OWNERSHIP_CONFLICT', `${relative}: existing destination is not owned by SDW; preserve it and resolve the conflict manually`)
  const desired = Buffer.from(content)
  plans.push({ type: current ? (Buffer.compare(current, desired) === 0 ? 'unchanged' : 'update') : 'create', relative, content: desired, hash: sha256(desired) })
}

const prepareBlock = (plans, targetRoot, relative, block, manifest) => {
  const target = path.join(targetRoot, relative)
  if (lstatOrNull(target)?.isSymbolicLink()) fail('UNSAFE_PATH', `${relative}: destination is a symlink`)
  let current = ''
  try { current = fs.readFileSync(target, 'utf8') } catch (error) { if (error.code !== 'ENOENT') fail('TARGET_UNREADABLE', `${relative}: cannot read destination: ${error.message}`) }
  const content = replaceBlock(current, block, manifest?.blocks?.[relative], relative, manifest)
  plans.push({ type: current ? (content === current ? 'unchanged' : 'update') : 'create', relative, content: Buffer.from(content), hash: sha256(block), block: true })
}

const atomicWrite = (target, content) => {
  fs.mkdirSync(path.dirname(target), { recursive: true })
  const temporary = path.join(path.dirname(target), `.${path.basename(target)}.${process.pid}.tmp`)
  try {
    fs.writeFileSync(temporary, content, { flag: 'wx', mode: 0o600 })
    if (process.env.SDW_TEST_INTERRUPT_BEFORE_RENAME === '1') throw new Error('injected interruption before rename')
    fs.renameSync(temporary, target)
  } catch (error) {
    try { fs.unlinkSync(temporary) } catch {}
    throw error
  }
}

// A removed skill file leaves no empty skill folder behind; rmdir refuses a
// folder that still holds anything.
const removeEmptySkillFolders = (targetRoot, relative) => {
  const directory = SKILL_DIRS.find((candidate) => relative.startsWith(`${candidate}/`))
  if (!directory) return
  for (let current = path.posix.dirname(relative); current.length >= directory.length; current = path.posix.dirname(current)) {
    try { fs.rmdirSync(path.join(targetRoot, current)) } catch (error) { if (error.code === 'ENOTEMPTY' || error.code === 'ENOENT') continue; throw error }
  }
}

const applyPlans = (plans, targetRoot, dryRun) => {
  for (const plan of plans) {
    if (plan.type === 'unchanged') {
      process.stdout.write(`Unchanged ${plan.relative}\n`)
      continue
    }
    process.stdout.write(`${dryRun ? 'Would ' : ''}${plan.type} ${plan.relative}\n`)
    if (!dryRun) {
      if (plan.type === 'remove') {
        fs.unlinkSync(path.join(targetRoot, plan.relative))
        removeEmptySkillFolders(targetRoot, plan.relative)
      } else atomicWrite(plan.target ?? path.join(targetRoot, plan.relative), plan.content)
    }
  }
}

const main = async (values) => {
  const targetRoot = gitRoot()
  if (isSourceRepository(targetRoot)) fail('SOURCE_REPOSITORY_TARGET', 'refusing to install into the Spec Driven Workflow source repository')
  const manifest = readManifest(targetRoot)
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
    prepareFile(plans, targetRoot, destination, content, manifest)
  }
  for (const agent of CANONICAL_AGENTS) {
    const content = await readFile(`agents/${agent}`)
    const destination = `.sdw/agents/${agent}`
    desiredPaths.add(destination)
    prepareFile(plans, targetRoot, destination, content, manifest)
  }
  const sharedContent = await readFile(`agents/${SHARED_WORKFLOW_FILE}`)
  const sharedDestination = `.sdw/agents/${SHARED_WORKFLOW_FILE}`
  desiredPaths.add(sharedDestination)
  prepareFile(plans, targetRoot, sharedDestination, sharedContent, manifest)
  for (const template of TEMPLATES) {
    const content = await readFile(`templates/${template}`)
    const destination = `.sdw/templates/${template}`
    desiredPaths.add(destination)
    prepareFile(plans, targetRoot, destination, content, manifest)
  }
  for (const doc of DOCS) {
    const content = await readFile(`docs/${doc}`)
    const destination = `.sdw/docs/${doc}`
    desiredPaths.add(destination)
    prepareFile(plans, targetRoot, destination, content, manifest)
  }

  const rendererLoaded = await loadRenderer(source, readFile)
  const renderer = rendererLoaded.module ?? rendererLoaded
  const rendererRoot = rendererLoaded.root ?? source.root
  for (const tool of tools) {
    for (const agent of CANONICAL_AGENTS) {
      const content = tool === 'codex'
        ? renderer.renderCodex(sourcePath(rendererRoot, `agents/${agent}`))
        : tool === 'claude'
          ? renderer.renderClaude(sourcePath(rendererRoot, `agents/${agent}`))
          : renderer.renderOpenCode(sourcePath(rendererRoot, `agents/${agent}`))
      const destination = nativeRelative(tool, agent)
      desiredPaths.add(destination)
      prepareFile(plans, targetRoot, destination, content, manifest)
    }
  }
  if (tools.includes('claude')) {
    const destination = '.claude/rules/sdw.md'
    desiredPaths.add(destination)
    // The rule is a standalone generated file, so it carries the final newline
    // that the managed-block path adds for AGENTS.md.
    prepareFile(plans, targetRoot, destination, `${bootstrapBlock()}\n`, manifest)
  }
  if (skills.includes('coordinator')) {
    const directories = [
      ...(tools.some((tool) => tool === 'codex' || tool === 'opencode') ? [SHARED_SKILL_DIR] : []),
      ...(tools.includes('claude') ? [CLAUDE_SKILL_DIR] : []),
    ]
    failHandCopy(targetRoot, skillObstacles(targetRoot, Object.keys(manifest?.files ?? {})), directories)
    for (const file of SKILL_FILES) {
      const content = await readFile(`skills/sdw-coordinator/${file}`)
      for (const directory of directories) {
        const destination = `${directory}/${file}`
        desiredPaths.add(destination)
        prepareFile(plans, targetRoot, destination, content, manifest)
      }
    }
  }
  // local-only never edits AGENTS.md: an existing block stays (and its recorded
  // hash is kept so a later switch back still recognizes it).
  const keptAgentsHash = mode === 'local-only' ? manifest?.blocks?.['AGENTS.md'] : undefined
  if (mode !== 'local-only') prepareBlock(plans, targetRoot, 'AGENTS.md', bootstrapBlock(), manifest)
  const exclusion = mode !== 'tracked'
    ? prepareExclude(plans, targetRoot, excludePatterns(mode, tools))
    : (values.mode || manifest?.mode) ? prepareExclude(plans, targetRoot, null) : null
  const patterns = exclusion?.patterns ?? []
  // The tracked-paths report follows this checkout's own mode, never a block
  // another worktree widened.
  const ownPatterns = excludePatterns(mode, tools)

  if (manifest) {
    for (const relative of Object.keys(manifest.files)) {
      if (relative === MANIFEST || desiredPaths.has(relative)) continue
      const prunable = ['.codex/agents/', '.opencode/agents/', '.claude/agents/', '.claude/rules/', '.sdw/agents/', ...SKILL_DIRS.map((directory) => `${directory}/`)]
      if (!prunable.some((prefix) => relative.startsWith(prefix))) continue
      const target = path.join(targetRoot, relative)
      if (!fs.existsSync(target)) continue
      const current = fs.readFileSync(target)
      if (sha256(current) !== manifest.files[relative]) fail('OWNERSHIP_CONFLICT', `${relative}: locally modified obsolete file; preserve it and remove it manually`)
      plans.push({ type: 'remove', relative })
    }
  }

  const files = {}
  for (const plan of plans) if (!plan.block && !plan.seed && !plan.exclude && plan.type !== 'remove') files[plan.relative] = plan.hash
  const blocks = mode === 'local-only' ? (keptAgentsHash ? { 'AGENTS.md': keptAgentsHash } : {}) : { 'AGENTS.md': sha256(bootstrapBlock()) }
  const nextManifest = {
    schema_version: 1,
    product: 'Spec Driven Workflow',
    version: VERSION,
    installed_at: manifest?.installed_at ?? new Date().toISOString(),
    source: { identity: source.identity, revision: source.remote ? null : gitRevision(source.root) },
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
  plans.push({
    type: currentManifest ? (Buffer.compare(currentManifest, manifestBuffer) === 0 ? 'unchanged' : 'update') : 'create',
    relative: MANIFEST,
    content: manifestBuffer,
    hash: sha256(manifestBuffer),
  })
  if (!manifest) {
    // Fresh install only: seed one unconfigured notice when the user-owned
    // directory is absent. Never follow a symlinked path or touch an existing
    // directory, and keep the notice out of the manifest.
    let blocked = false
    let walk = targetRoot
    for (const part of ['.sdw', 'project-context']) {
      walk = path.join(walk, part)
      const stat = lstatOrNull(walk)
      if (stat?.isSymbolicLink()) blocked = true
      if (part === 'project-context' && stat) blocked = true
    }
    if (!blocked) plans.push({ type: 'create', relative: CONTEXT_README, content: Buffer.from(CONTEXT_README_CONTENT), seed: true })
  }
  applyPlans(plans, targetRoot, values.dryRun)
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
