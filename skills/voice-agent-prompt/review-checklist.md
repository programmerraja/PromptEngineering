# Phase 6: Review, fix, and report

Review what actually runs: the prompt with runtime-injected text assembled in
(runtime.md), and the tool descriptions as the model sees them.

For every rule, ask: "what does this force the agent to do when the call is
not the happy path?"

## How the review runs

1. **Mechanical pass** (the writer): the universal mechanical checks below.
   Fix every finding.
2. **Judgement pass** (a fresh reviewer): if your environment can run a
   separate helper agent, give it only runtime.md, audience.md, design.md, the
   prompt, tools.md, config-changes.md, and this file, with the brief at the
   end. Otherwise do it yourself and say so in the report. The writer is
   anchored on what it wrote; a fresh reader is not.
3. **Fix**: treat findings as claims to check. Fix the ones that hold; list
   the rejected ones with the reason.

**Light depth:** the universal checks, plus any conditional check whose
trigger is true.

## Universal checks: mechanical

**Ownership** (against the runtime.md ownership table)
- No instruction for a behaviour config or code owns. Typical offenders:
  pauses or waiting, speech speed, what to do "if interrupted", tone of voice
  or anything heard rather than read (unless the model hears audio), silence
  or elapsed time, counting turns, language switching when a setting owns it.
- No repeat of a line the runtime speaks, and no contradiction of text the
  runtime injects.

**Contradictions**
- Every absolute (`must`, `never`, `always`, `only`) and every mandated line,
  checked against each other. Fix by deleting, not by adding exceptions.

**Residue and size**
- One home per rule. No rules that only cancel an older version.
- No history ("removed", "updated", "previously", "no longer", version labels).
- No decoration: separator lines, runs of blank lines, doubled spaces,
  trailing whitespace, stray backslashes or escaped quotes, emoji.
- Emphasis on at most one or two rules. If many lines shout, fix the
  underlying conflict instead.
- Within the budget in runtime.md (estimate tokens as characters / 4 if no
  tokenizer is available).

**Red-flag phrases**
- `"anything that is not X"`, `"unless they refuse"`: default-open rule; any input satisfies it.
- `"proceed immediately"`, `"without delay"`: suppresses clarifying questions, so the agent guesses.
- `"never X"` with no replacement: a gap the model fills with something worse.
- `"etc."`, `"and so on"`, `"similar"`: undefined scope.
- `"naturally"`, `"appropriately"`, `"as needed"`: unmeasurable, untestable.
- A blank to fill (`___`): spoken as an artifact or filled with an invented value.

**Spoken output**
- Nothing the agent says contains markdown, lists, tags, or emoji, unless
  runtime.md says the runtime consumes them.
- If the prompt owns making numbers speakable (runtime.md), spoken lines use
  spoken forms.
- Every per-call variable has a defined behaviour when empty.

## Universal checks: judgement

- **Code over model.** For each tool, the result is only the fields this turn
  needs, already filtered, matched, calculated, and formatted (see
  tools-and-config.md). Nothing asks the model to search the payload or choose
  words the result already decided. Each miss is a code change in
  config-changes.md. Where a result includes a line to speak, the prompt has
  one rule to say it and not add to it.
- **Prompt vs tools.** No tool usage repeated in the prompt, no conflict
  between the prompt and a tool description, no rule split across both.
- **Tools.** Every tool has a defined outcome for failure, timeout, and empty
  results, and every parameter needing a written format states it.
- **Visible in a transcript.** Every rule depends only on what was said, not
  on timing, turn counts, or things the model cannot see.
- **Audience fit.** Every audience.md consequence marked prompt is in the
  prompt; those marked tools or config are in tools.md or config-changes.md.
  The phrasing suits this audience.
- **Situations.** Every situation in design.md is handled, by its own rule or
  by the default behaviour; none is handled twice.
- **Safe when unsure.** Uncertainty leads to asking or ending kindly, never to
  the goal action. Unknown runtime facts are handled with their safe
  assumption.

## Conditional checks

Apply a check only when its trigger is true.

- **Has a goal action**: fires only after clear words from the person; a fragment or filler is never enough; what may be said before it is stated.
- **Has gates**: each gate has satisfied, not satisfied (this audience's near-misses), ambiguous (never permissive), and attempts, matching design.md.
- **Situations can collide**: one precedence order, stated once, matching design.md.
- **Replies can have several parts**: parts combine as design.md says; a request to stop outweighs agreement; settled answers are not re-asked.
- **Pitch call**: says who and why first; needs an explicit yes; objections only within approved facts and limits; a clear no ends the pitch; no unapproved claims.
- **Value call that can turn into a pitch**: the pitch part never blocks what the caller came for.
- **Noisy or speakerphone audience**: confirms once before acting on mixed or unclear speech.
- **Words speech-to-text gets wrong**: a confirmation step where they matter; tool parameters state the written format.
- **Several languages**: gates and replies do not assume English; language switching has one owner.
- **Several prompts**: each node matches the node map; shared rules live once; no node re-asks what an earlier node settled; each handoff stated once; safety and stop requests hold in every node.
- **Mandated wording**: present word for word, on its own, said once.
- **Examples in the prompt**: justified by production calls; short, varied, and marked as illustrations.

## Reviewer brief

```
You are reviewing a voice agent prompt you did not write. Read runtime.md,
audience.md, design.md, then the prompt, tools.md, and config-changes.md.
Apply the judgement checks and the conditional checks whose trigger is true
in review-checklist.md.

For each finding give: the check, the quoted line(s), what it forces on a
call that is not the happy path, and the smallest fix (prefer deletion). List
situations from audience.md or design.md that nothing handles. Do not rewrite
the prompt. Do not invent facts about the runtime or the business; if a
finding depends on an unknown, say so.
```

## Report

```
Depth:       Light | Full
Review:      findings fixed (reviewer: fresh | self)
Rejected:    findings not applied, and why
Preserved:   KEEP content kept (Revise)
Changed:     behaviour changed on purpose
Removed:     CUT/MOVED content and why
Tools:       what changed in tools.md
Config:      what config-changes.md asks for
Open:        unanswered questions, unknown runtime facts and their safe assumption, unverified audience guesses
Watch next:  what to look for in the first production calls
```

## Fixing from a failed call

1. **Read what the model received**, not just the transcript: prompt, history,
   tool results, and the transcribed turn, and what happened to the reply.
2. **Find the owner** with the runtime.md ownership table: prompt, tool
   description, config, speech-to-text, code, or model. Only a prompt failure
   changes the prompt.
3. **Quote the line that caused it.** If no line caused it, it is not a
   prompt failure.
4. **Fix the general case**, not the caller's words. Never paste their words
   into the prompt.
5. **Edit, don't append**, and prefer deletion. List the situation for the
   user to re-check after release.
