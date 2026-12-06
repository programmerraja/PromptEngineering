# Notes for Part 5 (Evaluation) and Part 6 (Context, Harness, Experience)

Raw notes only, mostly in your own words. Nothing here is written up yet.

## Part 5: Evaluation (from your earlier notes)

How to write prompts for production practice and test in a scalable way

- Categorize the prompt use: single turn or multi turn (conversation). We will subcategorize based on use case, but for simplicity use single turn and multi turn and see how to write prompts for both.
- How to write, test, and scale a single-turn prompt
- How to write, test, and scale a multi-turn prompt
- How to debug the prompt
- Evaluation: how to define and test for "good" output beyond just looking correct. Automatic.
- Live monitoring

How to choose a model

- Have a golden data set and test with all models and see how they do, before choosing on technical specs like context window, temperature, etc.
- Use https://lmarena.ai/ to find models
- Have a set of prompts to test the model when a new model comes out, to find out whether it's suitable. Have a dataset to test.
- Added feature in prompt eval to add custom API and key, etc.

Papers and reading

- A Systematic Survey of Automatic Prompt Optimization Techniques: ~100+ distinct APO techniques, most fall into five categories: foundation-model-based optimization (LLMs as optimizers), evolutionary algorithms, gradient-based methods, reinforcement learning, and bandit-based approaches.
- https://www.anthropic.com/research/assistant-axis
- https://www.linkedin.com/pulse/mastering-advanced-prompting-techniques-large-language-watkins-lik9e/

Ideas

- Make the blog interactive: let the user explore on their own.

## Part 6: Context, Harness, Experience (your three points)

- Mistakes people make when writing prompts using AI, the common ones
- How context is important for a prompt (README note: "context is important for writing prompt")
- Prompt alone is not enough, the harness also matters
- "I have others also but not able to think of now"

### Questions still open (from our chat)

1. Top 3-5 mistakes you've seen: what they wrote, what happened, what fixed it.
2. One case where the same question gave a different answer because of context.
3. What "harness" means to you, which part mattered most, and a same-model / different-harness example.
4. Which models and tools you use now; did your habits change with thinking models?
5. Which Part 1-2 claims you'd now phrase differently (for example "LLMs don't think")?
6. Do step-by-step, XML tags, and few-shot still help on current models? Have you measured?
7. The eval dataset: size, task, scoring method. Is the prompt-eval tool built?
8. Which Part 3 techniques have you actually used and measured?
9. Have you hit real cost problems?
10. Long conversations degrading: how did you handle it?
11. Who is the reader?
12. The one thing a reader should remember after the series.

### Other notes kept from `howto.md` (blogging tips)

1. Get to the point. Answer fast: is this for someone like me, and what will I gain?
2. Think one degree bigger: broaden the audience where possible.
3. Plan the route to your readers: where does the audience hang out (HN, Reddit, niche forums)?
4. Show more pictures: images, graphs, diagrams.
5. Accommodate skimmers: headings, bullets, images.
