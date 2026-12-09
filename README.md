# Prompt Engineering From First Principles: The Mechanics They Don't Teach You

Welcome to my deep dive series on Prompt Engineering.

Most resources out there give you templates or "magic words." This series is different. We are going back to first principles to understand **how Large Language Models (LLMs) actually work**, why they fail, and how to rigorously engineer prompts rather than just guessing.

## The Series

This series is broken down into six parts:

- **[Part 1: The Foundation - How LLMs Really Work](./blog/part-1.md)**  
  _Understanding tokenization, embeddings, and the probability engine behind the curtain._

- **[Part 2: The Art & Science of Prompting](./blog/part-2.md)**  
  _How word choice, structure, and model personality shape the outputs. The butterfly effect of prompting._

- **[Part 3: Prompting Techniques](./blog/part-3.md)** _(draft)_  
  _CoT, Chain of Draft, self-critique, ReAct, Tree of Thoughts, re-reading, CO-STAR, few-shot, and more: the mechanism, the cost, and when each one helps._

- **[Part 4: Cost and Automation](./blog/part-4.md)** _(draft)_  
  _Making prompts cheaper (caching, cascades, compression) and automating prompt optimization with DSPy._

- **[Part 5: Evaluation](./blog/part-5.md)** _(draft)_  
  _Moving from "it looks good to me" to data-driven evaluation: test sets, scoring, LLM-as-judge, model selection, monitoring._

- **[Part 6: Context, Harness, and Experience](./blog/part-6.md)** _(draft)_  
  _Why the prompt alone is not enough: what the harness does, which layer owns each fix, and how to use AI to write prompts well (with a worked example)._

## About This Repo

This repository contains the source markdown files for the blog series.

- `blog/`: The posts.
- `draft/`: Notes and unfinished material for upcoming parts.
- `skills/voice-agent-prompt/`: An agent skill for writing, revising, and reviewing voice agent prompts. It investigates the runtime and the audience first (`runtime.md` and `audience.md`, which you approve), then writes and reviews the prompt, and improves it from production calls.

## Contributing / Feedback

If you spot an error in the technical explanations or have a suggestion for the upcoming parts, feel free to open an issue or PR.

---

_Author: Boopathi K_
