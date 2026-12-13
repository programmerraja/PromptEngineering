---
title: "Prompt Engineering From First Principles: The Mechanics They Don't Teach You - Part 4"
date: 2026-12-06T12:00:00+05:30
draft: false
tags:
  - prompt-engineering
  - llm
  - ai
  - cost-optimization
  - dspy
---

In [Part 3](./part-3.md), we looked at techniques that make prompts more effective: CoT, ReAct, Tree of Thoughts, and others. Most of them work by **spending more tokens**: more reasoning, more calls, more context.

That's fine for a prototype. In production, tokens are money and latency. This post covers two things:

1. **Cost and efficiency:** how to make a working prompt cheaper without breaking it.
2. **Automation:** how to stop tuning prompts by hand, using DSPy.

> **A note on numbers.** Model prices change every few months, and any dollar figure I put here would be out of date soon. So the cost examples use **relative units** (a small model costs 1 unit, a large one costs 20). Plug in your provider's current prices. Where I quote a result from a paper, I link the paper.

## First: You Can't Optimize What You Don't Measure

Every technique below trades something (accuracy, latency, complexity) for lower cost. If you can't measure quality, you can't tell whether the trade was good. A cheaper prompt that quietly gets 10% worse is not a saving.

So before optimizing cost, have at least a small set of real inputs with known good outputs, and a way to score a prompt against it. Part 5 is entirely about building that. For now, assume you have one.


## Section A: Cost and Efficiency

![Prompt caching prefix hit versus prefix miss](../assets/diagrams/fig-4-1-prompt-caching.svg)

### Step 0: See where the tokens go

Per request, you pay for:

- **Input tokens:** system prompt, examples, retrieved documents, conversation history, the user's message.
- **Output tokens:** the answer, plus any reasoning you ask for. Providers usually charge more per output token than per input token.
- **Hidden reasoning tokens:** on reasoning models, billed like output (Part 3).

Log token counts per request and look at the distribution. Often most of the bill is a few things: a very long system prompt repeated on every call, a huge retrieved context, or reasoning on queries that didn't need it. Fix the big item first.

One mental shift helps before you start cutting: **measure cost per completed task, not cost per token.** A pricier model that solves a problem in two turns can easily be cheaper than a small model that takes eight turns and still gets it wrong—because a failed attempt still bills its tokens, plus the retry. And in multi-turn agent loops, input cost grows roughly with the *square* of the turn count: every new turn resends the system prompt, tools, and every previous turn, so turn 1 gets billed over and over again.

### Technique 1: Prompt caching (provider side)

Many providers can **cache the processed prefix of your prompt**. If the beginning of your prompt is identical across requests, the repeated part is billed at a discount, and providers often advertise lower latency too. Measure that second claim yourself. When I measured it on a production voice agent, about 98% of requests hit the cache and the first reply was still only about 70 ms faster at the median (1,163 ms vs 1,235 ms), because the reply itself is generated fresh on every call. A cache hit means the model doesn't re-read the prompt. It doesn't skip generating the answer. Details differ by provider (minimum prefix length, how long entries live, whether you mark cache points explicitly or it's automatic), so read your provider's docs.

The part that's yours to control is **prompt layout**:

```
[ static: system prompt, rules, tool definitions, few-shot examples ]   <- cacheable prefix
[ dynamic: retrieved docs, conversation, the user's question ]          <- changes every call
```

Put everything that doesn't change **first** and everything that does **last**. If you put a timestamp or the user's name at the top of the system prompt, the prefix is different every time and the cache never hits.

There are a few subtle ways prompt caching can quietly go wrong in production:

- **Writes cost more than normal input.** Caching isn't free to set up. On Anthropic's API, for instance, writing to a 5-minute cache costs 1.25× normal input (and 2× for a 1-hour cache), while reading from it is a small fraction of the input price. That means a 5-minute cache breaks even after two requests, and a 1-hour cache needs at least three. If your prompt ends with unique per-request data (like a user's question or freshly retrieved rows) and you cache the whole thing, you pay the write premium on bytes that will never be read again. Mark the end of the *shared* part instead—and if the start of your prompt changes on every call, leave caching off.

- **Silent cache-breakers.** When a cache breaks, nothing throws an error—your requests still succeed, and your bill just quietly climbs. Common causes are `datetime.now()` or a request ID inside the system prompt, JSON keys serialized in a different order, or a tool list that changes per user. Because providers typically process `tools`, then `system`, then `messages`, changing a single tool invalidates everything after it. Changing thinking or effort settings mid-conversation does the same to the message cache.

- **Check the usage logs, not just the code.** In a healthy multi-turn loop, cache reads should cover almost all of the prior conversation and cache writes should be roughly one new turn. One gotcha when reading logs: `input_tokens` often reports only the *uncached* tail, so the real prompt size is uncached input + cache writes + cache reads.

This also fits what we saw in Part 3 about placement: instructions at the start, the question at the end.

Cost: almost nothing. Risk: low, as long as you verify hits in your usage logs. Do this first.


### Technique 2: Response caching (your side)

If you've already answered this exact question, don't ask again.

```
key = sha256(model + system_prompt + user_message + relevant_params)
if key in cache: return cache[key]
result = call_llm(...)
cache[key] = result
```

Things that bite:

- **Different wording, different key.** "What is photosynthesis?" and "Explain photosynthesis" don't match. A **semantic cache** (embed the query, reuse the answer if a stored query is close enough) widens the hit rate but can return a wrong answer for a *similar-looking* question. Use a strict similarity threshold and only on tasks where near-duplicates really have the same answer.
- **Invalidation.** News answers go stale in minutes; "what's the capital of France" doesn't. Set a lifetime per use case.
- **Personalization.** If the answer depends on the user, the user must be part of the key. Otherwise one user sees another's answer.
- **Prompt changes.** Include a prompt version in the key, or a new prompt will serve old answers.

How often it hits depends entirely on your traffic. Measure your repeat rate before building this.


### Technique 3: Shorter prompts and shorter outputs

The cheapest token is the one you don't send. That said, once your prefix is cached, **what really drives the bill isn't prompt length—it's the extra actions your prompt triggers.**

- **Look for lines that cause extra work, not just extra words.** A few extra sentences in a cached system prompt are nearly free. An instruction that makes the model run an extra tool call is not. In Anthropic's published cost breakdowns, a single extra tool round added roughly a third to per-case cost; a line saying "verify twice" added about 48% through duplicate lookups, and "be maximally thorough" added about 39% through unneeded tool calls.

- **Shape the output in the prompt, not with `max_tokens`.** Ask for the exact format you want (a label, JSON with named fields, or a short example) and use [Chain of Draft](./part-3.md) instead of full CoT where it holds up. It's tempting to lower `max_tokens` to force shorter answers, but `max_tokens` is a **safety backstop, not a length dial**—the model never sees it, so hitting it just cuts the response off mid-thought. In Anthropic's coding runs, tight caps cut off a large share of attempts and didn't improve cost per solved task. Keep `max_tokens` high enough that normal runs never hit it.

- **Don't send what the model doesn't need.** Retrieve three relevant passages, not thirty, and downscale images to the resolution the task actually needs.

- **Be careful with clearing history in long loops.** Deleting old tool results mid-session feels like it should save money, but it rewrites the cached prefix—in Anthropic's published test, clearing old results actually cost more than it saved. It's useful when you're running out of context window, not as a cost lever. Summarizing and continuing (compaction) only paid off on genuinely long sessions (cutting roughly a third off the bill there, and saving nothing on short ones).

#### Automatic compression: LLMLingua

[LLMLingua](https://arxiv.org/abs/2310.05736) (Microsoft) uses a small language model to decide which tokens of a long prompt carry information and drops the rest, keeping the original order. The paper reports up to **20x compression with little performance loss** on its benchmarks (GSM8K, BBH, ShareGPT, Arxiv-March23).

Treat that as a ceiling, not an expectation. Compressed prompts are no longer readable to a human, they can drop a constraint that matters, and compression adds its own latency and compute. It makes the most sense for **long contexts you don't control** (retrieved documents, long chat history) in **high-volume** or **batch** jobs. For a short, carefully written instruction prompt, trimming by hand is safer. Always compare quality before and after on your own data.


### Technique 4: Prompt adaptation (send only what each query needs)

The [FrugalGPT paper](https://arxiv.org/abs/2305.05176) groups cost-saving strategies into three types: **prompt adaptation**, **LLM approximation**, and **LLM cascade**. We'll cover all three.

Prompt adaptation means shrinking or tailoring the prompt per query. The common version is **dynamic few-shot selection**:

```
Without adaptation: every query carries the same 10 examples.
With adaptation:    embed the new query, retrieve the 3 most similar stored examples,
                    and put only those in the prompt.
```

You send fewer tokens, and the examples that remain are more relevant, which can improve quality as well as cost. (Remember from Part 3 that examples pull outputs toward themselves. Relevant ones pull in a useful direction.) A related trick is **batching**: sending several short queries in one prompt so the shared instructions and examples are paid for once. Check quality when you batch, since long multi-item outputs can drift.


### Technique 5: Model cascade and routing

Not every request is hard. If a small model handles most of them correctly, paying for a large model on all of them is waste.

**Cascade:** try the cheap model first, check the answer, and escalate to a stronger model only if the check fails.

```python
def answer_with_cascade(prompt, tiers):
    for model, accept in tiers:           # cheapest first
        response = call(model, prompt)
        if accept(response):              # a check you can trust
            return response
    return response                       # the last (strongest) tier's answer
```

**Router:** classify the query up front and send it straight to the right model. Cheaper than a cascade when the classification is reliable, but you need a good classifier.

#### What the cost looks like

Suppose a small model costs **1 unit** per request and a large model costs **20 units**. Suppose the small model's answers are accepted 80% of the time (an assumption, which you must measure). **Every query pays for the small model first**, and 20% also pay for the large one:

```
Always large:   20 units per request
Cascade:        1 + (0.20 x 20) = 5 units per request   (about 75% cheaper)
```

The saving comes entirely from the acceptance rate and from your check being right. FrugalGPT reports, on its experiments, matching the best single model (GPT-4 at the time) with up to 98% less cost, or improving accuracy by 4% at the same cost. Those are best-case numbers from specific datasets.

#### The hard part: deciding when to escalate

A cascade is only as good as its `accept` check. Signals that work:

- **Hard validators.** Valid JSON? Matches the schema? Code compiles and passes tests? A value in the allowed set? These are cheap and reliable. Use them whenever you can.
- **A verifier.** A second (small) model or a rule set that checks the answer against the source or a rubric.
- **Token log-probabilities**, where your provider exposes them. Low confidence in the key tokens is a signal to escalate.
- **Self-consistency.** Sample the cheap model a few times and escalate if the samples disagree. This works, but it multiplies the cheap tier's cost by the number of samples.

Signals that look reasonable and aren't:

- **The model's own stated confidence.** "I'm 95% sure" is poorly calibrated.
- **Response length.** Longer does not mean more correct.

Other caveats: a cascade adds latency (extra calls), different models fail in different ways, and your threshold must be calibrated on a labeled set. Log which tier answered, and watch the escalation rate over time.

A few things that surprised me when looking at real production cost data:

- **Try lowering reasoning effort before switching to a smaller model.** If your model has an effort or reasoning-depth setting, turning it down is often a cleaner tradeoff than swapping models. In Anthropic's published runs, research-style tasks barely lost accuracy at `low` effort while dropping cost per task by a third to a half. On harder coding tasks, each step down traded a few points of pass rate for a big drop in cost—and if you have an automated checker (like a test suite), running everything at low effort and re-running only the failures at high effort matched the high-effort pass rate for a little over half the cost.
- **The hardest 10% of tasks decide your bill.** On easy, typical requests, almost every model looks fine and the cheapest one looks like a bargain. The real cost shows up in the hard tail where a cheap model loops or fails. In one 20-problem research run Anthropic published, just two problems accounted for 43% of the total spend.
- **Multi-model setups only win in two shapes.** Splitting work across two models usually pays off either when a cheap model runs the loop and asks a stronger model for help on hard decisions, or when a strong planner farms out many independent chunks to cheap workers. If the task is one dependent chain, a single stronger model at lower effort usually beats the handoff overhead. Also worth knowing: parallel workers that start at the exact same moment don't share a prompt cache, because a cache entry only becomes readable once the first response starts streaming.
- **If nobody is waiting, use the Batch API.** For evals, backfills, or nightly jobs, most providers offer an async batch tier—typically 50% off every token, stacked on top of prompt caching, in exchange for results arriving within 24 hours.


### Technique 6: Distillation and fine-tuning a smaller model

If you have a stable, high-volume task that a big model handles well, you can **train a smaller model to imitate it** (FrugalGPT's "LLM approximation" idea). The shape of the process:

1. **Run the big model in production and log** inputs and outputs (check that your data policy and the provider's terms allow using them for training).
2. **Fine-tune a smaller model** on the good examples, with the same evaluation set you use for prompts.
3. **Compare** it with the big model on held-out data. Only continue if it meets your quality bar.
4. **Shift traffic gradually**: a small share first, then more, watching quality and user feedback.

It pays off when volume is high, the task is narrow, and requirements are stable. It's a poor fit when volume is low (training and maintenance cost more than you'd save), when the task keeps changing (your tuned model goes stale), or when you can't afford any quality loss. And as always: without an evaluation set, you can't know if the small model is good enough.


### Section A Summary

| Technique | Typical effort | Where the saving comes from | Main risk |
| :-------- | :------------- | :-------------------------- | :-------- |
| Prompt caching (provider) | Low | Discounted repeated prefix | Write premium on unique tails; silent cache-breakers |
| Batch API (async jobs) | Low | ~50% off all tokens (stacks with cache) | Async only (up to 24h); no interactive loops |
| Response caching | Low-medium | Skipped calls | Stale or wrong-user answers |
| Trim actions and output shape | Low | Fewer tool rounds and output tokens | Dropping a needed rule; re-test |
| Compression (LLMLingua) | Medium | Fewer input tokens | Lost constraints; unreadable prompt |
| Prompt adaptation | Medium | Fewer, better examples | Retrieval quality |
| Effort sweep / cascade / routing | Medium-high | Lower effort or cheaper model on easy cases | Bad accept check; tail failures; added latency |
| Distillation / fine-tuning | High | Much cheaper per call | Quality loss; staleness; data policy |

**Suggested order:** free wins first (measure, prompt caching, cut action-triggering prompt cruft, batch async work, response caching), then tradeoffs (effort sweep, cascade/model swap, fine-tuning). Don't sum overlapping ceilings: caching a document and deleting it claim the same tokens.


## Section B: Automation With DSPy

![The DSPy automated prompt optimization loop](../assets/diagrams/fig-4-2-dspy-loop.svg)

### The problem

You wrote a prompt, tested it, found a failure, tweaked the wording, tested again. It works, until you:

- switch to another model, and the prompt behaves differently,
- add a new case, and a tweak that fixed it breaks an old one,
- or need to explain to a teammate why the prompt says what it says.

Hand-tuning is slow, and it isn't systematic. [DSPy](https://dspy.ai) treats this as an **optimization problem**: you describe the task and a way to score it, and a program searches for prompts (and examples) that score well.

> DSPy's API has changed over time. Older tutorials use calls such as `dspy.OpenAI(...)` and `dspy.settings.configure(...)`; the current docs use `dspy.LM(...)` and `dspy.configure(...)`, as below. Pin your version and check the docs.

### The core ideas

1. **Signatures** describe *what* the step does: inputs and outputs, not wording.
2. **Modules** describe *how*: `dspy.Predict`, `dspy.ChainOfThought`, `dspy.ReAct`, or your own composition of them.
3. **A metric** defines what "good" means, as code.
4. **Optimizers** (older docs call them teleprompters) search for better prompts and demonstrations, given your data and metric.

### Setup and a signature

```python
import dspy

lm = dspy.LM("openai/<your-small-model>", api_key="YOUR_API_KEY")  # "provider/model"
dspy.configure(lm=lm)
```

A signature can be a string:

```python
qa = dspy.Predict("question -> answer")
print(qa(question="What is 2+2?").answer)
```

or a class, which lets you add a description and types:

```python
from typing import Literal

class ClassifyEmail(dspy.Signature):
    """Classify an email as spam or not_spam."""
    subject: str = dspy.InputField()
    body: str = dspy.InputField()
    label: Literal["spam", "not_spam"] = dspy.OutputField()
```

Modules then wrap the signature with a strategy. `dspy.ChainOfThought(ClassifyEmail)` is Technique 1 from Part 3, applied by changing one word. Swapping strategies without rewriting prompt text is a big part of DSPy's appeal.

### A complete example: email classifier

```python
# 1. Data. Mark which fields are inputs.
examples = [
    dspy.Example(subject="Limited time offer!", body="Buy now for 50% off", label="spam"),
    dspy.Example(subject="Meeting tomorrow at 2pm", body="Please confirm", label="not_spam"),
    # ... many more real, labeled examples
]
examples = [e.with_inputs("subject", "body") for e in examples]

trainset = examples[:50]
devset   = examples[50:80]      # tune against this
testset  = examples[80:]        # touch only at the very end

# 2. Metric: what "good" means.
def metric(example, pred, trace=None):
    return example.label == pred.label

# 3. Program and a baseline score BEFORE optimizing.
classifier = dspy.ChainOfThought(ClassifyEmail)
evaluate = dspy.Evaluate(devset=devset, metric=metric, num_threads=8, display_progress=True)
evaluate(classifier)

# 4. Optimize.
optimizer = dspy.BootstrapFewShot(
    metric=metric,
    teacher_settings=dict(lm=dspy.LM("openai/<your-larger-model>")),  # optional stronger teacher
)
optimized = optimizer.compile(classifier, trainset=trainset)

# 5. Score again, on data the optimizer did not train on.
evaluate(optimized)

# 6. Save and load.
optimized.save("email_classifier.json")
# later:
clf = dspy.ChainOfThought(ClassifyEmail)
clf.load("email_classifier.json")
print(clf(subject="You won a prize", body="Click here").label)
```

Notice what you wrote: the task, the data, the metric. You didn't write the prompt wording. DSPy generated it, and may have selected few-shot demonstrations by running the program on your training data and keeping the runs that passed the metric. Whether the score actually improves is something you find out from step 5, not something to assume.

### The optimizers

| Optimizer | What it does | Reach for it when |
| :-------- | :----------- | :---------------- |
| `LabeledFewShot` | Attaches labeled examples as demos. No search. | You want an honest baseline. Try it first |
| `BootstrapFewShot` | Runs the program (or a teacher) on training data and keeps the passing runs as demos | You have a reliable metric and want a safe first optimization |
| `MIPROv2` | Searches instructions and demos together (Bayesian optimization) | Wording and examples both matter; you have enough data and budget |
| `GEPA` | Evolves instructions using a score plus **natural-language feedback** from your metric | You can explain *why* an output was wrong, not just that it was |

GEPA's metric returns a score plus text feedback that a stronger "reflection" model reads when rewriting the prompt:

```python
def metric_with_feedback(example, pred, trace=None, pred_name=None, pred_trace=None):
    correct = example.label == pred.label
    feedback = "Correct." if correct else (
        f"Wrong: expected {example.label}, got {pred.label}. Subject: {example.subject!r}"
    )
    return dspy.Prediction(score=float(correct), feedback=feedback)
```

Better feedback means better prompt edits, which is the same lesson as Part 3's self-critique: **reflection works when it has something concrete to check against.**

### A multi-step program

Modules compose. A minimal retrieve-then-answer program:

```python
class RAG(dspy.Module):
    def __init__(self):
        super().__init__()
        self.answer = dspy.ChainOfThought("context, question -> answer")

    def forward(self, question):
        passages = search(question, k=3)      # your own retriever
        return self.answer(context=passages, question=question)
```

Optimizing a multi-step program tunes the prompt of each step against one end-to-end metric. That's hard to do by hand.

### Limits (be honest about these)

1. **You need data and a metric.** Without a labeled set and a scoring function, there's nothing to optimize. Writing a good metric is often the hard part, and a bad metric gets optimized *very* well.
2. **Overfitting.** The optimizer can find prompts that score well on your training set and fail on new inputs. That's why the example keeps separate dev and test sets. Never report a score on data the optimizer saw.
3. **Opaque prompts.** The generated prompt can be long and strange. You can read it, but you didn't design it, and you'll want to re-optimize when the model changes.
4. **It works best on well-defined tasks** (classification, extraction, QA). Open-ended creative work is hard to score.
5. **The library moves fast.** Pin versions and re-check the docs.

### When to use it

- **Use DSPy** when you have a repeatable task in production, labeled data, a measurable goal, and several chained LLM calls.
- **Stick with hand-written prompts** for one-offs, quick prototypes, tasks with no data, and anything you can't score.


## Part 4 Summary

**Cost**

1. Measure where tokens go.
2. Lay out prompts static-first so provider caching can work.
3. Trim prompts and outputs before reaching for tools.
4. Cache responses carefully (keys, staleness, users).
5. Cascade or route to cheaper models, with an `accept` check you trust.
6. Fine-tune a smaller model only for stable, high-volume tasks.

**Automation**

1. Define the task, data, and metric, then let an optimizer search.
2. Always score a baseline first and keep a held-out test set.
3. Re-optimize when the model changes.

```
Starting a new LLM feature?
├─ One-off or low volume
│    └─ Hand-written prompt; static-first layout; trim it
└─ Production, repeated task
     ├─ Build an evaluation set first (Part 5)
     ├─ Static-first layout + provider prompt caching
     ├─ Trim prompt and output; add response caching where traffic repeats
     ├─ Add a cascade if a cheap model clears most requests
     ├─ Try DSPy if you have data, a metric, and chained calls
     └─ Consider fine-tuning only when volume and stability justify it
```

## What's Next

Everything in this post depended on one thing: a way to tell whether a prompt is actually good. In Part 5 we build that: how to write a test set, how to score outputs when "correct" isn't exact, how to use a model as a judge without fooling yourself, how to compare models when a new one ships, and how to monitor a prompt after it's live.
