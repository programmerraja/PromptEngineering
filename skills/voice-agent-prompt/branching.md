# Phase 4: Designing the conversation

The design decides what the agent must never improvise (gates, the goal
action, mandated sentences, endings that can cause harm) and leaves everything
else to the agent's judgment within its limits. Design only what this agent
needs; a situation goes in because this agent's goal, audience, or runtime
makes it real, not because agents usually have it.

**Light depth:** write the main path and a short situations table. Skip the
tree, gate definitions, and precedence unless the user asks.

## 1. The main path

Three to seven steps from the confirmed goal summary, in order.

## 2. Derive the situations

For each step, ask what else the person could realistically say or do. Draw
from:

- **The audience** (audience.md): who answers, why they are on the call, their
  environment, trust, languages, and the call type.
- **The runtime** (runtime.md): what the model sees on silence, interruption,
  noise, two speakers, empty turns; what the runtime handles itself.
- **The tools**: failures, timeouts, empty results, slow responses.
- **The goal**: what would make the goal action wrong, or unsafe.
- **Production calls**, if any (Phase 3): what actually happened, with counts.

Illustrative kinds of situations, to prompt thinking only; include the ones
that apply and none that don't: answers something other than what was asked;
answers only part; changes their mind; asks something back; can't continue
now; isn't the person the agent needs; speech is unclear; a tool fails; asks
for something outside the agent's job.

Record them in design.md:

| Situation | How it looks in the transcript | How the agent handles it | Ends the call or acts? | How common (from Phase 3 or a guess) |
| :--- | :--- | :--- | :--- | :--- |

Most situations are handled by the agent's **default behaviour**: respond to
what the person actually said, within the agent's limits, then return to the
call or end it kindly. Agree that default with the user. Only a situation that
is a gate, needs mandated wording, or can cause real harm gets its own rule.

## 3. Proof before acting

Anything that ends the call or performs the goal action needs clear words from
the person. A fragment, a filler word, or a sentence cut off mid-way is not
proof. When unsure, the agent asks; it does not act.

## 4. Gates (only if the agent has them)

For each gate, write four things with the user:

- **Satisfied**: what counts.
- **Not satisfied**: the near-misses this audience actually produces, in each
  language they use (built with the user; for example polite filler that
  sounds like agreement).
- **Ambiguous**: what the agent does. Never the permissive branch.
- **Attempts**: how many tries, and where the call goes after. If the user
  has not set a cap, the gate is unfinished.

## 5. Precedence (only if situations can collide in one turn)

List only the situation classes that exist for this agent. Propose an order
with a one-line reason for each (safety and a request to stop usually come
first), and have the user confirm it. State the order once in the prompt.

## 6. The tree (Full, only for gates, mandated sentences, and harm)

```
NODE <name>   [ask | say | gate | tool | handoff | end]
  agent line: exact words only if mandated, otherwise what the turn must achieve
  branches:
    <grouped condition>  ->  <next node>
    anything else        ->  <next node or default behaviour>
  attempts: <user-confirmed cap and destination>
```

Merge situations that lead to the same line, next node, and rules. Every leaf
must end the call or loop with a cap the user set. `handoff` moves the call to
another prompt or agent, with the context runtime.md says is passed.

## 7. Replies with several parts (only where they matter)

For questions where one reply can carry several things (an answer plus a
question, agreement plus a request to stop), write how the parts combine:
what wins, what is kept, and what is asked next.

Stop for user approval before writing the prompt.
