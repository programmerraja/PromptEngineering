# Improve from production

Production calls show what the design missed. This mode turns them into
changes without falling into the patch loop: reacting to one bad call at a
time, appending a rule for each, and growing a prompt full of contradictions.

The rules: work from groups with counts, not single calls. Find the owner
before changing anything. Only prompt-owned problems change the prompt; the
rest go to tools.md or config-changes.md.

## Checklist

```
- [ ] 1  Confirm inputs (runtime.md, audience.md, design.md, prompt.md, tools.md)
- [ ] 2  Pull a sample of calls
- [ ] 3  Read and group, with counts
- [ ] 4  Find the owner of each group
- [ ] 5  Update runtime.md and audience.md               <- GATE if facts changed
- [ ] 6  Decide changes                                   <- GATE, needs approval
- [ ] 7  Make changes, fresh review
- [ ] 8  Write the entry in improvements.md, report
```

## 1. Confirm inputs

Get the approved runtime.md, audience.md, design.md, tools.md, and the prompt
that actually ran during the sample period (with injected text assembled). If
the prompt or tools changed during the period, split the sample by version. If
runtime.md or audience.md is missing, create it first (Phases 0 and 1 in
SKILL.md).

## 2. Pull a sample

Ask the user for the period, and how many calls. Include both:

- **Failures**: calls the user, a metric, or a reviewer flagged.
- **A random sample of all calls**: failures nobody flagged only show up here,
  and so does whether "successes" were real.

Get transcripts, and traces or logs where possible. A transcript alone hides
what the model received, what speech-to-text heard, and timing.

## 3. Read and group

This step is also Phase 3 of a Write or Revise.

Read the calls yourself. Do not start from an automated score. Group them by
**situation and outcome**: what was happening on the call, what the agent
did, and how it ended. Put the most frequent groups first, with counts, and
one short example per group.

Also note, with counts:

- audience traits that differ from audience.md (more noise, another language,
  more elderly callers, a second speaker),
- runtime behaviour that differs from runtime.md (an interruption that was
  noise, a short "yes" that never reached the model, a tool timeout),
- handoffs between nodes that lost context or went to the wrong node,
- outcomes that look like success but are not (a "yes" given to end the call),
- calls where a customer declined for a fair reason. These are not failures.

## 4. Find the owner of each group

Use the ownership table in runtime.md. For each group, read at
least one trace if available, and classify:

- **Prompt** (wrong decision, wrong order, missing rule) -> prompt.md, through design.md
- **Tool description** (wrong tool chosen, wrong parameter format) -> tools.md
- **Runtime config** (interrupted by noise, cut off a slow speaker, wrong speed or language) -> config-changes.md
- **Speech-to-text** (misheard names or numbers) -> config-changes.md, and a confirmation step if needed
- **Tool or code** (bad tool returns, missing enforcement, timeouts) -> config-changes.md (code change)
- **Handoff** (context lost or wrong node) -> runtime.md node map, then the node prompts or config
- **Model** (fails the same situation under a correct prompt, repeatedly) -> config-changes.md (model change)
- **Audience** (caller was not who we expected) -> audience.md, then design
- **Not a failure** (fair decline, wrong number handled correctly) -> nothing

If no prompt line caused the failure, it is not a prompt failure.

## 5. Update runtime.md and audience.md

Change guesses to confirmed or correct them, settle unknowns the calls
answered (and drop their conservative assumptions if they no longer apply),
add traits and runtime behaviours the calls revealed, and update counts. If
any fact the design depends on changed, show the user the diff and get
approval before step 6.

## 6. Decide changes

Propose one action per group, and stop for approval:

- **Prompt changes** only for prompt-owned groups that are frequent enough to
  matter, or any group involving harm, compliance, or privacy regardless of
  count. Ask the user for the frequency threshold the first time and record it
  in improvements.md.
- If a change touches a gate, a mandated sentence, an ending, or a handoff,
  update design.md first (Phase 4), then the prompt.
- Tool description changes go to tools.md; config, speech-to-text, code, and
  model changes go to config-changes.md, with the evidence.
- Never paste a caller's words into the prompt. Name the general class instead.

## 7. Make changes, fresh review

1. Edit the line that owns the behaviour. Prefer deletion over addition, and
   make one change per group.
2. Run Phase 6 from SKILL.md: the mechanical pass, then the fresh judgement
   review on the changed files.
3. Before shipping, save 10 to 20 failing transcripts from Step 3 (plus a few
   passing calls) as a frozen regression set and replay them—with mocked tool
   results where needed—to confirm the fix resolves the group without breaking
   what already worked.
4. List the situations from each group so the user can re-check them after
   the change goes live.

## 8. Write the entry in improvements.md, report

Append one entry per run to the agent's `improvements.md`:

```markdown
## <date>: <prompt version before> -> <after>

Sample: <period, number of calls, how chosen>
Threshold: <frequency threshold for prompt changes>

Groups:
- **<group>** (count: N, owner: <owner>): <action>

Prompt changes: <what changed and why, per group>
Tool changes: <what changed in tools.md>
Config, code, and model changes requested: <list with evidence>
runtime.md / audience.md updates: <what changed>
Re-check after release: <situations to look for in the next sample>
Open: <unanswered questions>
```

Then report the same summary to the user.
