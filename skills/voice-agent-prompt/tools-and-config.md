# Phase 5: Writing tools.md and config-changes.md

The model reads every tool's name, description, and parameter descriptions on
every turn, the same as the prompt. A vague tool description causes the same
failures as a vague prompt line. And behaviour the prompt cannot control still
has to go somewhere, so it goes into config-changes.md with a reason.

## tools.md

### Review the existing tools first

For each tool collected in Phase 0, check:

- **When to use it, and when not to.** Is it stated, and does it match the
  prompt? If the prompt and the description say different things, the model
  gets both.
- **Parameter formats.** Does each parameter that needs a written format
  (email, phone, date, ID) say so, with an example? The transcript holds the
  spoken form ("john at gmail dot com"), and the model copies what it sees.
- **Return values.** Does the model get something it can act on for success,
  failure, timeout, and empty results? Raw stack traces, internal codes, and
  long JSON blobs end up spoken or misread.
- **Scope.** Does the description say who or what is on the other end, and
  what it cannot do, so the agent never offers it outside its scope?
- **Overlap.** Do two tools do nearly the same thing with no rule for
  choosing?
- **Enforcement.** Is a hard business rule (limits, double booking,
  eligibility) only in the description, when the tool itself could reject it?
  If so, add it to config-changes.md as a code change.
- **Names.** Does the name say what it does (`check_availability`, not
  `tool_2`)?

Record what was wrong as review notes; they show the user why each change was
made.

### Check the prompt against the tool descriptions

Read the prompt and every tool description side by side:

- **Repeated**: the prompt restates how to use a tool, its parameters, or its
  formats. Cut it from the prompt; the description is read every turn anyway.
- **Conflicting**: the prompt and a description disagree (when to use the
  tool, what to ask first, what a result means). Decide with the user which is
  right, fix it in its one home, and delete the other.
- **Split**: half a rule in the prompt and half in the description. Move it
  all to one place: usage to the description, where the tool fits in the call
  to the prompt.

### Push deterministic work to code

If the prompt or a tool forces the model to do work code could do exactly,
propose the code change. Signs:

- A tool returns much more than the model needs, and the prompt tells the
  model to pick out the right item (for example the whole order history, when
  the agent needs the latest unpaid order). The tool should take the criteria
  and return only the match.
- The prompt asks the model to calculate (dates such as "next Tuesday", due
  dates, totals, eligibility thresholds). Code should calculate and pass the
  result in, or the tool should accept the raw input.
- The prompt asks the model to check a rule (an amount within a limit, a slot
  still free). The tool should enforce it and return a clear error.
- The prompt asks the model to keep count or remember state (failed attempts,
  which details are collected, what an earlier node settled). Code should
  track it and give the model the current state.

Each one goes into config-changes.md as a code change, with the prompt lines
that can be deleted once it is done.

### Template

```markdown
# Tools: <agent name>

## <tool_name>
Description (as the model sees it):
  <What it does, when to use it, when not to, in two to four sentences.>
Parameters:
  - <name> (<type>, required|optional): <what it is>. Format: <exact format>,
    for example <example>. <How to get it from the caller if it arrives in
    spoken form.>
Returns (what the model sees):
  - success: <shape, short>
  - failure / timeout / empty: <message the model can act on>
Enforced by the tool, not the prompt: <rules, or "none">

Review notes on the existing version:
  - <what was wrong and why it was changed>
```

### Rules

- One home per rule. Usage details for one tool live in its description; the
  prompt says only when the tool fits in the call. Do not repeat the
  description in the prompt.
- Keep conversational steering and worked dialogue examples out of tool
  descriptions (for example "after showing results, always ask the caller
  if they want..."). A tool description is a contract about functionality, not
  a channel for conversation rules.
- Write formats as examples the model can copy, not as prose.
- If the platform limits description length or does not let you edit a
  built-in tool, note it and put the minimum in the prompt instead.
- Changing a tool's return values is a code change. Write the proposed shape
  in tools.md and list it in config-changes.md.

## config-changes.md

### What goes here

- Every MOVED item from the Revise inventory.
- Every audience.md consequence marked config or code.
- Every behaviour the user asked for that the prompt cannot do (speed, pauses,
  waiting, interruption, language switching, voice).
- The first message, if the runtime owns it, with proposed text.
- Tool and code changes from tools.md (enforcement, return values,
  deterministic work moved out of the model).
- Unknown runtime facts that a setting could settle.

### Template

```markdown
# Config and code changes: <agent name>

- **<behaviour wanted>** (`proposed | applied | rejected`)
  - Why the prompt can't do it:
  - Change:
  - Where (setting, file, or tool):
  - Source: <runtime.md / doc URL / file:line>
  - Prompt lines to delete once applied: <if any>

## First message
<Proposed text, if the runtime owns the greeting. Plain speakable prose.>
```

### Rules

- Name the exact setting or file when runtime.md knows it. If it doesn't,
  describe the behaviour and mark where it is set as unknown.
- Never propose a value from memory for a platform setting (speed ranges,
  timeout limits). Use the range from the docs recorded in runtime.md, or ask.
- The user applies these changes. The skill does not change config or code
  unless the user asks.
