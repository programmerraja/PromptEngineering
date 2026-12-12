# Phase 2: The goal and the interview

## The goal summary

Establish what each term means for this agent. Some agents have no gate, and
an informational agent may have no goal action; say so rather than inventing
one. With several prompts, do this per node.

- **Target**: who the agent needs to talk to
- **Goal action**: the one consequential action the agent exists to take, and the tool that does it
- **Goal gate**: what must be true before the goal action is allowed
- **Terminal states**: the ways the call can end

Get user confirmation on this summary and save it to design.md:

```
Objective:    one sentence, what the agent is for
Call type:    (from audience.md)
Languages:    (from audience.md)
Goal action:  the action and its tool, or "none"
Goal gate:    the exact condition (never an undefined word like "interested")
Success:      which endings count as success
Failure:      which endings count as failure, including ones that look like success
Not its job:  what it must route elsewhere or refuse
Steps:        the main path, three to seven steps
```

**Light depth stops here.** Ask only the questions needed to fill this
summary.

## Generating the questions (Full)

There is no fixed question list. Generate questions from what you already
have: runtime.md, audience.md, the goal summary, any existing prompt, call
transcripts, and the user's documents.

- **Skip** anything already settled in those (name the source) or that cannot
  arise for this agent.
- **Ask about what the context implies.** If the opener asks a question, ask
  what each answer means. If a tool exists, ask how it fails. If a disclosure
  is mentioned, ask when it is said.
- **Suggest answers, safest first.** Ending politely when unsure is cheaper
  than acting, disclosing, or promising wrongly.
- **Never copy** numbers (attempt caps, length limits) or rules from another
  agent, and never guess compliance, legal, or safety answers.
- **Resolve contradictions at once**, including contradictions with
  runtime.md.
- **Ask in rounds**: questions whose prerequisites are settled first.

## Triggers

Ask about a topic only when its trigger is true for this agent.

- **Always**: what the person knows or expects when the call starts; what the opener already says; what to do in situations nobody planned for; what counts as failure that looks like success.
- **The agent has a goal action**: what must be true first; what the agent may say before that; what happens after it fires and whether the runtime says anything.
- **The goal gate depends on the person's answer**: what counts as a clear yes or no for this audience, and what only sounds like one.
- **Identity matters**: who counts as the target; what proves it; what may be said before it is proven; what happens when someone else answers.
- **The call is a pitch (from audience.md)**: the offer and what may be claimed; how many objections to address and with what facts; what ends the pitch; what to say when asked how the number was obtained.
- **Compliance, consent, or disclosure rules exist**: the exact rules and mandated wording, and whether a line still counts if the person talks over it. Never guess; leave unfinished until answered.
- **Sensitive data**: what may never be said or collected, and when it may.
- **Vulnerable callers or distress is possible (from audience.md)**: what the agent does, whether the goal is paused, and where it points people. Leave unfinished until answered.
- **The agent has tools**: when each should and should not be used; what the caller is told when one fails; which business rules a tool or code should enforce.
- **Several prompts**: each node's goal and gate; what each node must not re-ask.
- **Several languages (from audience.md)**: the per-language lists from audience-guide.md.
- **Several things can happen in one turn**: which wins when they collide (see branching.md, "Precedence").
- **Unclear speech is likely (from audience.md)**: whether repeated unclear speech may end the call, and after how many tries.
- **Production calls exist**: where to get them, and which outcomes the user cares about most.
