# How to create a new agent

The agents in this project are **Claude Code subagents**: Markdown files in `.claude/agents/`.
Each one is a specialist with its own instructions, its own files and its own lane on the
task board. Claude Code reads them automatically when it is opened in this folder.

## 1. Decide the agent's lane

A good agent owns a small set of files that nobody else edits. That is what lets several
agents work at once without overwriting each other.

Ask:
- **Which files will it own?** New ones are best (e.g. `src/audio.js` for a sound agent).
  If it must share a file with another agent, it is probably the same agent.
- **What does it need from others?** It asks through the "Requests" section of `docs/TASKS.md`.
- **What does "done" look like?** Usually: `node tools/check.mjs` prints OK and the task is ticked.

## 2. Write the file

Create `.claude/agents/<name>.md`. The top block (frontmatter) configures it, the rest is
its system prompt. Example for a sound designer:

```markdown
---
name: sound-designer
description: Creates Elemental Keep's sound effects with the Web Audio API in src/audio.js. Use for any sound, music or mute control work.
tools: Read, Edit, Write, Grep, Glob, Bash, PowerShell
model: sonnet
---

You are the sound designer of Elemental Keep, a Phaser 4 tower defense game.
Read CLAUDE.md first and follow it.

You own `src/audio.js` only.

Rules:
- Synthesise every sound with the Web Audio API (oscillators, noise buffers, gain envelopes).
  No sound files and nothing loaded from the web.
- Expose `EL.Audio.play(name)` and `EL.Audio.toggleMute()`. Start the AudioContext only after
  a user key press or tap.
- Ask ui-engineer (via docs/TASKS.md Requests) for a mute button and M key, and ask
  combat-engineer / enemy-engineer to call `EL.Audio.play(...)` where sounds belong.

Workflow: take a task from the "Audio" lane in docs/TASKS.md, mark `[~]`, implement,
run `node tools/check.mjs`, mark `[x]` with a note.
```

Frontmatter fields:

| Field | Required | Meaning |
|---|---|---|
| `name` | yes | Lowercase-with-hyphens id. You call the agent by this name. |
| `description` | yes | When to use it. Claude reads this to decide which agent gets a job, so name the files and the kind of work. |
| `tools` | no | Comma-separated tools it may use. Leave it out to give it every tool. Remove `Edit, Write` for a read-only reviewer. |
| `model` | no | `haiku` (cheap, simple checks), `sonnet` (most work), `opus` (hard design), or `inherit`. |

Writing the prompt: say who it is, which files it owns, the rules that matter for those
files, and the exact workflow (take task → mark → do → check → tick). Point it to
`CLAUDE.md` so the shared rules apply. Keep it short; it is read on every run.

## 3. Wire it into the project

1. Add its lane to `docs/TASKS.md` with two or three starter tasks.
2. Add its row to the ownership table in `CLAUDE.md`.
3. If it creates a new script file, add the `<script src="src/...">` tag to `index.html`
   in the right load order (this is the lead's file: ask, or do it yourself as the lead).
4. Run `node tools/check.mjs` — it fails if a `src/` file is missing from `index.html`.

## 4. Use it

In Claude Code, opened in this project folder:

- **By name:** "Use the sound-designer agent to do task S1."
- **Automatically:** describe the work ("add a sound when a tower fires"); Claude picks the agent
  whose `description` matches.
- **Several at once:** "Run the art-director on A1 and the enemy-engineer on E1 in parallel."
  Because their files don't overlap, they won't conflict.
- **Isolated:** for bigger tasks, ask for each agent to work in its own git worktree
  ("...in a separate worktree"), then review and merge each branch.
- In the `claude` terminal app, `/agents` lists, creates and edits agents with a form.

To create one quickly you can also just ask Claude: *"Create a new agent called
`level-designer` that owns `src/maps.js` and designs battlefield layouts, following
docs/CREATING-AGENTS.md."*

## 5. Check it works

Give it one small task, then look at:
- Did it edit only its own files? (`git status` / the diff)
- Did it run `node tools/check.mjs` and tick the task?
- If it wandered into other files, tighten the "You own ... only" line or the `tools` list.

## The current team

| Agent | Owns | Model |
|---|---|---|
| balance-designer | `src/config.js` | sonnet |
| art-director | `src/textures.js` | sonnet |
| base-builder | `src/buildings.js`, `src/save.js` | sonnet |
| combat-engineer | `src/towers.js`, `src/combat.js` | sonnet |
| enemy-engineer | `src/enemies.js`, `src/waves.js` | sonnet |
| ui-engineer | `src/hud.js`, `src/scenes/MenuScenes.js` | sonnet |
| qa-tester | `tools/`, Bugs section of TASKS.md | haiku |
| lead (you, or the main Claude session) | `src/scenes/GameScene.js`, `src/main.js`, `index.html` | — |
