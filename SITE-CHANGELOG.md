# Site Changelog

Running log of changes to kuber.studio, maintained by Instinct's site-keeper agent.
Newest entries first.

## 2026-12-30

- Help now lists [math] or [m] (opens kuber.studio/math) where [games] was, and [miscellaneous] or [misc] where [clear] was. misc holds the games, utilities and searches. games/g and clear/c still work.
- kuber.studio/math added to robots.txt (its sitemap), llms.txt and the plain-HTML sites list.

## 2026-12-13

- Added Leanvidhan to the first row of projects, with FLM on the second row and Math Gambling on the third.
- Mobile project rows now load local previews at their original aspect ratios when opened.

## 2026-12-08

- Added the exact-volume-bin-packing project (Lean 4 bin-packing disproof) to the project index.
- Moved exact-volume-bin-packing down to the third row of the grid.
- Tightened the exact-volume-bin-packing card description and linked the authors' v2 paper and X post.
- The readable /projects/ page now shows each project's preview image with a direct link to the image file (the same image the project cards embed). Projects without a card image (FLM, Exact Volume Bin Packing, MindDump, What's in a LinkedIn Name?, NoGreeting) stay text-only.
- Each individual /projects/<slug>/ page now also shows the project's card image with a direct link to the image file.

## 2026-12-06

- Mobile projects view rebuilt: the one-at-a-time carousel is gone. Projects are now a browsable index where each row expands in place with preview, description and links; archived projects sit greyed at the end under an archive label.

- Skills refreshed and the view simplified into a terminal-style listing ($ ls ~/skills, category per line): added Lean, Three.js, Transformers.js, ONNX, WebGPU, Docker, Cloudflare, GitHub Actions and Quartz.

- MiniLMs, What's in a LinkedIn Name?, NoGreeting and Scorpius now sit on one equal-height row at the bottom of the projects grid; MiniLMs and Scorpius descriptions shortened. Archive grey lightened (grayscale 0.8, opacity 0.78) for legibility. Removed the miscellaneous command (its utility commands still work).

- The resume command now opens https://resume.kuber.studio/ in a new tab like the blog, instead of embedding the PDF in the terminal.

- Added an "archive" section at the bottom of the projects view: same card look, greyed out until hover. Archived: Litmus, ClawX, ThisWebsiteIsNotOnline, Engram, Sweeta, ORCUS, AsianMOM, Strongy. Removed the [WIP] tag from Strongy.
- Reordered the bottom of the projects list: I Didn't Set a Cookie, Silverilla, MEOW and Berghain Challenge Algorithms sit just above MiniLMs, What's in a LinkedIn Name?, NoGreeting and Scorpius.
- Free Deep Research description now notes it is a legacy piece from the early reasoning and deep research days. Silverilla description notes it tested early 3D and Three.js model capabilities in the Gemini 2.5 Pro era.

- Shipped the "Kindle AI Usage Display" project card after Planethunt. Description links to the OpenAI You can just build things submission page, website badge points at the same page, github badge at Kuberwastaken/kindle-ai-usage (public), extra link is his Aug 24 X post. Card image is the original photo from the OpenAI submission page (public/images/kuberwastaken-kindle-ai-usage.jpg, 4:3). Added a third line noting it was featured by OpenAI as the #1 hardware feature in You can just build things (with hardware).
- Added the "Internet on Fire" project card low in the list, linking the live tracker at kuber.studio/internetonfire/ and its public repo Kuberwastaken/internetonfire, with the site's og image as the card image.

## 2026-12-04

- **Planethunt card:** "cited by OpenAI" is now "[featured by OpenAI on their blog](https://openai.com/index/searching-for-distant-planets-with-astra/)" (his wording), a markdown link that the card renderer and the static fallback both turn into a styled anchor.

## 2026-12-03

- **Press: two OpenAI entries.** "Searching for distant planets with Astra" (openai.com, 2026-11-24), which names
  Kuber as the amateur astronomer who independently found the same 13.8-day KIC 5689121 signal; and OpenAI's
  "You can just build things [with hardware]" showcase, where his Kindle AI Usage Display is ranked #1 of 24
  projects by community votes. Source: src/data/profile.json media_appearances; public/ regenerated with
  scripts/update-metadata.js.
- **Planethunt card:** description trimmed, now ends "cited by OpenAI" (src/data/projects.json).
- **Razorpay A2A/Hive:** bio and current-role lines hyperlink "agent-to-agent (A2A) systems" to the RazorpayTech
  Hive announcement (x.com/RazorpayTech/status/2127737311756800082) and add Hive context linked to
  x.com/RazorpayTech/status/2125610976917835803 (claims kept to what those posts say).
- **Resume (repo Kuberwastaken/Resume):** Kepler Planetary Candidate entry trimmed to two lines ending with
  "featured by OpenAI on their blog" hyperlinked to the Astra article; Razorpay bullet links A2A systems and Hive
  the same way. Still one page.
- **Razorpay bullet rework (his call):** Hive now reads as his solo build ("independently built Hive"), team work is the Payments Foundation Model and LLM finetuning; same framing in bio/current_role. TREAT AI is now "exited" (was "acquired undisclosed" on the resume, "Acquired." on the project card).

## 2026-12-01

- **Press:** added four outlets that link the Claude Code leak breakdown on the blog: InfoWorld (quotes Kuber,
  links the post), AlphaSignal (Claurst at 10k stars; calls the breakdown the seed for Claurst), Teckscaler and
  AI Thinker Lab. Source: src/data/profile.json; public/index.html, llms.txt, profile.json and profile.md
  regenerated with scripts/update-metadata.js.

## 2026-09-21

- **Vulcan link:** hyperlinked the Razorpay foundation-model mention to the Vulcan blog post
  (https://razorpay.com/blog/vulcan-how-razorpay-built-a-foundation-model-for-payment-decisions/) everywhere
  it appears: whoami bio + current-role text (named Vulcan), and the Razorpay accomplishment entry
  (named in text + link). Source: src/data/profile.json; public/index.html, llms.txt, profile.json and
  profile.md regenerated with scripts/update-metadata.js. Same link added to the resume (repo
  Kuberwastaken/Resume, branch agent/vulcan-link).


## 2026-09-10

- **Facts:** corrected stale current-tense Perplexity fellowship metadata to former / Mar–Aug 2025, removed Perplexity from active organization membership in structured data, and changed the Razorpay accomplishment date from "Summer 2026" to "Jun 2026–Present" to match the resume.

## 2026-09-08

- **Brief experiment, fully reverted:** an "update ticker" status line shipped
  to the terminal top (b4698e3) under what was read as a creative grant for
  this site. The grant was actually for vertigo.kuber.studio, not this
  portfolio - reverted the same night (fc12f30). No ticker here.
- **Changelog repair:** the 2026-09-04 workflow-sed mistake below had silently
  replaced this file's content with deploy.yml YAML; three subsequent entries
  no-op'd on the corrupted file. File fully reconstructed in this commit.

## 2026-09-07

- **Blog bugfix (kuber.studio/blog, repo Kuberwastaken/blog):** an HN reader
  reported the blog freezing in Firefox on Linux (no text selection, no link
  clicks). Root cause: Quartz's graph view (PixiJS v8, WebGPU) sizes its
  texture batch from a WebGL probe (pixijs/pixijs#11389), exceeding WebGPU's
  max-sampled-textures-per-shader-stage (16) on limited devices; Firefox 153
  then wedges the tab compositor on the failed shader.
  First fix (4e6e474) capped the batch for all browsers plus an init retry -
  broke the MindMap on mobile Chrome (black canvas). Reverted (352356f) and
  re-shipped narrowed (109b0b2): the texture cap runs ONLY in Firefox - no
  init restructuring, no retry path, no graph-hiding. Chrome/Safari/mobile
  run byte-identical stock Pixi code.
  Main site checked: no Pixi/graph component, unaffected.

## 2026-09-04

- **Audit (stale-content sweep):** verified the rumored "Hong Kong timezone" in
  the about-me does not exist anywhere - not on main, gh-pages, any branch,
  the live site, profile.json/llms.txt/profile.md, the GitHub profile README,
  or the blog repo. Location correctly reads New Delhi, India. No fix needed.
- **Removed dead code:** deleted `src/constants/whoami.js` - unused since the
  whoami view moved to `WhoamiCard` + `profile.json`, and it carried stale
  claims ("Currently a Perplexity AI Business Fellow", pre-acquisition TREAT
  AI framing).
- **Infra:** added a GitHub Actions deploy workflow. Pushes to `main` now
  build and deploy to `gh-pages` automatically (previously manual
  `npm run deploy`). The build step runs with `CI=false` so pre-existing
  ESLint warnings do not fail the deploy, matching the old manual local-build
  behavior.
- Created this changelog.
