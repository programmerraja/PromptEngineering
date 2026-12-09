# Phase 0: Discovering the runtime

The goal is to answer three questions with evidence:

1. What does the model receive on each turn?
2. What happens to the model's reply before the caller hears it?
3. For each behaviour the agent shows, who owns it: the prompt, a tool
   description, config, or code?

Do not rely on what voice runtimes "usually" do. Two runtimes built on the same
framework can behave differently.

## Step 1: Classify the runtime

Ask the user which applies (more than one can):

| Type | What it means | How to investigate |
| :--- | :--- | :--- |
| **Hosted platform** | The vendor runs the pipeline; you configure it in a dashboard or API (for example ElevenLabs Agents) | Config export, current vendor docs, the user |
| **Self-built** | Your code assembles the pipeline (for example LiveKit Agents, Pipecat, or custom) | Code, config, the user |
| **Hybrid** | A hosted platform calling your own LLM endpoint, server tools, or webhooks | Hosted method for the platform, code method for your parts |
| **Speech-to-speech** | One model takes audio in and gives audio out | Same as above; record that the model may hear audio, and re-check every "text only" assumption |

## Step 2: Answer the questions

Each area below becomes a section of runtime.md. **Light depth** covers only
areas A0, B, E, F, and the ownership table.

### A0. Agent structure
- One prompt, or several (workflow nodes, specialist agents, an orchestrator with handoffs)?
- For several: what moves control to another node (a tool call, a condition, the model's choice)?
- What context moves with a handoff: full history, a summary, extracted fields, or nothing?
- Which tools, voice, language, and settings does each node have?
- Is any text shared across nodes, and where does it live?

### A. Pipeline
- Phone, web, or app? Which telephony or transport?
- Which speech-to-text, LLM, and text-to-speech (provider and model), or which speech-to-speech model?
- Is there machine (voicemail) detection or language detection, and where?

### B. What the model receives each turn
- How is the system prompt assembled? Which parts come from a template, from per-call variables, and from text the platform or code adds (for example number-normalization rules, language rules, a date and time line)? Get the exact injected text.
- How do per-call variables appear when empty?
- How is history kept? Are tool calls and tool results in it? Is it summarized or truncated?
- When the caller interrupts the agent, does history keep the full agent turn or only the spoken part?
- What does the user turn look like: punctuation, casing, fragments, numbers in spoken form?
- Is the model ever called with an empty user turn?
- Are any other messages injected (notes, summaries, reminders)?
- What state does code already track (fields collected, attempts, current step), and does the model see it?

### C. Turn-taking and interruption
- What decides that the caller has finished (VAD, endpointing, a turn-detection model, a platform setting)?
- What counts as an interruption, and what happens to the agent's speech?
- Are short words spoken over the agent dropped, sent as their own turn, or merged into the next turn?
- What happens on silence: a runtime line, a hang-up, or a model call?

### C2. Audio conditions
- Is there noise cancellation, and does it suppress background voices or only steady noise?
- Can the agent's own voice come back as caller speech (echo)?
- When two people speak, does the model get merged text, labelled speakers, or only the louder voice?
- Does TV, radio, or background talk get transcribed as caller words?
- Can noise interrupt the agent?

### D. Output path
- Is the reply streamed to text-to-speech as it is generated?
- Who makes numbers, dates, emails, and symbols speakable: the prompt, a normalizer after the model, or nobody?
- Are any characters, tags, or markup stripped, interpreted, or spoken literally?
- Is reply length capped?

### E. Lines the runtime speaks by itself
- Greeting or first message, fixed or generated.
- Filler while waiting for the model or a tool.
- Lines around tool calls, transfers, or call end.
- Silence check-ins, voicemail messages, goodbyes.

Record exact words when fixed. The prompt must not repeat them.

### F. Tools
- Every tool's name, description, and parameters exactly as the model sees them.
- What each returns on success, failure, timeout, and empty result, and how much data it returns.
- Typical latency.
- Who or what is on the other end, and what they cannot help with.
- Built-in platform tools (end call, transfer, language switch) and whether they are enabled.

### G. Settings the prompt must not duplicate
- Voice, speed, expressiveness; languages; turn-taking and interruption sensitivity; timeouts and maximum duration; machine detection; noise handling.

### H. Model and limits
- LLM model and version, temperature, max output tokens.
- The platform's or team's guidance on prompt structure and size, with the source. This becomes the prompt budget.
- Prompt caching, and what invalidates it (for example per-call values placed early).

### I. Observability
- Where transcripts, traces, and full LLM requests can be seen.
- One real trace if possible: the exact request on one turn and what happened to the reply. Many hosted platforms do not show the full request; if so, record that and rely on docs, config, and transcripts.

## When a fact stays unknown

Mark it unknown, write the question that would settle it, and record the safe
assumption the design follows until then. Examples:

| Unknown | Design for |
| :--- | :--- |
| Whether short words spoken over the agent reach the model | They may never arrive; never rely on them |
| Whether interrupted agent turns are cut in history | The caller may not have heard the end; re-ask what matters |
| Whether the platform adds text to the prompt | It may; keep formatting and language rules minimal |
| Who normalizes numbers for speech | Nobody; keep spoken output in spoken form |
| What two speakers look like in the transcript | Merged text; confirm before acting on mixed speech |

## Investigating a hosted platform

1. Ask the user for the platform name and plan, the agent's config (an export
   if the platform has one, otherwise screenshots of each settings page), and
   the current prompt, first message, tool definitions, and per-call
   variables.
2. Read the platform's **current** documentation on prompting, turn-taking,
   voice settings, text normalization, tools, per-call variables, and
   languages. Record each URL. If you cannot read a page, ask the user rather
   than relying on memory.
3. Keep apart **what the platform supports** (docs) and **what this agent has
   enabled** (config). A feature that is off does not apply.
4. Note anything the docs say the platform adds to the prompt or context, with
   the exact text if visible.

## Investigating a self-built stack

1. Ask for the code path (repository root, entry point if known, config and
   environment files) and which deployment this prompt is for, because values
   often differ per environment or customer.
2. Map the repository first: framework, entry point, where the pipeline is
   built, where the prompt is loaded.
3. If your environment can run parallel helper agents, give each one area
   (context assembly; turn-taking and audio; output and spoken lines; tools;
   config and models) with the brief below. Otherwise explore the areas one at
   a time. Read only; change nothing.
4. Merge the results. Where findings disagree or are only inferred, read the
   code yourself. Where a value comes from environment or deployment config,
   ask the user which applies.
5. Find where the full LLM request is logged, and ask for one real example.

Brief for each helper:

```
Explore <code path> (read-only) to answer how this voice agent runtime handles
<area>. The framework is <framework>; the entry point is <file>.

Answer each question below with file:line evidence. If the answer depends on
config or environment values, give the variable name and where it is read. If
the code does not settle a question, say "not determinable from code" and what
would settle it. Do not guess and do not describe what frameworks usually do.

Questions:
<the questions for this area>

Return: question, answer, evidence, confidence (confirmed / inferred / unknown).
```

## Writing runtime.md

Use one section per area above, in the same order, plus the two below. Every
fact carries its **source** (doc URL, `file:line`, config key, trace, or
"user") and **status** (`confirmed`, `inferred` with how, or `unknown` with
the question and the safe assumption). Keep it short and factual; it is the
brief the prompt is written from.

Start with a three-to-five sentence summary: runtime type, pipeline, what the
model sees, what happens to its reply, and the biggest constraints.

End with:

```markdown
## Ownership
| Behaviour | Owner (prompt / tool description / config / code) | Where it is controlled | What the prompt must do | Source |
| :--- | :--- | :--- | :--- | :--- |

## Unknowns
| Question | Why it matters | Safe assumption | Who can answer |
| :--- | :--- | :--- | :--- |
```

The ownership table gets a row for every behaviour the user, the existing
prompt, or a failed call mentions.

## Done when

Every area is answered or marked unknown, the ownership table is complete,
and the user has approved runtime.md.
