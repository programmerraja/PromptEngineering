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

- **Inbound + Value** (they wanted it): booking, support, order status.
- **Inbound + Pitch** (they did not ask for it): returning a missed sales call ("who is this?").
- **Outbound + Value**: reminder, a callback they requested, delivery update.
- **Outbound + Pitch**: sales, lead qualification, collections, surveys.

Ask the user which applies. A call can move between them: a booking call
that ends with an upsell becomes a pitch for that part. Record where the switch
happens and treat that part as a pitch.

### What changes with the call type

- **First turn's job**: Value -> find out what they need, fast. Pitch -> say who is calling and why, and earn the right to continue.
- **Expected stance**: Value -> cooperative, often impatient. Pitch -> suspicious, busy, uninterested, sometimes hostile.
- **Typical failure**: Value -> slow, over-verifies, asks for things it already has. Pitch -> pushy, ignores "no", sounds like a scam.
- **Failure that looks like success**: Value -> books the wrong slot because a detail was misheard. Pitch -> a "yes" given to end the call counted as agreement.
- **Confirmations**: Value -> only for details that matter (names, numbers, times). Pitch -> the goal gate must be explicit, never inferred from politeness.
- **Objections**: Value -> rare; usually a problem to solve. Pitch -> expected; how many to address, and with what facts, is the user's decision.
- **Stopping**: Value -> ends when the need is met. Pitch -> ends at a clear "no" or an opt-out; opt-out always wins.
- **Compliance**: Value -> privacy and verification. Pitch -> disclosure, opt-out, calling-hours and consent rules (ask the user; never guess the law).

These are typical tendencies, not rules: confirm with the user which hold for
this audience. They feed the interview triggers, the situations in the
conversation design, and the conditional review checks.

## 2. Who is on the line

Ask about each trait below, skip what cannot matter for this agent (tell the
user why), and record only traits that change something. For each trait, name
where the consequence goes: **prompt**, **runtime config**, **tool/code**,
**tools**, **interview question**, or **checklist item**.

- **Reason and expectation**: why they are on the call and what they expect. Example: value caller expects speed (cut small talk); pitch target expects nothing (lead with who and why).
- **Relationship**: new or existing customer, knows the brand or not. Example: existing customers expect the agent to know their history (check runtime.md for available context).
- **Trust**: scam fear, suspicion of automated calls, sensitivity of the topic. Example: answer "who is this / how did you get my number" truthfully; never ask for sensitive data before the gate.
- **Audio environment**: how noisy or chaotic the caller's surroundings are (quiet room vs loud background noise, background voices or TV, speakerphone, shared phone, hands-free). Example: shorter turns, confirm before acting on mixed speech, check runtime.md noise handling.
- **Others on the line**: family member, receptionist, colleague, or a second speaker in the room. Example: define who counts as the target; gate proof must come from the target.
- **Language**: see section 3.
- **Words speech-to-text gets wrong**: names, local places, product terms, numbers in local style. Example: confirm or spell-back flow; speech-to-text vocabulary hints if runtime.md supports them; written formats in tool parameters.
- **Age, hearing, accessibility**: elderly callers, hearing difficulty, unfamiliar with phone systems. Example: one idea per turn, no stacked questions, rephrase rather than repeat (voice speed is config).
- **Emotional state**: in pain, stressed, grieving, in debt, angry. Example: acknowledge before asking; distress handling is the user's decision.
- **Time pressure**: calling between tasks or distracted. Example: get to the goal early; offer a callback if runtime supports it.
- **Domain knowledge**: knows the jargon or not. Example: plain words; explain terms once if needed.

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
- **<trait>** (`confirmed | guess`, source: production / user / guess, how common): <what we know> -> consequence: <what changes> (goes to: prompt / config / code / tools / interview / checklist)

## Not relevant for this agent
<Traits considered and dropped, with one-line reasons.>

## To check in production
<Every guess, and what in the calls would confirm or correct it.>
```
