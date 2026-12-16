# Delegation transports and harness notes

Harness and tool names live only in this file. Versions observed on
2026-12-01: Codex CLI 0.172.0, OpenCode 2.3.2, Claude Code 2.1.333. Anything not
observed is written as unknown, not guessed.

## Transports

- **Fresh session from a context-free prompt**, started by the owner or by a
  CLI. It shows that the records carry the context.
- **Harness-native subagent**, resumed rather than respawned when possible.
- **External reviewer CLI**, for independence from the implementer's harness.

The owner chooses the transport. Whatever is used, keep the delegated agent's
session or thread id so it can be resumed.

## Codex

- Run non-interactively with `codex exec`; add `--json` for events and `-o
  <file>` for the final message. Resume with `codex exec resume <thread_id>`.
- Always add `< /dev/null`, or it waits on "Reading additional input from
  stdin".
- Its shell may not find `node` under nvm: give the absolute path from
  `which node` in the prompt.
- It ignores project-local configuration unless the project is trusted: point it
  at the repository files explicitly in the prompt.
- Skills, 0.172.0, one session (2026-12-01): with this skill under
  `.agents/skills/` it was listed and loaded.
- Usage: with `--json` the stream starts with `thread.started` (the thread id)
  and ends with a `turn.completed` event whose `usage` holds `input_tokens`,
  `cached_input_tokens`, `cache_write_input_tokens`, `output_tokens` and
  `reasoning_output_tokens` for that turn. The context window size was not
  reported in that event: unknown. The usage sums all model calls in the turn
  (a review turn reported 626,490 input tokens, 576,000 cached), so it
  overstates the context size of any single call.

## Claude Code

- Non-interactive: `claude -p "<prompt>"`, with `--output-format json` for a
  result object. Native subagents can be resumed instead of respawned.
- Session transcripts are JSONL files under `~/.claude/projects/<project-slug>/`;
  read them to check claims about what an agent did.
- Skills, 2.1.333, one session each (2026-12-01): with this skill only under
  `.agents/skills/` it was not listed; it was listed and loaded through
  `.claude/skills/`, where the path was a symlink to the `.agents` folder.
- Skills, 2.1.348, one session (2026-12-16): a real copy written by the
  installer under `.claude/skills/` was listed and loaded.
- Usage: `claude -p --output-format json` returns `usage` (`input_tokens`,
  `cache_creation_input_tokens`, `cache_read_input_tokens`, `output_tokens`)
  and `modelUsage` with `contextWindow` per model. A background subagent's
  completion notice reports `subagent_tokens`, `tool_uses` and `duration_ms` to
  the coordinator (observed 2026-12-01); it reports no context-window figure,
  and live usage while it runs is unknown.

## OpenCode

- Non-interactive: `opencode run "<prompt>"`, `--format json` for events,
  `--session <id>` or `--continue` to resume, `--model provider/model`.
- Skills: not observed; the observed run failed with a provider authorization
  error before the model answered.
- Usage: not observed. `opencode stats` is listed as a usage-statistics command
  in its help; its output was not checked. Event fields in `--format json`:
  unknown.

## Pitfalls

- `gh pr edit` can fail on the Projects (classic) deprecation. Use
  `gh api -X PATCH repos/<owner>/<repo>/pulls/<n> -F body=@file` instead.
- A pre-push guard may block pushes to the default branch. Work on branches.
- Never switch branches in a checkout where another agent is working; use
  `git fetch origin main:main` instead.
