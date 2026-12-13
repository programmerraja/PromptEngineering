import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { marked } = require("/tmp/book-tools/node_modules/marked");

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const BLOG_DIR = path.join(ROOT, "blog");
const OUT_DIR = path.join(ROOT, "book");
const ASSETS_DIR = path.join(ROOT, "assets");

const CHAPTERS = [
  {
    num: 1,
    file: "part-1.md",
    title: "The Foundation: How LLMs Really Work",
    summary: "Tokenization, embeddings, and the probability engine behind the curtain.",
  },
  {
    num: 2,
    file: "part-2.md",
    title: "The Art & Science of Prompting",
    summary: "How word choice, structure, and model personality steer next-token probabilities.",
  },
  {
    num: 3,
    file: "part-3.md",
    title: "Prompting Techniques",
    summary: "CoT, Chain of Draft, self-critique, ReAct, Tree of Thoughts, and when each one helps.",
  },
  {
    num: 4,
    file: "part-4.md",
    title: "Cost and Automation",
    summary: "Caching, cascades, compression, and automating prompt optimization with DSPy.",
  },
  {
    num: 5,
    file: "part-5.md",
    title: "Evaluation",
    summary: "Golden sets, scoring, LLM-as-judge, and how to know whether a prompt change worked.",
  },
  {
    num: 6,
    file: "part-6.md",
    title: "Context, Harness, and Experience",
    summary: "Why the prompt alone is not enough, which layer owns each fix, and how to use AI to write prompts well.",
  },
];

marked.setOptions({
  gfm: true,
  breaks: false,
});

function cleanMarkdown(raw) {
  // Strip YAML frontmatter
  let md = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "");
  // Strip HTML comments (including TODOs and draft notes)
  md = md.replace(/<!--[\s\S]*?-->/g, "");
  // Fix broken image path (assets -> assets) using file:// URL
  const assistantAxisPath = `file://${path.join(ASSETS_DIR, "assistant-axis.png")}`;
  md = md.replace(/\(\.\.\/assets\/assistant-axis\.png\)/g, `(${assistantAxisPath})`);
  // Resolve ../assets/diagrams/*.svg to file:// URLs for Chrome PDF rendering
  const diagramsDir = `file://${path.join(ROOT, "assets", "diagrams")}`;
  md = md.replace(/\(\.\.\/assets\/diagrams\/([^)]+)\)/g, `(${diagramsDir}/$1)`);
  // Rewrite internal chapter links
  for (let i = 1; i <= 6; i++) {
    md = md.replaceAll(`](./part-${i}.md)`, `](#chapter-${i})`);
  }
  // Rewrite repo-relative skill link and placeholder Voice AI guide link
  md = md.replaceAll(
    "](../skills/voice-agent-prompt/)",
    "](https://github.com/programmerraja/PromptEngineering/tree/main/skills/voice-agent-prompt)"
  );
  md = md.replaceAll(
    "[Voice AI guide](#)",
    "[Voice AI guide](https://programmerraja.is-a.dev/post/2025/2025-Voice-AI-Guide-How-to-Make-Your-Own-Real-Time-Voice-Agent-(Part-1))"
  );
  // Strip blog-only sign-offs
  md = md.replace(/^\s*Stay tuned\.?\s*$/gm, "");
  // Collapse excessive blank lines
  md = md.replace(/\n{3,}/g, "\n\n").trim();
  return md;
}

function renderChapter(ch) {
  const raw = fs.readFileSync(path.join(BLOG_DIR, ch.file), "utf8");
  const md = cleanMarkdown(raw);
  let html = marked.parse(md);

  // Wrap standalone images in <figure> with caption
  html = html.replace(
    /<p><img src="([^"]+)" alt="([^"]*)"(?:\s*\/)?>\s*<\/p>/g,
    (_, src, alt) => {
      const caption = alt === "assistant-axis"
        ? "Figure 2.1 — Persona positioning along the assistant axis."
        : alt;
      return `<figure><img src="${src}" alt="${alt}" /><figcaption>${caption}</figcaption></figure>`;
    }
  );

  // Prevent orphaned standalone bold labels (e.g. <p><strong>Why this matters:</strong></p>)
  // and lead-in paragraphs ending with ":" right before lists, code, tables, or blockquotes
  html = html.replace(
    /<p>(<strong>[^<]+<\/strong>)<\/p>/g,
    '<p class="keep-with-next">$1</p>'
  );
  html = html.replace(
    /<p>([^<]{1,180}:(?:<\/strong>)?)<\/p>(\s*<(?:ul|ol|pre|table|blockquote))/g,
    '<p class="keep-with-next">$1</p>$2'
  );

  const numStr = String(ch.num).padStart(2, "0");
  return `
  <section class="chapter" id="chapter-${ch.num}">
    <header class="chapter-header">
      <div class="chapter-label">Chapter ${numStr}</div>
      <div class="chapter-rule"></div>
      <h1 class="chapter-title">${ch.title}</h1>
      <p class="chapter-lead">${ch.summary}</p>
    </header>
    <div class="chapter-body">
      ${html}
    </div>
  </section>`;
}

const tocItems = CHAPTERS.map(
  (ch) => `
    <li class="toc-item">
      <a href="#chapter-${ch.num}">
        <span class="toc-num">${String(ch.num).padStart(2, "0")}</span>
        <span class="toc-text">
          <span class="toc-title">${ch.title}</span>
          <span class="toc-desc">${ch.summary}</span>
        </span>
      </a>
    </li>`
).join("\n");

const chaptersHtml = CHAPTERS.map(renderChapter).join("\n");

const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Prompt Engineering From First Principles — K. Boopathi</title>
  <style>
    /* 6 x 9 in trade book format */
    @page {
      size: 6in 9in;
      margin: 0.62in 0.56in 0.65in 0.56in;
      @top-center {
        content: "PROMPT ENGINEERING FROM FIRST PRINCIPLES";
        font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif;
        font-size: 7pt;
        letter-spacing: 0.12em;
        color: #94A3B8;
      }
      @bottom-center {
        content: counter(page);
        font-family: "Charter", "Iowan Old Style", Georgia, serif;
        font-size: 9pt;
        color: #64748B;
      }
    }

    @page cover {
      size: 6in 9in;
      margin: 0;
      @top-center { content: none; }
      @bottom-center { content: none; }
    }

    @page :first {
      margin: 0;
      @top-center { content: none; }
      @bottom-center { content: none; }
    }

    @page frontmatter {
      @top-center { content: none; }
      @bottom-center { content: none; }
    }

    * {
      box-sizing: border-box;
    }

    html, body {
      margin: 0;
      padding: 0;
      color: #1E293B;
      font-family: "Charter", "Iowan Old Style", "Palatino Linotype", Georgia, serif;
      font-size: 10pt;
      line-height: 1.56;
      -webkit-font-smoothing: antialiased;
    }

    /* ================= COVER PAGE ================= */
    .cover {
      page: cover;
      width: 100%;
      height: 100vh;
      background: linear-gradient(160deg, #0B1324 0%, #131F38 55%, #0F172A 100%);
      color: #F8FAFC;
      padding: 0.85in 0.8in;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      page-break-after: always;
      position: relative;
      overflow: hidden;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    .cover-top {
      display: flex;
      flex-direction: column;
      gap: 14pt;
    }

    .cover-kicker {
      font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif;
      font-size: 7.5pt;
      font-weight: 600;
      letter-spacing: 0.24em;
      text-transform: uppercase;
      color: #D4A373;
    }

    .cover-rule {
      width: 44pt;
      height: 1.5pt;
      background: #D4A373;
    }

    .cover-title {
      font-family: "Charter", "Iowan Old Style", Georgia, serif;
      font-size: 31pt;
      font-weight: 700;
      line-height: 1.12;
      letter-spacing: -0.015em;
      margin: 8pt 0 0 0;
      color: #FFFFFF;
    }

    .cover-subtitle {
      font-family: "Charter", "Iowan Old Style", Georgia, serif;
      font-size: 13pt;
      font-style: italic;
      font-weight: 400;
      line-height: 1.4;
      color: #CBD5E1;
      margin: 8pt 0 0 0;
      max-width: 3.9in;
    }

    .cover-art {
      margin: 18pt 0;
    }

    .cover-bottom {
      border-top: 0.75pt solid rgba(148, 163, 184, 0.3);
      padding-top: 14pt;
      display: flex;
      justify-content: space-between;
      align-items: baseline;
    }

    .cover-author {
      font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif;
      font-size: 11pt;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #F8FAFC;
    }

    .cover-edition {
      font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif;
      font-size: 7.5pt;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #94A3B8;
    }

    /* ================= FRONTMATTER ================= */
    .front-page {
      page: frontmatter;
      page-break-after: always;
      min-height: 7.2in;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    .title-block {
      margin-top: 1.2in;
    }

    .title-block h1 {
      font-size: 22pt;
      line-height: 1.18;
      margin: 0 0 8pt 0;
      color: #0F172A;
    }

    .title-block .subtitle {
      font-size: 12pt;
      font-style: italic;
      color: #475569;
      margin: 0 0 24pt 0;
    }

    .title-block .author {
      font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif;
      font-size: 9.5pt;
      font-weight: 600;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: #0F172A;
    }

    .colophon {
      font-size: 8.2pt;
      line-height: 1.55;
      color: #64748B;
      border-top: 0.5pt solid #CBD5E1;
      padding-top: 12pt;
    }

    .colophon p {
      margin: 0 0 6pt 0;
    }

    /* ================= TOC ================= */
    .toc-page {
      page: frontmatter;
      page-break-after: always;
    }

    .toc-heading {
      font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif;
      font-size: 8pt;
      font-weight: 600;
      letter-spacing: 0.2em;
      text-transform: uppercase;
      color: #B07D4F;
      margin: 0 0 6pt 0;
    }

    .toc-title-main {
      font-size: 20pt;
      margin: 0 0 20pt 0;
      color: #0F172A;
      border-bottom: 1pt solid #0F172A;
      padding-bottom: 8pt;
    }

    .toc-list {
      list-style: none;
      margin: 0;
      padding: 0;
    }

    .toc-item {
      margin: 0 0 14pt 0;
      padding-bottom: 12pt;
      border-bottom: 0.5pt solid #E2E8F0;
    }

    .toc-item:last-child {
      border-bottom: none;
    }

    .toc-item a {
      text-decoration: none;
      color: inherit;
      display: flex;
      gap: 14pt;
      align-items: baseline;
    }

    .toc-num {
      font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif;
      font-size: 9pt;
      font-weight: 700;
      color: #B07D4F;
      min-width: 20pt;
    }

    .toc-text {
      display: flex;
      flex-direction: column;
      gap: 2pt;
    }

    .toc-title {
      font-size: 11.5pt;
      font-weight: 700;
      color: #0F172A;
    }

    .toc-desc {
      font-size: 8.8pt;
      color: #475569;
      line-height: 1.4;
    }

    /* ================= CHAPTERS ================= */
    .chapter {
      page-break-before: always;
    }

    .chapter-header {
      margin-bottom: 22pt;
      padding-bottom: 14pt;
      border-bottom: 0.75pt solid #CBD5E1;
    }

    .chapter-label {
      font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif;
      font-size: 8pt;
      font-weight: 600;
      letter-spacing: 0.2em;
      text-transform: uppercase;
      color: #B07D4F;
      margin-bottom: 8pt;
    }

    .chapter-rule {
      width: 28pt;
      height: 1.5pt;
      background: #0F172A;
      margin-bottom: 10pt;
    }

    .chapter-title {
      font-size: 20pt;
      font-weight: 700;
      line-height: 1.18;
      letter-spacing: -0.01em;
      color: #0F172A;
      margin: 0 0 8pt 0;
    }

    .chapter-lead {
      font-size: 10.2pt;
      font-style: italic;
      color: #475569;
      margin: 0;
    }

    /* ================= TYPOGRAPHY ================= */
    .chapter-body h2 {
      font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif;
      font-size: 12.5pt;
      font-weight: 700;
      color: #0F172A;
      margin: 20pt 0 7pt 0;
      padding-bottom: 3pt;
      border-bottom: 0.5pt solid #E2E8F0;
      break-after: avoid;
      page-break-after: avoid;
    }

    .chapter-body h3 {
      font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif;
      font-size: 10.5pt;
      font-weight: 700;
      color: #1E293B;
      margin: 15pt 0 5pt 0;
      break-after: avoid;
      page-break-after: avoid;
    }

    .chapter-body h4 {
      font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif;
      font-size: 9.5pt;
      font-weight: 700;
      color: #334155;
      margin: 12pt 0 4pt 0;
      break-after: avoid;
      page-break-after: avoid;
    }

    .chapter-body p {
      margin: 0 0 8.5pt 0;
      text-align: left;
      orphans: 3;
      widows: 3;
    }

    .chapter-body p.keep-with-next {
      break-after: avoid;
      page-break-after: avoid;
      margin-bottom: 4pt;
    }

    .chapter-body ul, .chapter-body ol {
      margin: 0 0 9pt 0;
      padding-left: 16pt;
    }

    .chapter-body li {
      margin-bottom: 3.5pt;
    }

    .chapter-body a {
      color: #1D4ED8;
      text-decoration: none;
      border-bottom: 0.5pt solid rgba(29, 78, 216, 0.35);
    }

    .chapter-body hr {
      border: none;
      border-top: 0.5pt solid #CBD5E1;
      margin: 16pt 0;
    }

    .chapter-body blockquote {
      margin: 10pt 0 12pt 0;
      padding: 8pt 12pt;
      border-left: 2.5pt solid #B07D4F;
      background: #F8FAFC;
      color: #334155;
      font-style: italic;
      break-inside: avoid;
    }

    .chapter-body blockquote p:last-child {
      margin-bottom: 0;
    }

    /* ================= CODE ================= */
    .chapter-body code {
      font-family: "Menlo", "SF Mono", "JetBrains Mono", monospace;
      font-size: 8.2pt;
      background: #F1F5F9;
      color: #0F172A;
      padding: 1pt 3pt;
      border-radius: 2pt;
    }

    .chapter-body pre {
      margin: 9pt 0 11pt 0;
      padding: 9pt 11pt;
      background: #F8FAFC;
      border: 0.5pt solid #E2E8F0;
      border-left: 2.5pt solid #334155;
      border-radius: 2pt;
      overflow-x: hidden;
      white-space: pre-wrap;
      word-break: break-word;
      break-inside: avoid;
    }

    .chapter-body pre code {
      background: none;
      padding: 0;
      font-size: 7.6pt;
      line-height: 1.48;
      color: #0F172A;
    }

    /* ================= TABLES (BOOKTABS) ================= */
    .chapter-body table {
      width: 100%;
      border-collapse: collapse;
      margin: 10pt 0 13pt 0;
      font-size: 8.2pt;
      line-height: 1.4;
    }

    .chapter-body thead {
      display: table-header-group;
    }

    .chapter-body tr {
      break-inside: avoid;
    }

    .chapter-body th {
      font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif;
      font-size: 7.6pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #0F172A;
      text-align: left;
      padding: 5pt 6pt;
      border-top: 1.2pt solid #0F172A;
      border-bottom: 0.8pt solid #475569;
      background: #F8FAFC;
    }

    .chapter-body td {
      padding: 5pt 6pt;
      border-bottom: 0.5pt solid #E2E8F0;
      vertical-align: top;
      color: #1E293B;
    }

    .chapter-body tbody tr:last-child td {
      border-bottom: 1.2pt solid #0F172A;
    }

    /* ================= FIGURES ================= */
    figure {
      margin: 14pt 0;
      text-align: center;
      break-inside: avoid;
    }

    figure img {
      max-width: 100%;
      height: auto;
      border: 0.5pt solid #E2E8F0;
      border-radius: 2pt;
    }

    figcaption {
      font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif;
      font-size: 8pt;
      color: #64748B;
      margin-top: 5pt;
    }
    /* ================= ABOUT / BACKMATTER ================= */
    .backmatter {
      page-break-before: always;
    }

    .link-list {
      list-style: none;
      padding: 0;
      margin: 12pt 0 0 0;
    }

    .link-list li {
      margin-bottom: 8pt;
      padding-bottom: 8pt;
      border-bottom: 0.5pt solid #E2E8F0;
    }

    .link-list li:last-child {
      border-bottom: none;
    }

    .link-label {
      font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif;
      font-size: 7.8pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #64748B;
      display: block;
      margin-bottom: 2pt;
    }
  </style>
</head>
<body>

  <!-- COVER PAGE -->
  <section class="cover">
    <div class="cover-top">
      <div class="cover-kicker">First Principles Series</div>
      <div class="cover-rule"></div>
      <h1 class="cover-title">Prompt Engineering<br/>From First Principles</h1>
      <p class="cover-subtitle">The Mechanics They Don't Teach You</p>
    </div>

    <div class="cover-art">
      <svg viewBox="0 0 420 190" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Token stream to probability distribution diagram">
        <!-- Subtle grid lines -->
        <line x1="0" y1="30" x2="420" y2="30" stroke="#1E293B" stroke-width="0.8"/>
        <line x1="0" y1="95" x2="420" y2="95" stroke="#1E293B" stroke-width="0.8"/>
        <line x1="0" y1="160" x2="420" y2="160" stroke="#1E293B" stroke-width="0.8"/>

        <!-- Input tokens -->
        <rect x="6" y="76" width="54" height="24" rx="2" fill="none" stroke="#64748B" stroke-width="1"/>
        <text x="33" y="91" fill="#94A3B8" font-family="Menlo, monospace" font-size="8" text-anchor="middle">tokens</text>

        <rect x="70" y="76" width="58" height="24" rx="2" fill="none" stroke="#64748B" stroke-width="1"/>
        <text x="99" y="91" fill="#94A3B8" font-family="Menlo, monospace" font-size="8" text-anchor="middle">context</text>

        <rect x="138" y="76" width="58" height="24" rx="2" fill="none" stroke="#D4A373" stroke-width="1.2"/>
        <text x="167" y="91" fill="#D4A373" font-family="Menlo, monospace" font-size="8" text-anchor="middle">harness</text>

        <!-- Flow arrow -->
        <line x1="206" y1="88" x2="244" y2="88" stroke="#64748B" stroke-width="1" stroke-dasharray="3,3"/>
        <polygon points="244,85 250,88 244,91" fill="#64748B"/>

        <!-- Probability distribution bars -->
        <text x="266" y="32" fill="#64748B" font-family="Menlo, monospace" font-size="7.5" letter-spacing="1">P(next token | context)</text>

        <rect x="266" y="46" width="136" height="10" rx="1.5" fill="#D4A373"/>
        <rect x="266" y="64" width="92" height="10" rx="1.5" fill="#64748B" opacity="0.85"/>
        <rect x="266" y="82" width="58" height="10" rx="1.5" fill="#475569" opacity="0.8"/>
        <rect x="266" y="100" width="34" height="10" rx="1.5" fill="#334155"/>
        <rect x="266" y="118" width="18" height="10" rx="1.5" fill="#1E293B"/>

        <!-- Caption ticks -->
        <text x="6" y="176" fill="#64748B" font-family="-apple-system, sans-serif" font-size="7.5" letter-spacing="1.4">TOKENS · TECHNIQUES · COST · EVALUATION · HARNESS</text>
      </svg>
    </div>

    <div class="cover-bottom">
      <div class="cover-author">K. Boopathi</div>
      <div class="cover-edition">First Edition · 2026</div>
    </div>
  </section>

  <!-- TITLE & COPYRIGHT PAGE -->
  <section class="front-page">
    <div class="title-block">
      <h1>Prompt Engineering From First Principles</h1>
      <p class="subtitle">The Mechanics They Don't Teach You</p>
      <div class="author">K. Boopathi</div>
    </div>
    <div class="colophon">
      <p><strong>First Edition, 2026</strong></p>
      <p>Copyright &copy; 2026 K. Boopathi. All rights reserved.</p>
      <p>Source code, prompts, and the voice-agent prompt skill from this book are available at <code>github.com/programmerraja/PromptEngineering</code>.</p>
    </div>
  </section>

  <!-- TABLE OF CONTENTS -->
  <section class="toc-page">
    <div class="toc-heading">Contents</div>
    <h1 class="toc-title-main">Table of Contents</h1>
    <ol class="toc-list">
      ${tocItems}
      <li class="toc-item">
        <a href="#about-author">
          <span class="toc-num">&mdash;</span>
          <span class="toc-text">
            <span class="toc-title">About Me &amp; Resources</span>
            <span class="toc-desc">Bio, portfolio, source repository, and the voice-agent prompt skill.</span>
          </span>
        </a>
      </li>
    </ol>
  </section>

  <!-- CHAPTERS -->
  ${chaptersHtml}

  <!-- ABOUT THE AUTHOR & RESOURCES -->
  <section class="backmatter" id="about-author">
    <header class="chapter-header">
      <div class="chapter-label">Back Matter</div>
      <div class="chapter-rule"></div>
      <h1 class="chapter-title">About Me</h1>
      <p class="chapter-lead">Building real-time voice agents, LLM systems, and production AI infrastructure.</p>
    </header>
    <div class="chapter-body">
      <p>Hi, I'm <strong>K. Boopathi</strong> (<code>programmerraja</code> online). I'm an AI and voice-agent engineer working on turning language models into systems that actually hold up in production &mdash; real-time voice pipelines, prompt and harness engineering, evaluation loops, and latency/cost tuning.</p>
      <p>I wrote this book because most prompt engineering content stops at template lists. Everything in these chapters comes from first principles and real production measurements. If something here helped you &mdash; or if you want to share what broke in your own setup &mdash; reach out or open an issue on GitHub.</p>

      <h2>Links &amp; Resources</h2>
      <ul class="link-list">
        <li>
          <span class="link-label">Portfolio &amp; Blog</span>
          <a href="https://programmerraja.is-a.dev">https://programmerraja.is-a.dev</a>
        </li>
        <li>
          <span class="link-label">GitHub Profile</span>
          <a href="https://github.com/programmerraja">https://github.com/programmerraja</a>
        </li>
        <li>
          <span class="link-label">Book Source Repository</span>
          <a href="https://github.com/programmerraja/PromptEngineering">https://github.com/programmerraja/PromptEngineering</a>
        </li>
        <li>
          <span class="link-label">Voice Agent Prompt Skill</span>
          <a href="https://github.com/programmerraja/PromptEngineering/tree/main/skills/voice-agent-prompt">https://github.com/programmerraja/PromptEngineering/tree/main/skills/voice-agent-prompt</a>
        </li>
      </ul>
    </div>
  </section>

</body>
</html>`;

fs.mkdirSync(OUT_DIR, { recursive: true });
const outHtml = path.join(OUT_DIR, "book.html");
fs.writeFileSync(outHtml, fullHtml, "utf8");
console.log("Wrote", outHtml, `(${(fullHtml.length / 1024).toFixed(1)} KB)`);
