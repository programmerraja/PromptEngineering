---
title: "Prompt Engineering From First Principles: The Mechanics They Don't Teach You - Part 6"
date: 2026-12-06T16:00:00+05:30
draft: true
tags:
  - prompt-engineering
  - llm
  - ai
  - context-engineering
  - voice-agents
---

<!--
  DRAFT NOTES FOR BOOPATHI (invisible when rendered)
  Search for "TODO(boopathi)" to find the places that need your input.
  The dental-clinic example is constructed by us to illustrate the pattern. It is NOT from your work, and the post says so.
-->

Everything in this series so far has been about the prompt: how tokens work (Part 1), how to steer them (Part 2), techniques (Part 3), cost (Part 4), and how to measure (Part 5).

This last part is about what sits **around** the prompt. A well-written prompt can still fail, because the prompt is only one piece of a larger system, and the model has no idea what the rest of that system looks like.

I'll make this concrete with something I see all the time: **using AI to write prompts.**

---

## The Loop

Models are smart enough now that most people use one to write the prompt for their use case. I've worked on voice agents for about a year, and here is the pattern I've seen again and again:

<!-- TODO need to change above intro -->

1. Someone opens ChatGPT or Claude and types a line or two about the agent: "Write a prompt for a voice agent that books appointments."
2. The model writes a prompt. They copy it into the agent and run a test call.
3. Something is off. They go back to the same chat and say "fix this."
4. The model patches the prompt. Another test. Another problem. Another "fix this."
5. Repeat.

After a dozen rounds, the prompt has grown into a pile. Look for these signs:

- **Conflicting instructions.** Line 3 says one thing, line 40 says the opposite.
- **Emphasis inflation.** Words like *critical*, *important*, *never*, and *always* all over the place, so none of them carries any weight.
- **Leftover history.** Ask the model to remove a rule and it often removes the rule but adds a note: "(Removed: this section no longer applies)." A note about something that isn't there is noise the agent has to read on every call.
- **Unhandled scenarios.** Each patch fixes the last complaint, and nobody asked what else could go wrong.

The usual diagnosis is "the AI writes bad prompts." That's not quite it. **Two parties are guessing.** The person doesn't fully know how the system works. The model knows even less: it doesn't know where the prompt will run, what else gets added to it, what the agent can and can't do, or what the platform controls outside the prompt. It patches blindly because it has been given nothing else to work with.

---

## What Is a Harness?

The **harness** is everything around the model: the code and configuration that decides **what goes into the model's context, and what happens to what comes out.** The prompt is one input to the harness.

A voice agent makes this very visible because it is a **cascade of stages**, each of which can change what the model sees:

```
Phone / network → VAD (voice activity) → turn detection → speech-to-text (STT)
                → LLM (prompt + history + tools) → text normalization → text-to-speech (TTS) → audio out
```

| Stage | What it does | Why it matters for your prompt |
| :---- | :----------- | :----------------------------- |
| **VAD** | Decides when the caller is speaking and when they stopped | Controls what counts as a "turn" |
| **Turn detection** | Decides if a pause is the end of the turn or the caller thinking | A prompt cannot hear a pause; this decides when the model gets called |
| **STT** | Turns audio into text | The model only ever sees this text, errors included |
| **LLM** | Your prompt, history, tool definitions, and the transcribed message | The part you're writing |
| **Text normalization** | Rewrites digits and symbols so they are spoken correctly | Can change what the model's output looks like, or add instructions to your prompt (see below) |
| **TTS** | Turns text into audio | Controls voice, speed, and expressiveness |

I wrote about building this stack in my [Voice AI guide](#) <!-- TODO(boopathi): link the Voice AI Guide series -->. Two things follow from the diagram.

**1. The model never hears anything.** It sees text. No tone, no silence, no background noise, no accent. If the transcript is wrong, the model works from the wrong text without knowing it.

**2. Whoever writes the prompt has to know which stage owns which behavior.** Otherwise you end up asking the prompt to do something only a different stage can do.

<!-- REMOVE BELOW SECTION -->
### Even experienced teams assume

In one of my production debugging posts, the **prewarm** of our voice agent turned out to be almost 60% of its LLM cost. We prewarm so the first reply is faster: send the model a request early and open the speech connections early. When I measured, the prompt cache was hitting (about 98% of the time) and the first-reply latency was nearly the same with and without prewarm (a p50 of about 1.2 seconds either way). A cache hit saves the model re-reading the prompt, but the reply is still generated fresh, token by token, and that is the wait the caller feels. We were also opening a second speech-to-text connection that never received the caller's audio, and for some text-to-speech providers the "warmup" held no connection open at all. <!-- TODO(boopathi): link the "Sherlock Holmes: Why Prewarming a Voice Agent Didn't Make the First Reply Faster" post -->

The point isn't prewarming. It's that **we believed something about the harness without reading what it did.** Writing a prompt for a system you haven't read is the same mistake.

---

## What the Model Actually Sees

Before writing or "fixing" any prompt, find out what the model really receives on a single turn. For a voice agent, one turn looks like this:

```
1. Caller says: "my email is john at gmail dot com"
2. STT returns:  "my email is john at gmail dot com"          <- text, possibly wrong
3. The platform assembles the request:
      system prompt        (yours, possibly with extra lines the platform adds)
    + conversation history (earlier turns, tool calls, tool results)
    + tool definitions     (names, descriptions, parameter descriptions)
    + the new user message
4. The model replies with text (and maybe a tool call)
5. The platform post-processes the text (for example normalizes numbers), then sends it to TTS
```

Three things in here surprise people.

### 1. The platform may edit your prompt

Hosted voice platforms add things. ElevenLabs' [prompting guide](https://elevenlabs.io/docs/eleven-agents/best-practices/prompting-guide) documents one example. Text-to-speech models pronounce words better than digits and symbols, so the platform has to normalize text like `123` or `john@gmail.com` into words. The default strategy (`system_prompt`) does this by **adding instructions to your system prompt** telling the model to write numbers and symbols as words. The alternative (`elevenlabs`) normalizes after the model generates, and leaves your prompt alone.

If you (or an AI that doesn't know this) write "always write numbers as digits," you've just contradicted an instruction you never saw.

### 2. The conversation context may hold the *spoken* form of data

The same guide points out a consequence. With the default strategy, the model writes `john at gmail dot com` in its replies, and the STT gives the same form. So when a tool needs an email, the model may copy the spoken form from the context into the tool call. The fix is not in the system prompt. It's in the **tool's parameter description**: say the exact format expected, with an example (`john@gmail.com`, not `john at gmail dot com`).

This is a bug you can only find by **reading the actual trace**: the tool call that was sent, and the context it was built from.

### 3. Tool definitions and tool results are part of the context

Tool names, descriptions, parameter descriptions, and whatever the tool returns are all text in the same window as your prompt. A vague parameter description, or a tool response that is verbose or oddly worded, shapes the model's behavior as much as the system prompt does. Jake Heller's talk from Part 5 makes a related point: when an answer is bad, the cause is often bad *input* (poor retrieval, poor OCR), not the prompt. You only see that if you **look at what the model was actually given.** <!-- TODO(boopathi): check this paraphrase against the talk and adjust if it's off. -->

<!-- Part 6 draft note: the original sentence attributed an exact quote to Heller; I wasn't able to verify it, so it was reduced to a paraphrase. -->



For longer-running agents the same idea has a name: **context engineering**, deciding what goes into the window and what stays out. Anthropic's [Effective context engineering for AI agents](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) is a good starting point. And remember [Lost in the Middle](https://arxiv.org/abs/2307.03172) from Part 3: where things sit in a long context matters.

---

## Prompt, Config, or Code: Which Layer Owns the Fix?

The most useful question before changing a prompt is: **is this a prompt problem at all?** Every behavior is controlled by one of three layers:

- **Prompt:** what the model says and decides.
- **Config:** settings in the platform or pipeline: voice, speed, turn-taking, language, timeouts.
- **Code and tools:** logic that runs outside the model: what a tool returns, what it rejects, what the system enforces.

Here is how some common voice-agent requests map to layers. The specifics follow ElevenLabs' current documentation, as a concrete example of a hosted platform. Other platforms, and your own stack built on something like LiveKit or Pipecat, put the same controls in different places. **Check your platform's docs.**

| I want the agent to... | Layer | What actually controls it |
| :--------------------- | :---- | :------------------------ |
| Speak slower or faster | Config (TTS) | A voice speed setting. ElevenLabs documents a 0.7 to 1.2 range, and says it isn't available on some of its newer models. The prompt can shorten sentences. It can't change speech rate. |
| Wait while someone reads out a phone number or email | Config (turn-taking) | A turn-taking setting. ElevenLabs offers Eager, Normal, and Patient, and recommends Patient for collecting phone numbers or emails. Its guide says the system prompt does not control turn-taking. |
| Speak a certain language | Config | Agent language settings, not the prompt. |
| Sound more or less expressive | Config (voice) | Voice settings such as stability. The prompt affects word choice only. |
| Pronounce numbers and emails correctly | Config + prompt | The normalization setting, plus format hints in tool parameters. |
| End the call, transfer, or look something up | Tools | A tool the agent calls. The prompt says *when*. The tool does it. |
| Never offer a slot that's taken | Code | The availability tool and the booking tool. A prompt rule helps. Code guarantees. |
| Never refund over a limit | Code | Enforce the limit in the refund tool. A prompt rule alone can fail. |
| Be warm and concise | Prompt | This one really is wording. |

Three lessons from this table:

1. **Putting a config problem in the prompt does nothing.** "Speak slowly" in a prompt can't change a speech rate setting. It only adds a line the model must read every call.
2. **Hard rules belong in code, with the prompt as backup.** If breaking a rule is costly (money, privacy, safety), don't rely on a sentence the model might ignore. Make the tool reject it.
3. **If the output is fully determined by the inputs, you don't need an LLM.** Routing, tallying, formatting, and simple lookups belong in plain code. Every extra model call adds latency, cost, and variance—save the model for the steps that actually need judgment.

### Three harness details that bite in production

Even if you aren't building a voice agent, the code wrapping your API calls shapes cost, speed, and quality in ways the prompt can't fix:

- **Treat conversation history as append-only.** Rewriting the system prompt, swapping tools, or editing earlier messages mid-session breaks your prompt cache (Part 4)—and on models that preserve internal thinking across turns, it can throw away the model's earlier reasoning too. If you need to inject a new instruction mid-conversation, append it as a new message instead of editing the top, and switch models between conversations rather than inside one.
- **Know the difference between a hard stop and a signal.** Things like `max_tokens`, a cap on tool calls, or a request timeout are **stops** enforced from outside—the model never sees them coming, so hitting one ends the task with no answer. A token budget or an elapsed-time note appended after the latest user message is a **signal** the model can see and pace itself to, though it won't stop a stalled call. They work best together. (One caveat: telling the model "you're running out of context" often makes it wrap up early even when it still had room.)
- **Latency has its own equation.** Total wait time is roughly `number of calls × time to first token + output tokens ÷ output speed + everything outside the model` (tools, network, retries). On thinking models, **time to first token** isn't the same as **time to first visible output**—the user still waits through the thinking phase before seeing text, and streaming only makes the wait *feel* shorter. And because API speed drifts by the hour, always time your before-and-after versions in the same run on the same tasks, not against a number from yesterday.

---

## The Fix: Give the Model the Context Before You Ask for a Prompt

Instead of asking the model for a prompt and then patching it, work in this order:

1. **Understand the system.** What platform or stack runs this? What does each stage do? What does the platform add to the prompt? What can the agent do, and what can only config or code control?
2. **Write a context brief** that says all of that.
3. **Ask the AI to write the prompt from the brief**, not from one line.
4. **Ask the AI to review it**: contradictions, missing scenarios, instructions that belong in config or code.
5. **Test it with real trace and cases** (Part 5), change **one thing at a time**, and keep the prompt clean.

Let's walk through all five with a made-up example.

> **The example is constructed.** It's an invented use case, written to show the pattern. The prompts below are written by hand for illustration. They are not recordings of any real agent or model output.

### The use case

A dental clinic wants a voice agent that books appointments. It runs on a hosted voice platform with these tools:

- `lookup_patient(phone)`: finds an existing patient by phone number.
- `check_availability(date)`: returns appointment slots for a date.
- `book_appointment(patient_name, phone, slot_id)`: books a slot.
- `transfer_to_human()`: hands the call to the front desk.

### What the loop produces

The one-line request:

> Write a prompt for a voice agent that books dental appointments.

A typical first prompt looks something like this (simplified):

```text
You are a helpful dental receptionist AI. Greet the caller warmly.
Ask for their name, phone number and preferred date.
Present the available slots as a bulleted list.
Confirm the details and thank the patient.
```

Now the test calls start. Here's the chain of complaints and patches:

| Round | What the tester said | The "fix this" patch |
| :---- | :------------------- | :------------------- |
| 1 | "It talks too fast." | "Speak slowly and clearly." |
| 2 | "It read the slots like a list, bullet by bullet." | "IMPORTANT: Never use bullet points. Speak naturally." |
| 3 | "It got my email wrong." | "CRITICAL: Always repeat the email back letter by letter." |
| 4 | "It interrupted me while I was reading my phone number." | "Wait until the caller has fully finished speaking before replying." |
| 5 | "It offered a slot that was already taken." | "IMPORTANT: NEVER offer slots that are not available." |
| 6 | "Remove the bullet rule." | (The model deletes it and leaves a note.) |

After six rounds the prompt looks like this:

```text
You are a helpful dental receptionist AI. Greet the caller warmly.
Speak slowly and clearly.
Ask for their name, phone number and preferred date.
Present the available slots as a bulleted list.
IMPORTANT: Never use bullet points. Speak naturally.
Confirm the details and thank the patient.
CRITICAL: Always repeat the email back letter by letter.
Wait until the caller has fully finished speaking before replying.
IMPORTANT: NEVER offer slots that are not available.
(Removed: bullet list instruction, no longer applies.)
```

Just ten lines, and it's already broken:

- **Line 4 and line 5 contradict each other.** The original "bulleted list" line was never deleted, because the fix was added at the bottom.
- **Line 10 is a note about something that isn't there.**
- **Three lines shout.** When everything is "IMPORTANT" or "CRITICAL," nothing is.
- **Lines 2 and 8 can't work.** Speed and turn-taking aren't prompt-controlled.
- **Line 9 is a rule the model may break.** The real cause is elsewhere.
- **The email rule (line 7) is a guess.** Nobody checked why the email was wrong.

### Reading the trace

Now do what the loop skips: look at what the model actually received and did on each failing call.

| Complaint | What the patch did | The real cause | Right layer | The real fix |
| :-------- | :----------------- | :------------- | :---------- | :----------- |
| Too fast | Nothing. The model can't change speech rate | TTS speed | Config | Lower the voice speed setting |
| Read slots as a bulleted list | Added a contradiction | The original line told it to | Prompt | **Edit** the original line to "say the slots in one natural sentence"; don't add a "never" below it |
| Wrong email | Nothing reliable | STT returned the spoken form, and the tool parameter didn't say what format it expects | Tool definition | State the format in the parameter description, with an example |
| Interrupted a phone number | Nothing. The prompt can't hear a pause | The turn-taking setting was too eager | Config | Use a more patient turn-taking setting for this agent |
| Offered a taken slot | A rule the model may ignore | `check_availability` returned booked slots with a flag (`available: false`) that the model sometimes missed | Code | Return only free slots, and make `book_appointment` reject a taken slot with a clear error |

Of five problems, **one** was solved in the prompt. The other four were config or tools. The chat patched the prompt four times for problems it couldn't fix.

This is the whole argument of this post in one table.

---

### Step 1: Write the context brief

A **context brief** is a short document that tells the model what it needs to know about the system. Here's one for the dental agent. It is not a prompt. It's the material a prompt gets written from:

```text
# Agent: appointment booking for a dental clinic

## What it does
Books, and only books, new appointments for existing and new patients.
It does not give medical advice, quote prices, or reschedule.

## Where it runs
Hosted voice platform. Pipeline: speech-to-text -> LLM -> text-to-speech.
- The model receives TEXT only. It cannot hear tone, pauses, or noise.
- Transcripts can contain mistakes. Emails and phone numbers arrive in
  spoken form (for example "john at gmail dot com").
- The platform normalizes numbers and symbols for speech. Do not write
  instructions about number formatting.
- The first message (greeting) is set separately. Do not write one.

## Controlled OUTSIDE the prompt (do not add instructions for these)
- Speech speed, voice, expressiveness
- Turn-taking and how long the agent waits after the caller stops
- Language
- Interruption handling

## Output rules (because it is spoken)
- Short sentences, no lists, no markdown, no emoji.
- Say times and dates naturally ("Tuesday at two thirty").

## Tools
- lookup_patient(phone): phone as digits, for example "5551234567".
  Returns patient record or "not found".
- check_availability(date): date as YYYY-MM-DD. Returns ONLY free slots,
  each with slot_id and a spoken label. May return an empty list.
- book_appointment(patient_name, phone, slot_id): rejects a taken slot
  with an error. Always confirm details with the caller first.
- transfer_to_human(): use when the caller asks for something outside
  booking, asks for a person, or is upset.

## Enforced in code, not by the prompt
- Slots offered are always free (the tool returns only free ones).
- No double booking (the booking tool rejects it).

## Known failure cases (from test calls)
- Caller reads a phone number slowly with pauses.
- Caller gives an email and the transcript is wrong.
- No slots on the requested date.
- Caller changes their mind mid-booking.
- Caller asks a medical question.
```

Look at what this does that a one-line request never could. It says the model only sees text, and that transcripts can be wrong. It lists what the prompt must **not** try to control. It names formats. It separates what code enforces. It lists real failure cases, which, as Part 5 said, become your first test cases.

### Step 2: Ask the AI to write the prompt from the brief

```text
Below is a context brief for a voice agent. Write the system prompt for it.

Rules:
- Use only what the brief says. If something is missing, list the questions
  you'd need answered instead of guessing.
- Do not write instructions for things the brief says are controlled outside
  the prompt.
- Keep it concise. Use short sections. One rule per behavior.
- Do not repeat a rule in two places unless the brief calls it critical.

<brief>
...paste the brief...
</brief>
```

The "list the questions instead of guessing" line matters. It turns the model from a confident guesser into something that tells you what's missing from your brief.

A prompt written from that brief might look like this (an example, written by hand):

```text
# Personality
You are the booking assistant for a dental clinic. You are calm, friendly,
and brief. You speak in short sentences.

# Goal
Book a new appointment. Collect the patient's name and phone number, find
a date they prefer, offer available times, confirm, and book.

# Conversation
- Look up the patient with their phone number first.
- Ask for a preferred date, then check availability for it.
- Offer at most three times, in one natural sentence.
- Before booking, read the name, phone number, and time back and wait for
  a clear yes.
- If there are no times that day, offer to check another day.

# Tools
- lookup_patient: use right after you have a phone number.
- check_availability: use once you have a date.
- book_appointment: use only after the caller said yes to the details.
- transfer_to_human: use if the caller asks for anything other than
  booking, asks for a person, or sounds upset.
  If a tool returns an error, say you're having trouble, then try once more.
  If it fails again, transfer to a person.

# Guardrails
- Never give medical advice. Offer to transfer instead.
- Never guess a time, a date, or a detail you were not given.
- If you are not sure what the caller said, ask them to repeat it.
```

About 30 lines, no contradictions, no history notes, no shouting, and nothing about speed or turn-taking. (The `#` section headings follow ElevenLabs' recommendation, which says models pay extra attention to headings like `# Guardrails`. Other platforms and models may prefer something else, so test it.)

### Step 3: Ask for a review, in a separate call

Then ask a **fresh** model call to review it, so it isn't anchored on having just written it:

```text
Review the voice-agent prompt below against the context brief.

Do not rewrite it. Report in a table:
1. Contradictions between lines (quote both lines).
2. Instructions that belong in config or code, not the prompt.
3. Scenarios from the brief's "Known failure cases" the prompt doesn't
   handle.
4. Other realistic situations a caller could create that it doesn't handle.
5. Ambiguous instructions a model could read two ways.
6. Rules that are repeated or that add no information.
7. Decoration with no meaning: separator lines, filler whitespace, stray
   characters such as a trailing backslash or escaped quotes. List them so
   they can be removed.

<brief>...</brief>
<prompt>...</prompt>
```

Two cautions. The reviewer is also an LLM: treat the list as **suggestions to test**, not verdicts. And the reviewer can only judge what the brief tells it, so the better the brief, the better the review.

### Step 4: Test, change one thing, and keep it clean

Now run the cases from the brief, using the approach from [Part 5](./part-5.md), and read the traces. When something fails:

1. **Find the layer first** (the table above). Don't touch the prompt for a config problem.
2. **Change one thing at a time**, and re-run the same cases. ElevenLabs' own guide says the same: avoid several simultaneous changes, because you can't tell which one helped or hurt.
3. **Edit; don't append.** A new rule that contradicts an old one should replace it. Don't pile on.
4. **Keep history in version control, not in the prompt.** The prompt is what the agent reads on every call, so it should only say what is true now. "Removed X" belongs in a commit message.
5. **Use emphasis sparingly.** ElevenLabs suggests marking one or two critical rules, not everything. When every line is critical, the marker carries no information.
6. **Keep it short.** Every line costs tokens and latency on every turn. ElevenLabs' guide notes that prompts over about 2,000 tokens add latency and cost, and suggests splitting into specialized agents or moving reference material into a knowledge base. That's one vendor's number. The principle holds for any platform.
7. **Strip the decoration.** AI-written prompts often carry clutter that adds no meaning: separator lines like `----` or `====`, extra blank lines, decorative headers, and stray characters such as a trailing backslash `\` or escaped quotes `\"`. Each one costs tokens on every call, and stray characters can confuse the model or the tooling that loads the prompt. Clean them out before you paste the prompt in, and check the diff after each change.

<!-- TODO(boopathi): when your prompt-writing skill is ready, add a section here: what it does, how it embeds this workflow (context brief -> generate -> review -> test), how to install it, and a link. -->

---

## The Mistakes, in One Table

| Mistake | Why it hurts | Do this instead |
| :------ | :----------- | :-------------- |
| Asking for a prompt from a one-line description | The model guesses about the system | Write a context brief first |
| Patching with "fix this" and never reading the prompt | Contradictions and bloat pile up | Read the whole prompt after every change |
| Not looking at the trace | You fix the wrong thing | Read what the model really received and returned |
| Putting config problems in the prompt | A prompt can't change speech rate or turn-taking | Ask "which layer owns this?" first |
| Relying on a prompt line for a hard rule | The model can ignore it | Enforce it in code; keep the prompt as backup |
| Letting the model delete a rule and leave a note about it | Noise in every call | Edit the rule out. Notes go in version control |
| Adding a "never" or "critical" instead of editing the original line | Conflicts and shouting | Replace the contradicting line |
| Assuming the model hears like a person | It only sees text, with transcript errors | Design for what it actually receives |
| Changing several things at once | You can't tell what helped | One change per test |
| Pasting AI decoration into the prompt: `----` separators, filler blank lines, stray `\` or `\"` | Extra tokens on every call, no meaning, and stray characters can confuse the model | Strip them before pasting; ask the reviewer to list them |

<!-- TODO(boopathi): your voice-agent draft also listed "writing prompt as not instruction" and "assume LLM as human". I folded the second one into "assuming the model hears like a person". What did you mean by the first one? Add or reword in your own words. -->

---

## Beyond Voice

Voice makes the harness easy to see, because there are visible stages. The same applies elsewhere. When you ask an AI to write instructions for a coding assistant, a support bot, or any agent, the same questions apply: What tools does it actually have? What context does it load, and when? What does the platform add or change? What is enforced outside the prompt?

---

## What This Series Was About

We started with a model that predicts the next token (Part 1) and learned that wording and structure shift the probabilities (Part 2). We learned techniques that change what's in the context (Part 3), what they cost and how to automate the search (Part 4), and how to find out whether any of it works (Part 5).

This part adds the last piece: **the prompt is one input among many.** The model can only act on what ends up in its context, and the harness decides what that is. To get better results, prompt better, and also understand the system the prompt runs in.

If you take one thing away: before you change a prompt, **read what the model actually received.**


