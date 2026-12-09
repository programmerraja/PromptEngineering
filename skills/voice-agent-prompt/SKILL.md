---
name: voice-agent-prompt
description: >-
  Writes, revises, reviews, or improves system prompts for real-time voice
  agents on any runtime: hosted platforms (such as ElevenLabs) or self-built
  stacks (such as LiveKit or Pipecat). Before writing, it investigates the
  runtime and the audience and records what the prompt, tool descriptions,
  config, and code each control, for the user to approve. Then it designs the
  conversation from the agent's goal and audience, writes the prompt, tool
  descriptions, and config changes, has them reviewed by a fresh reviewer, and
  improves them from production calls. Use when writing, fixing, reviewing, or
  improving a voice agent prompt, or when the user mentions a voice agent,
  phone agent, or call agent prompt, or asks why their voice agent behaves
  wrongly.
---

# Voice Agent Prompt

This skill helps write, fix, review, and improve the system prompt of a voice
agent, together with the tool descriptions and settings around it.

It works in a fixed order: first understand the system the agent runs on and
the people it talks to, get the user's approval on both, and only then write.
A prompt written without that knowledge tends to ask for things the prompt
cannot control (speech speed, pauses, turn-taking), miss what the runtime
already does, and fit a generic caller instead of the real one.

## Principles

1. **Ask, don't assume.** If a fact about the runtime, the audience, the
   business, compliance, or safety is missing or ambiguous, ask the user.
   Offer a few suggested answers with the safest one first. If the user skips
   a question, record your assumption as open, never as approved.
2. **When a runtime fact stays unknown, design for the safe case**, and list
   it as open.
3. **Every behaviour has one owner**: the prompt, a tool description, config,
   or code. Write each rule in exactly one place.
4. **Deterministic work belongs in code.** Filtering, matching, calculating,
   validating, and keeping track of state are done reliably by code and
   unreliably by a model. Propose a code change instead of a prompt rule.
5. **Derive from this agent, never from defaults.** Situations, rules, edge
   cases, and question lists come from this agent's goal and audience. Add
   nothing because "agents usually need it."
6. **Facts come from sources**: the platform's current docs, the user's
   config, the code, production calls, or the user. Record where each fact
   came from.

## Modes

Ask which one, if the user didn't say:

- **Write**: a new agent. All phases.
- **Revise**: change an existing agent. All phases, starting from the deployed
  prompt and tool definitions.
- **Review**: audit an existing agent. Phases 0, 1, and 6. Do not rewrite
  unless asked.
- **Improve**: the agent is live and calls are available. Follow
  [improve.md](improve.md).

## Depth

Ask whether the agent takes a consequential action (booking, payment, record
change, transfer), has compliance or consent rules, makes any kind of pitch,
handles sensitive data or vulnerable callers, or has more than one prompt.
If none apply, use **Light** depth; otherwise **Full**. Each reference file
says what Light skips. Switch to Full if an answer changes.

## Files

Ask where to keep this agent's files (default `voice-agents/<agent-name>/`):

| File | Contents |
| :--- | :--- |
| `runtime.md` | What the model receives, what happens to its reply, who owns each behaviour |
| `audience.md` | Call type, languages, who is on the line, and what that changes |
| `design.md` | Goal summary and the conversation design |
| `prompt.md` | The system prompt only (or `prompts/` with one file per node) |
| `tools.md` | Tool descriptions as the model should see them, with review notes |
| `config-changes.md` | Changes the prompt cannot make: settings and code |
| `improvements.md` | One entry per Improve run |

## Phases

```
- [ ] Mode and depth
- [ ] Phase 0  Runtime            -> runtime.md        <- user approves
- [ ] Phase 1  Audience           -> audience.md       <- user approves
- [ ] Phase 2  Goal               -> design.md         <- user confirms
- [ ] Phase 3  Production calls   (skip if none)
- [ ] Phase 4  Conversation design -> design.md        <- user approves (Full)
- [ ] Phase 5  Write              -> prompt.md, tools.md, config-changes.md
- [ ] Phase 6  Fresh review, fix, report               <- report before shipping
```

- **Phase 0, Runtime:** [runtime-discovery.md](runtime-discovery.md)
- **Phase 1, Audience:** [audience-guide.md](audience-guide.md)
- **Phase 2, Goal:** [interview.md](interview.md)
- **Phase 3, Production calls:** the grouping step in [improve.md](improve.md)
- **Phase 4, Conversation design:** [branching.md](branching.md)
- **Phase 5, Write:** [writing-guide.md](writing-guide.md) and [tools-and-config.md](tools-and-config.md)
- **Phase 6, Review:** [review-checklist.md](review-checklist.md)

Never report the work as finished while an open question remains.
