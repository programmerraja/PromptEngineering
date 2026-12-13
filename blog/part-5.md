---
title: "Prompt Engineering From First Principles: The Mechanics They Don't Teach You - Part 5"
date: 2026-12-06T14:00:00+05:30
draft: false
tags:
  - prompt-engineering
  - llm
  - ai
  - evaluation
  - voice-agents
---

In [Part 3](./part-3.md) I said every technique is a hypothesis you should test on your own task. In [Part 4](./part-4.md) every cost-saving trick, from cascades to DSPy, depended on one thing: **a way to tell whether a prompt is good.**

This post is about building that.

It matters for two reasons that come straight from earlier parts:

1. **Small changes swing the output.** Part 2 showed that rewording a prompt can change results a lot. If you can't measure, you can't tell an improvement from a coincidence.
2. **The ground moves under you.** The prompt that passed last week can fail today, because the model behind the API changed, and you didn't touch anything.

"It looks good to me" works for the three examples you tried. It tells you nothing about the three hundred you didn't.

## Step 0: Decide What You're Trying to Find Out

Before writing any test, write down **what question the eval answers.** "Is the agent good?" is not a question you can test. These are:

- Did the model follow the instruction in the prompt?
- Did it call the right tool with the right arguments?
- Did it say something it shouldn't have?
- Did it handle the awkward case (an interruption, a missing field, an angry user)?

Different questions need different data and different checks. You can't use all your live data for an eval, and you shouldn't try. Start from what you want to learn, then pick the examples that teach you that.


## Step 1: Read Real Outputs by Hand First

The most common mistake is going straight to the tool: asking an LLM to write the eval prompt, running it, and hoping the numbers look good.

Don't. First, **read 20 to 50 real outputs yourself** (transcripts, tool calls, responses) and write down in plain words what went wrong in each. After a few dozen, patterns show up: "ignores the second question," "repeats the greeting," "says a price it was never given." Those patterns are your eval criteria. If you skip this, the eval measures what you *guessed* might be wrong, not what is wrong.

For agents with tools, read **both the conversation and the tool responses.** A weird reply often makes no sense until you see what the model had been given a few turns earlier. (More on that below.)

## Step 2: Build a Golden Dataset

A golden dataset is a set of inputs, each with a known description of what a good result looks like.

### Start small, and expect to fail

Jake Heller, who built the legal AI product CoCounsel at Casetext, describes a simple method in his [YC talk on scaling CoCounsel](https://rosetta.to/u/ycrootaccess/context-engineering-lessons-learned-from-scaling-cocounsel) (a transcript) and in [another talk](https://www.youtube.com/watch?v=l0h3nAW13ao):

1. Write your best-guess prompt.
2. Write about **10 test cases** with an objectively checkable correct answer.
3. Run them. Expect the first prompt to pass around six of ten.
4. Keep working on the instructions, the context, and the model settings until all ten pass, even if it takes weeks.
5. Grow the set to 50, then 100, then more. Add the failures you see from real users.
6. **Keep a hold-out set** that you don't look at while tuning. Otherwise you're tuning the prompt to your tests.

I like this because it treats prompt writing like debugging against unit tests, not like creative writing. Heller's numbers are his experience on his product; for you, the point is the *shape* of the loop, not the specific counts.

### What makes a good case

Each case should be a saved, replayable scenario:

| Part | What it holds |
| :--- | :------------ |
| **Input** | The user's message, or a scripted sequence of turns for multi-turn |
| **Context** | What the system would have: retrieved docs, account data |
| **Mocked tools** | Fixed responses for each tool, so the run is repeatable and costs nothing |
| **Checks** | What must be true of the result |
| **Why it exists** | One sentence: the failure or edge case this case was added for |

The last row matters more than it looks. In six months nobody will remember why case 47 is there, and without it they'll delete it.

### Where the cases come from

- **Real traffic, selected, not dumped.** Pick conversations that show a behavior you care about, then add them. (From the intro: you decide what you want to learn first.)
- **Real failures.** Every bug someone reports becomes a case.
- **Invented edge cases.** The weird inputs real users produce and you'd never think of: typos, interruptions, contradictory requests, empty fields.

Prefer **real failures** over defects you invent. A made-up failure is often unlike anything a user does, so a prompt that passes it can still fail in production. A few dozen real misses teach you more than a hundred tidy examples you wrote yourself.

### A high score can still mean nothing

A pass rate only means something if you know **which inputs it was computed on**. If a judge reports 90% on 100 calls, and those 100 were calls you already believed were good, that number says nothing about the other 10,000. The same problem shows up when the labels are biased, or when you re-run the judge and the score moves around.

Before you trust a number, ask: **90% of what population, labeled by whom, measured how?** [This write-up](https://digline.dev/blog/bad-evals-my-own/) shows how an eval can look rigorous and still mislead.


## Step 3: Score It, and Use Code Before You Use an LLM

![Two-tier evaluation gate: deterministic code checks before LLM-as-judge](../assets/diagrams/fig-5-1-eval-gate.svg)

The second most common mistake is handing the whole job to an LLM. A model is a good judge of *some* things, and a slow, costly, inconsistent judge of everything else.

**Ask first: what can I check with plain code?**

| If you want to know... | Check with |
| :--------------------- | :--------- |
| Is the output valid JSON in the right shape? | A schema validator |
| Did the agent call the right tool with the right arguments? | Compare the tool-call log to the expected call |
| Did it say something forbidden (a price, a competitor's name)? | A string or regex match |
| Is the reply short enough to say out loud? | Count the words |
| Did it respond fast enough? | Measure latency |
| Did it follow the required order of steps? | Check the sequence of tool calls |

Code checks are cheap, instant, and the same every time. Use them for everything they can cover.

### Make answers objectively gradable

Heller's advice is to design the task so the answer can be graded objectively when you can: true/false, a category, a number with a clear definition. "Is this document relevant? Answer true or false" is easy to evaluate. "Write a good summary" is not.

### Avoid scores that mean nothing

A "quality score from 1 to 10" is a number without a meaning. What separates a 7 from an 8? Two runs of the same judge will disagree, and an average of 7.4 vs 7.6 tells you nothing about what to fix.

Prefer **specific pass/fail criteria**, one per check: "does not ask the caller to repeat information they already gave." Then track the **pass rate per criterion**. A drop in one criterion tells you what broke. (A number is fine when it has an objective definition: the count of items, the number of seconds.)

This is also why I don't use off-the-shelf text metrics as the score for a product. **BLEU** and **ROUGE** measure n-gram overlap with a reference text. **Perplexity** measures how surprised a model is by a text. None of them tells you that your agent logged a card number or talked over the caller, and a single "quality" number hides which failure got worse. Build checks for the failures you actually see. [Hamel Husain's "The Mirage of Generic AI Metrics"](https://www.decodingai.com/p/the-mirage-of-generic-ai-metrics) makes the same argument.


### When you do need an LLM judge

For things code can't check (tone, whether the answer addresses the question, whether it used the retrieved facts correctly), an LLM judge is reasonable. Rules for using one:

1. **One criterion per judge call.** A judge asked for five things gives muddy answers.
2. **Define the criterion.** This is the Part 2 lesson again: a vague label ("is this helpful?") gets a guess, a definition gets pattern matching.
3. **Binary verdict, with evidence first.** Ask for a short quote or reason, then `PASS` or `FAIL`.
4. **Know its biases.** The [MT-Bench paper](https://arxiv.org/abs/2306.05685) found judge models favored the first answer in a pairwise comparison (position bias), favored longer answers (verbosity bias), and may favor answers written by themselves. If you compare two answers, run it both ways and treat inconsistent verdicts as ties.
5. **Don't ask for a score out of 5.** You won't know what to do with a 3. Ask what is wrong, then turn that into a pass/fail check. [Hamel Husain's guide](https://hamel.dev/blog/posts/llm-judge/) is the clearest write-up of this I know.
6. **Test the judge itself.**

[G-Eval](https://github.com/nlpyang/geval) is a published version of the pattern above: the model first writes the evaluation steps for a criterion, then scores the output against those steps. For hallucination without labeled answers, [SelfCheckGPT](https://github.com/potsawee/selfcheckgpt) samples several responses and checks whether they agree. Disagreement is the signal. It does not replace cases where you know the right answer.

```xml
You are checking ONE criterion on a voice-agent reply.

Criterion: The reply does not ask the caller to repeat information they already
gave earlier in the conversation.
(PASS if it never re-asks for something already provided. FAIL if it asks for
any detail the caller already stated, even if rephrased.)

<conversation>
{conversation}
</conversation>

<reply>
{reply}
</reply>

First, in one or two sentences, quote the evidence. Then, on the last line,
write exactly PASS or FAIL.
```

### Who judges the judge?

An eval prompt is a prompt. Everything in this series applies to it, and it needs testing too. How do you know your eval prompt is any good? **Compare it against human labels.** Take 30 to 50 outputs, label them yourself, and run the judge on the same ones:

```python
def judge_quality(labeled, judge):
    """labeled: list of (conversation, reply, human_label) with 'PASS'/'FAIL'."""
    caught = missed = false_alarms = ok = 0
    for conversation, reply, human in labeled:
        verdict = judge(conversation, reply)
        if human == "FAIL":
            caught += verdict == "FAIL"
            missed += verdict == "PASS"
        else:
            false_alarms += verdict == "FAIL"
            ok += verdict == "PASS"
    return {
        "failures_caught": caught / max(caught + missed, 1),
        "good_outputs_passed": ok / max(ok + false_alarms, 1),
    }
```

If the judge misses real failures, it's too lenient; if it flags good outputs, it's too strict. Fix the judge prompt until it agrees with you on this set. Until then, its scores are decoration.

Raw agreement can flatter you. If 90% of outputs are fine, a judge that always says PASS agrees with you 90% of the time and catches nothing. **Cohen's kappa** discounts the agreement you'd get by chance, so use that (or at least the two rates above) instead of one accuracy number. Split the labeled examples into a set you tune the judge prompt on and a set you only use to report how well the judge agrees with you. [Eugene Yan's guide](https://eugeneyan.com/writing/llm-evaluators/) treats the judge as a model you measure this way. One evaluator per criterion, not one prompt that scores everything at once.

---

## Step 4: Run Each Case More Than Once

LLMs are stochastic. The same input can pass four times and fail the fifth. A single run proves little. Run each case several times and track the **pass rate**, not a single pass/fail.

How many cases and runs is enough? A useful back-of-the-envelope formula for the noise floor on a pass rate is `1 / sqrt(n × runs)`. For example, if you have 25 cases and run each twice (50 total trials), your noise band is roughly ±14 percentage points—meaning a one- or two-case swing is just random noise, not a real improvement. In practice, 20 to 30 frozen cases are enough to decide whether to keep or revert a single change, while a production cutover is much safer at 50+ cases with around 5 runs each. Change one thing at a time, look at quality and cost per task together, and stop tweaking when two attempts in a row don't beat your baseline past the noise.

Here's a deliberately small harness that does the basics: cases with named checks, repeated runs, per-check pass rates, and a comparison against a saved baseline.

```python
import json
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Callable


@dataclass
class Case:
    id: str
    input: str
    why: str                                    # why this case exists
    checks: list[tuple[str, Callable[[str], bool]]] = field(default_factory=list)


def run_suite(cases, call_model, runs=5):
    """Return {case_id: {check_name: pass_rate}}."""
    results = {}
    for case in cases:
        passed = {name: 0 for name, _ in case.checks}
        for _ in range(runs):
            output = call_model(case.input)
            for name, check in case.checks:
                passed[name] += bool(check(output))
        results[case.id] = {name: n / runs for name, n in passed.items()}
    return results


def save_run(results, path, *, model, prompt_version, params):
    record = {
        "when": datetime.now(timezone.utc).isoformat(),
        "model": model,                  # exact snapshot id, not an alias
        "prompt_version": prompt_version,
        "params": params,
        "results": results,
    }
    with open(path, "w") as f:
        json.dump(record, f, indent=2)


def regressions(baseline, current, tolerance=0.1):
    """Checks whose pass rate dropped by more than `tolerance` since the baseline."""
    out = []
    for case_id, checks in current.items():
        for name, rate in checks.items():
            before = baseline.get(case_id, {}).get(name)
            if before is not None and rate < before - tolerance:
                out.append((case_id, name, before, rate))
    return out
```

Example cases for a voice agent's replies (they use the code-first checks from earlier):

```python
def no_markdown(text):  return not any(m in text for m in ("**", "- ", "#", "http"))
def short_enough(text): return len(text.split()) <= 50

cases = [
    Case(
        id="hours-simple",
        input="What time do you open on Saturday?",
        why="Basic factual question; checks that replies are short and speakable.",
        checks=[("no_markdown", no_markdown), ("short_enough", short_enough)],
    ),
]

# results = run_suite(cases, call_model=my_agent_reply, runs=5)
```

Replace `my_agent_reply` with a function that calls your model. This is a skeleton, not a framework. The structure is what matters: cases, checks, repeated runs, saved results with the model and prompt version, and a comparison to a baseline. Once that shape is clear, use a tool. They do different jobs, so don't pick one name and assume it covers all of them:

- **Run your cases:** [Promptfoo](https://www.promptfoo.dev/) (the open-source tool Heller calls Prompt Fu), [DeepEval](https://github.com/confident-ai/deepeval), [Inspect](https://github.com/UKGovernmentBEIS/inspect_ai), [OpenAI Evals](https://github.com/openai/evals).
- **Watch production traces:** [Arize Phoenix](https://github.com/Arize-ai/phoenix), [Braintrust](https://www.braintrust.dev/).
- **Benchmark the model itself:** [lm-evaluation-harness](https://github.com/EleutherAI/lm-evaluation-harness) and comparison sites such as [Artificial Analysis](https://artificialanalysis.ai/). These measure the model on shared academic tasks. They do not replace your golden set.

## Step 5: Evaluate Conversations and Tools, Not Just Answers

Single-turn prompts are the easy case. Agents with multiple turns and tool calls fail in ways a single input-output check can't see:

- The final answer is fine but the agent **called the wrong tool first**.
- Turn 3 is fine on its own but **contradicts turn 1**.
- The agent **responded correctly to the last message** but missed that the earlier tool result changed the situation.

So a case for an agent is a *script*: a series of user turns, with **mocked tool responses** at each tool call. You run the agent against the script and check the whole transcript: the replies, the tool calls (names and arguments), and the order. Usually you want to grade the **overall conversation outcome** rather than each turn on its own—turn 4 might look perfectly polite and still be wrong because turn 2 called the wrong tool. Similarly, if your task is a classifier (like spam vs. not spam), don't boil everything down to one accuracy percentage: a change can keep overall accuracy flat while quietly doubling your false positives. Tracking precision, recall, and false-positive rate separately makes that tradeoff visible. Mocking the tools makes cases cheap and repeatable. You can save a scenario once and re-run it on every prompt or model change. Read the tool results too, not only the final reply. A wrong answer is sometimes caused by what a tool wrote into the context, which is what Part 6 is about.

For multi-turn tests that also cover audio, [aiewf-eval](https://github.com/kwindla/aiewf-eval) supports text, realtime audio, and speech-to-speech in one harness. [Dropbox's write-up](https://dropbox.tech/machine-learning/practical-blueprint-evaluating-conversational-ai-at-scale-dash) is a practical blueprint for evaluating conversational systems once you have more than a handful of cases.

## Step 6: For Voice (or Anything Non-Text), Evaluate the Real Medium

If your users hear the output, a transcript is a lossy copy of it. My rule for voice agents: **don't just check the transcript, listen to the audio again.**

Things a transcript hides:

- **Silence and latency.** A long pause at the start of a call can make a person hang up before the first word. The transcript doesn't show a pause.
- **Turn-taking.** Did the agent talk over the caller? Did it handle an interruption, or finish its sentence anyway?
- **Delivery.** The words can be right and the intonation flat or wrong.
- **Pronunciation.** Brand names and acronyms come out wrong unless you give hints. [Layercode's guide](https://layercode.com/blog/how-to-write-prompts-for-voice-ai-agents) covers this and handling interruptions.
- **Noise.** The agent may respond to background noise as if it were speech.

The practical rule: **text checks are necessary, not sufficient.** Keep the code-first checks on transcripts (they're cheap), measure latency from timestamps, and have a human listen to a regular sample of real calls.

Two different things get called "voice eval," and mixing them up wastes time:

- **Did the conversation work?** The task completed, the right tools were called, nothing forbidden was said. Transcript checks, plus listening.
- **Did the speech pipeline keep up?** Latency, recognition errors, audio quality. [Speechmatics](https://www.speechmatics.com/company/articles-and-news/speed-you-can-trust-the-stt-metrics-that-matter-for-voice-agents) covers the speech-to-text metrics that matter for agents. MOS and PESQ score how the audio sounds. They do not tell you whether the agent solved the caller's problem.

[Coval](https://www.coval.dev/blog/voice-ai-evaluation-in-2026-the-5-metrics-that-actually-predict-production-success) writes about which voice metrics predict what happens in production, including drop-off: people hanging up. Hang-up rate is a check a transcript score will never give you.

## Step 7: Models Change Under You

A prompt that worked a week ago might not work today. The model behind it can change in some small way, and the effect on your outputs can be large. If you only checked the prompt once, you won't know until a user tells you.

Treat a model like a dependency that can change under you:

- **Pin the exact model snapshot**, not an alias like "latest," where your provider allows it. Aliases can quietly point to a new version.
- **Record every run:** model id, prompt version, parameters, date. Without that you can't tell what changed.
- **Re-run the suite on a schedule**, and before any model or prompt change. Compare to the baseline per criterion, not as one average.
- **Alert on drops**, per criterion, beyond some tolerance.

### Choosing a model

I don't choose a model from its spec sheet (context window, advertised settings). I run my golden dataset on the candidates and look at how each one does on my task. Public leaderboards such as [LMArena](https://lmarena.ai/) are a good way to shortlist candidates, but they measure general preference, not your task. Run your own cases on the shortlist, and keep a standing set of prompts so that when a new model ships, comparing it takes minutes, not days.

Two things that can quietly skew a model comparison:

- **Reference answers written by the old model.** If you built your golden dataset by saving outputs from the model you're currently using, comparing a new model against those exact outputs rewards *imitating the old model*, not being right. A rubric or a quick human spot-check avoids that bias.
- **Surprising jumps are often bugs in the eval.** Whenever a score suddenly leaps or craters, check the test cases before celebrating or blaming the model. Half the time a case is answerable from memory without using the context, easy to game, or rejected by an overly strict grader.


## Step 8: After Launch, Keep the Loop Running

Evals before launch cover what you imagined. Production shows what you didn't.

1. **Sample live traffic** and read some of it by hand regularly (Step 1 never stops).
2. **Watch for signals:** complaints, escalations to a human, early hang-ups, retries.
3. **Turn every real failure into a case** in the golden set, with a "why it exists" note.
4. **Re-run the suite** and check that the fix didn't break anything else.

Over time the dataset becomes a record of every mistake your system has made, and that's what makes it valuable.

## How This Connects to Parts 3 and 4

- **Part 3:** every technique is a hypothesis. This is how you test one.
- **Part 4:** the cascade's `accept` check, DSPy's metric, and fine-tuning all need this dataset and these checks.
- **Optimization:** automatic prompt optimizers are only as good as your metric. A bad metric gets optimized very well.


## The Mistakes, in One Table

| Mistake | Why it hurts | Do this instead |
| :------ | :----------- | :-------------- |
| Asking an LLM to write the eval prompt before reading real outputs | You measure your guesses, not the real failures | Read 20 to 50 outputs by hand first |
| Handing everything to an LLM | Slow, costly, inconsistent | Use code for everything code can check |
| Meaningless numeric scores | Can't tell what to fix | Specific pass/fail criteria, pass rate per criterion |
| Chasing BLEU, ROUGE, or perplexity for a product | Those scores don't match your failures | Checks built from the failures you see |
| One accuracy number on a friendly sample | Hides the population and which failure moved | Name the set, and report each check |
| Never testing the eval prompt itself | An untested judge gives untested scores | Compare it against human-labeled examples |
| Ignoring that models change | Silent regressions | Pin versions, record runs, re-run on a schedule |
| Evaluating only the final answer | Misses wrong tools, contradictions, bad context | Check whole transcripts and tool calls |
| Evaluating voice by transcript alone | Misses latency, turn-taking, delivery | Measure timing and listen to real calls |
| One run per case | Stochastic output | Run each case several times and report pass rates |
| Tuning on the same cases you report | Overfitting | Keep a hold-out set |


## Further Reading

These are the pieces from my notes that go deeper than this post, grouped by what they cover.

**Judges.** [Hamel Husain](https://hamel.dev/blog/posts/llm-judge/) on critiques instead of 1-5 scores. [Eugene Yan](https://eugeneyan.com/writing/llm-evaluators/) on measuring whether your judge agrees with people. [G-Eval](https://github.com/nlpyang/geval) and [SelfCheckGPT](https://github.com/potsawee/selfcheckgpt), already mentioned above. [MemAlign](https://www.databricks.com/blog/memalign-building-better-llm-judges-human-feedback-scalable-memory) (Databricks) for a judge that keeps rules and past mistakes from human feedback, without retraining. [Agent-as-a-Judge](https://github.com/metauto-ai/agent-as-a-judge) for a judge that can use tools.

**Why generic scores fail.** [The mirage of generic AI metrics](https://www.decodingai.com/p/the-mirage-of-generic-ai-metrics). [Bad evals](https://digline.dev/blog/bad-evals-my-own/) on scores that look good because of the sample.

**If your system retrieves documents.** [TruLens](https://www.trulens.org/) splits that into three checks: is the retrieved context relevant, is the answer relevant to the question, and is the answer supported by the context. Don't collapse those into one score.

**Voice.** [Coval on the metrics that predict production](https://www.coval.dev/blog/voice-ai-evaluation-in-2026-the-5-metrics-that-actually-predict-production-success). [Speechmatics on STT metrics](https://www.speechmatics.com/company/articles-and-news/speed-you-can-trust-the-stt-metrics-that-matter-for-voice-agents). [aiewf-eval](https://github.com/kwindla/aiewf-eval). [Dropbox's blueprint](https://dropbox.tech/machine-learning/practical-blueprint-evaluating-conversational-ai-at-scale-dash).

**A course, if you want the long version.** [Hamel Husain's evals course](https://maven.com/parlance-labs/evals).
