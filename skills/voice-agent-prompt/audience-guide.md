# Phase 1: Audience and call type

The same prompt behaves differently depending on who is on the line and
whether they wanted the call. This step records both in the agent's
`audience.md`, so the interview, the conversation design, and the review
can use them. Show it to the user for approval before moving on.

**Light depth:** call type, languages, and the three to five traits that
matter most.

One rule: **every trait must change a design decision, or it is cut.** A
persona like "Priya, 34, busy professional, loves coffee" gives the agent
nothing to act on. "Many callers phone from a car on speakerphone" changes
turn length, confirmation, and noise handling.

## 1. Call type

Two questions, recorded separately.

**Direction of the current call leg:** inbound (the person dialled) or
outbound (the agent dialled).

**Did the person want this call?**

| | Value: they wanted it | Pitch: they did not ask for it |
| :--- | :--- | :--- |
| **Inbound** | Booking, support, order status | Returning a missed sales call ("who is this?") |
| **Outbound** | Reminder, a callback they requested, delivery update | Sales, lead qualification, collections, surveys |

Ask the user which cell applies. A call can move between cells: a booking call
that ends with an upsell becomes a pitch for that part. Record where the switch
happens and treat that part as a pitch.

### What changes with the call type

| | Value call | Pitch call |
| :--- | :--- | :--- |
| **First turn's job** | Find out what they need, fast | Say who is calling and why, and earn the right to continue |
| **Expected stance** | Cooperative, often impatient | Suspicious, busy, uninterested, sometimes hostile |
| **Typical failure** | Slow, over-verifies, asks for things it already has | Pushy, ignores "no", sounds like a scam |
| **Failure that looks like success** | Books the wrong slot because a detail was misheard | A "yes" given to end the call counted as agreement |
| **Confirmations** | Only for details that matter (names, numbers, times) | The goal gate must be explicit, never inferred from politeness |
| **Objections** | Rare; usually a problem to solve | Expected; how many to address, and with what facts, is the user's decision |
| **Stopping** | Ends when the need is met | Ends at a clear "no" or an opt-out; opt-out always wins |
| **Compliance** | Privacy and verification | Disclosure, opt-out, calling-hours and consent rules (ask the user; never guess the law) |

These are typical tendencies, not rules: confirm with the user which hold for
this audience. They feed the interview triggers, the situations in the
conversation design, and the conditional review checks.

## 2. Who is on the line

Ask about each trait below, skip what cannot matter for this agent (tell the
user why), and record only traits that change something. For each trait, name
where the consequence goes: **prompt**, **runtime config**, **tool/code**,
**tools**, **interview question**, or **checklist item**.

| Trait | What to record | Example consequences |
| :--- | :--- | :--- |
| **Reason and expectation** | Why they are on the call, what they expect to happen | Value caller expects speed: cut small talk. Pitch target expects nothing: lead with who and why |
| **Relationship** | New or existing customer, knows the brand or not | Existing customers may expect the agent to know their history; check runtime.md for what context is available |
| **Trust** | Scam fear, suspicion of automated calls, sensitivity of the topic | Answer "who is this / how did you get my number" truthfully; never ask for sensitive data before the gate |
| **Environment** | Car, work, street, shop, home with TV, speakerphone, shared phone | Shorter turns; confirm before acting on mixed speech; check runtime.md noise handling |
| **Others on the line** | Family member, receptionist, colleague, a second speaker in the room | Who counts as the target; gate proof must come from the target |
| **Language** | See section 3 | See section 3 |
| **Words speech-to-text gets wrong** | Names, local places, product terms, numbers in the local style | Spell-back or confirm flow for these; speech-to-text vocabulary hints if runtime.md supports them; correct formats in tool parameters |
| **Age, hearing, accessibility** | Elderly callers, hearing difficulty, unfamiliar with phone systems | One idea per turn, no stacked questions, rephrase rather than repeat; voice speed is config |
| **Emotional state** | In pain, stressed, grieving, in debt, angry | Acknowledge before asking; distress handling is the user's decision |
| **Time pressure** | Calling between tasks, at work | Get to the goal early; offer a callback if runtime supports it |
| **Domain knowledge** | Knows the jargon or not | Plain words; explain terms once if needed |

## 3. Languages

Ask the user. Do not assume English, and do not assume one language per call.

- Which languages do callers use, and do they mix languages within a sentence
  (for example Hindi and English)?
- Should the agent reply in the caller's language, a fixed language, or match
  the mix? Check runtime.md: language switching is often a setting, not a
  prompt rule.
- Does the speech-to-text model support each language and the mix? If not,
  record it in config-changes.md; the prompt cannot fix it.
- Which language should the prompt itself be written in? Ask; some teams
  write the prompt in English and have the agent speak another language,
  others write it in the spoken language. Test both if unsure.

For each supported language, build with the user:

- **Near-miss replies**: what "okay", "sure", "I guess", and polite brush-offs
  sound like, so gates do not accept them.
- **Clear yes, clear no, and opt-out**: the real phrases, including mixed
  forms.
- **Spoken forms**: how numbers, dates, currency, and phone numbers are said
  (digit by digit, in groups, in which language).
- **Words speech-to-text gets wrong** in that language.

These lists go into design.md (gate definitions and the reply table), not as
keyword lists into the prompt.

## 4. Where the traits come from

- **Production calls** (best): read a sample of real calls and count how often
  each trait shows up.
- **The user or the business**: customer data, support team knowledge.
- **A guess**: allowed, but mark it `guess` and list it in Open and in the
  Improve mode's watch list.

## Template

Write this as the agent's `audience.md`:

```markdown
# Audience: <agent name>

Approved by: <name, date>   (blank until approved)

## Call type
- Direction: <inbound | outbound | both>
- Wanted the call: <value | pitch>, because <one sentence>
- Switches: <where a value call becomes a pitch, or "none">

## Languages
- Callers use: <languages and mixes, how common>
- Agent replies in: <caller's language | fixed | match the mix>, owned by <prompt | setting>
- Prompt written in: <language>
- Speech-to-text support: <confirmed | gap, see config-changes.md>
- Per-language lists (near-miss, yes/no/opt-out, spoken forms, misheard words): in design.md

## Who is on the line
| Trait | What we know | How common | Source | Status | Consequence | Goes to |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| | | | production / user / guess | confirmed / guess | | prompt / config / code / tools / interview / checklist |

## Not relevant for this agent
<Traits considered and dropped, with one-line reasons.>

## To check in production
<Every guess, and what in the calls would confirm or correct it.>
```
