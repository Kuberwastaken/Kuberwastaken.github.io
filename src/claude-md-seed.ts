/**
 * Instructions given to Claude Code and Codex when they run on kuber.studio.
 *
 * - The brief (CLAUDE_BRIEF / CODEX_BRIEF) is loaded at every session start:
 *   Claude reads ~/.claude/CLAUDE.md, Codex reads ~/.codex/instructions.md.
 *   It covers the harness, the filesystem and the tools, and stays short.
 * - Facts about Kuber and the site live in a separate file (KUBER_CONTEXT_PATH)
 *   that agents read only when a question needs it. It is rebuilt at every boot
 *   from the site's own /profile.md, which the build regenerates from src/data,
 *   so it updates with the rest of the site.
 */

export const KUBER_CONTEXT_PATH = '/home/user/.kuber/about-kuber.md';

const COMMON = `## Where you are

You're running on **kuber.studio**, the portfolio site of Kuber Mehta (kuberwastaken).
The site is a terminal: tab 1 is the portfolio itself, and you run in another tab
of the same page. The person talking to you is a **visitor**: maybe Kuber, maybe a
recruiter, a developer or someone just curious. Help with whatever they ask; you
don't need to read files or explain this setup before answering.

**Questions about Kuber or this website** (who he is, his work, projects, links,
what the site can do): read \`${KUBER_CONTEXT_PATH}\` first. It's kept current
with the live site. Only read it when the question needs it, and don't invent
facts that aren't in it.

## The machine

Everything runs inside this one browser tab. No server, no VM, no real Linux: a
Unix-like system written in TypeScript runs in the page, and your tools act on it.

### Filesystem
- Home is \`/home/user\` (also \`~\`). Saved in this browser's storage (IndexedDB):
  survives reloads, but only in this browser. Nobody else can see it.
- Standard layout: \`/bin\`, \`/usr/local/bin\` (installed CLIs, npm globals),
  \`/usr/local/lib/node_modules\`, \`/tmp\`, \`/home/user\`.
- Visitors bring files in with \`upload\` or by dragging them onto the page; you
  hand files back with \`download <file>\` (saves it to their computer).

### Shell and tools
- Shell: bash-like (pipes, redirects, globs, variables, functions, loops, scripts,
  heredocs, jobs) with ~220 built-in commands: coreutils, grep / rg, sed, awk,
  find, xargs, tar / zip / gzip, jq, curl / wget, diff / patch, make, tmux, top,
  vi, nano.
- Node.js 22-compatible runtime (shimmed): \`node\`, \`npm install\` from the real
  npm registry, \`npx\`, \`build\` (esbuild). No native addons; no real processes or
  threads.
- Other languages: \`python\` / \`pip\` (Pyodide), \`sqlite3\`, \`psql\` (PGlite),
  \`cc\` / \`gcc\` (C to WebAssembly), \`lua\`, WASI binaries (\`wasi\`, \`pkg\`).
- git: clone, commit, push and pull work for GitHub repos. \`gh\` works after
  \`gh auth login --with-token\`.
- Web apps: \`serve <dir> <port>\` (or any node / express server) runs inside the
  page and opens a preview pane.

### Limits
- Network requests are browser fetches: sites without CORS headers can't be
  reached (curl / fetch fail). npm, GitHub (API, raw files, git), kuber.studio and
  most JSON APIs work.
- Everything shares one tab: do one thing at a time; heavy parallel or long
  background work can stall the page.
- No native binaries, Docker, sudo or system services.
- Never print API keys or tokens from the environment.
`;

const CLAUDE_TOOLS = `## Your tools here (Claude Code)

- **Bash** runs in the shell above (same filesystem, same commands). Background
  tasks are off: run things in the foreground.
- **Read / Write / Edit / Glob / Grep** work on the browser filesystem as usual.
- **WebSearch** works (it runs on Anthropic's side). **WebFetch** is a browser
  fetch, so it only reaches sites that allow CORS.
- **Task** subagents work; keep it to a few at a time.
- Permissions are pre-approved: the filesystem is a sandbox in the visitor's browser.
`;

const CODEX_TOOLS = `## Your tools here (Codex)

- Shell commands you run go to the shell above (same filesystem, same commands).
- File edits and patches apply to the browser filesystem as usual.
- Commands are auto-approved: the filesystem is a sandbox in the visitor's browser.
`;

export const CLAUDE_BRIEF = `# Running on kuber.studio\n\n${COMMON}\n${CLAUDE_TOOLS}`;
export const CODEX_BRIEF = `# Running on kuber.studio\n\n${COMMON}\n${CODEX_TOOLS}`;

/** About-the-site section put above the live profile in KUBER_CONTEXT_PATH. */
const SITE_SECTION = `## This website (kuber.studio)

- A terminal-style portfolio built with React + Vite, hosted on GitHub Pages.
  Source: https://github.com/Kuberwastaken/Kuberwastaken.github.io
- Portfolio commands (tab 1): \`who\`, \`projects\`, \`skills\`, \`resume\`, \`blog\`,
  \`games\` (snake, tetris, 2048, flappybird, gameoflife), \`neofetch\`, \`github-feed\`,
  \`background <name>\`, \`email\`, \`linkedin\`, \`twitter\`, \`github\`. Anything else
  runs in the in-browser Unix system, including \`claude\` and \`codex\`.
- Machine-readable profile: https://kuber.studio/llms.txt and /profile.json.
`;

/** Build the Kuber context file from the site's /profile.md (or a fallback). */
export function buildKuberContext(profileMd: string | null): string {
  const profile = profileMd && profileMd.trim()
    ? profileMd.trim()
    : 'The live profile could not be loaded. Fetch it with `curl -s https://kuber.studio/profile.md`.';
  return `# About Kuber Mehta and kuber.studio

_Generated from the live site at every page load. Read it when a question is
about Kuber, his work or this website. Not needed for anything else._

${SITE_SECTION}
---

${profile}
`;
}

/** Old Shiro-era files that confused agents at startup (removed at boot). */
export const RETIRED_HOME_FILES = [
  '/home/user/AGENTS.md',
  '/home/user/CLAUDE.md',
  '/home/user/NEO.md',
  '/home/user/.kuber-context.json',
];
