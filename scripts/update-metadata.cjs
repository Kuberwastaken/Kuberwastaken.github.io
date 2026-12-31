#!/usr/bin/env node

/**
 * Auto-update metadata files (llms.txt, profile.json) from source data
 * Run this script during build to keep metadata files in sync with project data
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

// Import data directly
const profileData = require('../src/data/profile.json');
const projectsData = require('../src/data/projects.json');

// Compute age from birthDate
function getAge(birthDateStr) {
  const birth = new Date(birthDateStr);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
  return age;
}

// Curated project tiers. Flagship is ordered by implementation complexity,
// ventures & tools by real-world traction. Everything else keeps its
// projects.json order in a "more projects" tier.
const FLAGSHIP_TITLES = ['Claurst', 'Autonomous Counterexample Discovery with Agentic Loops', 'Math Gambling', 'The macOS Driver HP Never Wrote', 'DOOMme', 'Backdooms', 'TREAT'];
const VENTURE_TITLES = ['PolyThink', 'MEOW', 'ClawX', 'Litmus', 'Reference', 'PicoGPT'];

function curateProjects(projects) {
  const byTitle = title => projects.find(p => p.title === title);
  const flagship = FLAGSHIP_TITLES.map(byTitle).filter(Boolean);
  const ventures = VENTURE_TITLES.map(byTitle).filter(Boolean);
  const curated = new Set([...FLAGSHIP_TITLES, ...VENTURE_TITLES]);
  const more = projects.filter(p => !curated.has(p.title));
  return { flagship, ventures, more };
}

// Helper functions (formerly in extract-projects.js)
function getTopProjects(projects, count = 10) {
  // Curated tiers first: flagship, then ventures & tools
  const priorityOrder = [...FLAGSHIP_TITLES, ...VENTURE_TITLES];

  const sortedProjects = [];

  // Add priority projects first
  priorityOrder.forEach(title => {
    const project = projects.find(p => p.title === title);
    if (project) {
      sortedProjects.push(project);
    }
  });

  // Add remaining projects
  projects.forEach(project => {
    if (!priorityOrder.includes(project.title)) {
      sortedProjects.push(project);
    }
  });

  return sortedProjects.slice(0, count);
}

function formatProjectForLlmsTxt(project) {
  let formatted = `- ${project.title}`;

  if (project.description) {
    // Strip HTML tags if any (though description in JSON is mostly text)
    const cleanDesc = project.description.replace(/<[^>]*>/g, '');
    formatted += ` — ${cleanDesc}`;
  }

  if (project.llm_context) {
    formatted += `\n  - Count clarity: ${project.llm_context}`;
  }

  const links = [];
  if (project.research) links.push(`${project.research.label}: ${project.research.url}`);
  if (project.website) links.push(`Site: ${project.website}`);
  if (project.github) links.push(`GitHub: ${project.github}`);

  // Handle extra links
  if (project.extra) {
    const extras = Array.isArray(project.extra) ? project.extra : [project.extra];
    extras.forEach(extra => {
      if (!extra) return;
      const url = typeof extra === 'string' ? extra : (extra.href || extra.url);
      if (!url) return;

      if (url.includes('news.ycombinator.com')) {
        links.push(`HN: ${url}`);
      } else if (url.includes('x.com')) {
        links.push(`X: ${url}`);
      } else if (url.includes('linkedin.com')) {
        links.push(`LinkedIn: ${url}`);
      }
    });
  }

  if (links.length > 0) {
    formatted += '\n  - ' + links.join('\n  - ');
  }

  return formatted;
}

function formatProjectForProfileJson(project) {
  const formatted = {
    name: project.title,
    status: "Active"
  };

  if (project.description) {
    formatted.description = project.description;
  }

  if (project.llm_context) {
    formatted.llm_context = project.llm_context;
  }

  if (project.website) {
    formatted.url = project.website;
  }

  if (project.github) {
    formatted.github = project.github;
  }

  // Infer technologies based on project name/description
  const technologies = [];
  const desc = (project.description || '').toLowerCase();
  const title = project.title.toLowerCase();

  if (desc.includes('ai') || desc.includes('llm') || desc.includes('machine learning')) {
    technologies.push('AI/ML');
  }
  if (desc.includes('react') || desc.includes('javascript') || desc.includes('web')) {
    technologies.push('Web Development');
  }
  if (desc.includes('python')) {
    technologies.push('Python');
  }
  if (desc.includes('computer vision') || desc.includes('image')) {
    technologies.push('Computer Vision');
  }

  // Project-specific technologies
  if (title.includes('sweeta')) {
    technologies.push('LaMA', 'Computer Vision', 'Python');
  } else if (title.includes('polythink')) {
    technologies.push('Multi-agent AI', 'LLMs');
  } else if (title.includes('backdooms')) {
    technologies.push('Game Development', 'QR Code', 'JavaScript');
  }

  if (technologies.length > 0) {
    formatted.technologies = [...new Set(technologies)]; // Remove duplicates
  }

  return formatted;
}

// Convert HTML links to Markdown and strip other tags
function formatHtmlToMarkdown(html) {
  if (!html) return '';

  // Preserve intentional line breaks from the site copy.
  let markdown = html.replace(/<br\s*\/?>/gi, '\n');

  // Replace <a href="...">text</a> with [text](url)
  markdown = markdown.replace(/<a\s+(?:[^>]*?\s+)?href="([^"]*)"[^>]*>(.*?)<\/a>/gi, '[$2]($1)');

  // Replace <span ...>text</span> with just text (for command links)
  markdown = markdown.replace(/<span[^>]*>(.*?)<\/span>/gi, '$1');

  // Strip any remaining HTML tags
  markdown = markdown.replace(/<[^>]*>/g, '');

  return markdown;
}

// Heading that delimits the generated blog archive inside llms.txt, so a failed
// RSS fetch can fall back to the previously published list.
const BLOG_INDEX_HEADING = 'All posts, newest first within each section:';

function previousBlogIndex() {
  try {
    const existing = fs.readFileSync(path.join(__dirname, '../public/llms.txt'), 'utf8');
    const start = existing.indexOf(BLOG_INDEX_HEADING);
    if (start === -1) return null;
    const body = existing.slice(start + BLOG_INDEX_HEADING.length);
    const end = body.indexOf('\n---');
    return (end === -1 ? body : body.slice(0, end)).trim() || null;
  } catch {
    return null;
  }
}

function decodeEntities(str) {
  return str
    .replace(/&#039;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

// Sections the blog keeps out of its own published index — hidden from its
// explorer and disallowed in its robots.txt, but still present in the RSS feed.
// Mirrors `excludeFolders` in the blog's llms.txt emitter; keep the two in sync.
const EXCLUDED_BLOG_SECTIONS = ['BITS'];

// Posts live at /blog/<Section>/.../<Title>, so the first folder is the section.
// Note the nesting is not always one level deep — BITS material sits several
// folders down, which is why this walks the path rather than matching two segments.
function blogSection(link) {
  const match = link.match(/\/blog\/(.+)$/);
  if (!match) return 'Other';
  const parts = match[1].split('/').filter(Boolean);
  if (parts.length === 0) return 'Other';
  const top = decodeURIComponent(parts[0]);
  if (EXCLUDED_BLOG_SECTIONS.includes(top)) return top;
  // A single segment is a root-level page rather than a sectioned post.
  return parts.length > 1 ? top : 'Other';
}

function prettySection(section) {
  return section.replace(/-/g, ' ');
}

/**
 * Render the blog archive grouped by section.
 *
 * Previously this listed the 7 most recent posts as a flat list, which meant an
 * LLM reading llms.txt saw a fraction of the archive and no indication the rest
 * existed — the blog was effectively invisible to anything that trusted this file
 * to be complete.
 */
function renderBlogIndex(posts) {
  const bySection = new Map();
  for (const post of posts) {
    const bucket = bySection.get(post.section) || [];
    bucket.push(post);
    bySection.set(post.section, bucket);
  }

  const sections = [...bySection.keys()].sort((a, b) => a.localeCompare(b));
  return sections.map(section => {
    const entries = bySection.get(section).map(post => {
      const day = post.date ? post.date.toISOString().slice(0, 10) : null;
      const notes = [day, post.description].filter(Boolean).join(' — ');
      return `- [${post.title}](${post.link})${notes ? `: ${notes}` : ''}`;
    }).join('\n');
    return `### ${prettySection(section)}\n\n${entries}`;
  }).join('\n\n');
}

async function fetchBlogPosts() {
  return new Promise((resolve) => {
    const url = 'https://kuber.studio/blog/index.xml';
    https.get(url, { headers: { 'User-Agent': 'OpenAI File Downloader, XaiImageApiFetch/1.0' } }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          // Extract all <item> blocks
          const itemRegex = /<item[^>]*>([\s\S]*?)<\/item>/gi;
          const titleRegex = /<title><!\[CDATA\[([^\]]+)\]\]><\/title>|<title>([^<]+)<\/title>/i;
          const linkRegex = /<link>([^<]+)<\/link>/i;
          const pubDateRegex = /<pubDate>([^<]+)<\/pubDate>/i;
          const descRegex = /<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>|<description>([\s\S]*?)<\/description>/i;
          const categoryRegex = /<category>([^<]+)<\/category>/gi;

          // Channel-level titles to skip (the feed's own title entry)
          const SKIP_TITLES = ['ᨒ MindDump', 'MindDump'];

          const posts = [];
          let match;
          while ((match = itemRegex.exec(data)) !== null) {
            const block = match[1];
            const titleMatch = titleRegex.exec(block);
            const linkMatch = linkRegex.exec(block);
            if (!titleMatch || !linkMatch) continue;
            const title = decodeEntities((titleMatch[1] || titleMatch[2] || '').trim());
            const link = linkMatch[1].trim();
            if (SKIP_TITLES.some(s => title.includes(s))) continue;

            const section = blogSection(link);
            if (EXCLUDED_BLOG_SECTIONS.includes(section)) continue;

            const pubDateMatch = pubDateRegex.exec(block);
            const descMatch = descRegex.exec(block);
            const categories = [];
            let catMatch;
            categoryRegex.lastIndex = 0;
            while ((catMatch = categoryRegex.exec(block)) !== null) {
              categories.push(decodeEntities(catMatch[1].trim()));
            }

            const parsedDate = pubDateMatch ? new Date(pubDateMatch[1].trim()) : null;
            posts.push({
              title,
              link,
              date: parsedDate && !isNaN(parsedDate.getTime()) ? parsedDate : null,
              description: descMatch
                ? decodeEntities((descMatch[1] || descMatch[2] || ''))
                    .replace(/<[^>]*>/g, '')
                    .replace(/\s+/g, ' ')
                    .trim()
                : '',
              tags: categories,
              section,
            });
          }

          // Newest first. Every post is returned — an LLM that reads this file
          // should see the whole archive, not a sample of it.
          posts.sort((a, b) => (b.date ? b.date.getTime() : 0) - (a.date ? a.date.getTime() : 0));
          resolve(posts);
        } catch (e) {
          console.warn('⚠️  Could not parse blog RSS:', e.message);
          resolve([]);
        }
      });
    }).on('error', (e) => {
      console.warn('⚠️  Could not fetch blog RSS:', e.message);
      resolve([]);
    });
  });
}

async function updateLlmsTxt(blogPostsArg) {
  const currentDate = new Date().toISOString().split('T')[0];
  const age = getAge(profileData.birthDate);

  // Fetch the blog archive from RSS (or reuse an already-fetched list)
  const blogPosts = blogPostsArg || await fetchBlogPosts();
  // A failed fetch must not silently delete the archive from llms.txt — reuse
  // whatever was published last time instead of shipping a placeholder.
  const blogPostsText = blogPosts.length > 0
    ? renderBlogIndex(blogPosts)
    : (previousBlogIndex() || '- (Post index unavailable at build time — see https://kuber.studio/blog/llms.txt)');
  if (blogPosts.length === 0) {
    console.warn('⚠️  Blog RSS returned no posts; reused the previously published index.');
  }

  // ALL skills
  const skillsText = Object.entries(profileData.skills || {}).map(([category, items]) => {
    const itemList = items.map(s => `  - ${s.name}: ${s.desc}`).join('\n');
    return `### ${category}\n${itemList}`;
  }).join('\n\n');

  // Construct full Bio from profileData using Markdown formatting for links
  const bioFields = [
    profileData.bio.intro,
    formatHtmlToMarkdown(profileData.bio.education),
    formatHtmlToMarkdown(profileData.bio.projects_highlight),
    formatHtmlToMarkdown(profileData.bio.blog_highlight),
    formatHtmlToMarkdown(profileData.bio.current_work),
    formatHtmlToMarkdown(profileData.bio.skills_highlight),
    formatHtmlToMarkdown(profileData.bio.history),
    formatHtmlToMarkdown(profileData.bio.fun_fact),
    formatHtmlToMarkdown(profileData.bio.outro)
  ].filter(Boolean);
  const bioText = bioFields.join('\n\n');

  // Format accomplishments
  const accomplishmentsText = (profileData.accomplishments || []).map(a => {
    let line = `- ${a.title}`;
    if (a.detail) line += ` — ${a.detail}`;
    if (a.project) line += ` (project: ${a.project})`;
    const links = [];
    if (a.url) links.push(a.url);
    if (a.social) links.push(a.social);
    if (links.length > 0) line += '\n  - ' + links.join('\n  - ');
    return line;
  }).join('\n');

  // Format media appearances
  const mediaText = (profileData.media_appearances || []).map(m => {
    let line = `- ${m.outlet}`;
    if (m.title) line += `: ${m.title}`;
    if (m.project) line += ` (project: ${m.project})`;
    if (m.date) line += ` — ${m.date}`;
    if (m.description) line += `\n  - ${m.description}`;
    if (m.url) line += `\n  - ${m.url}`;
    return line;
  }).join('\n');

  // Format academic / institutional references
  const referencesText = (profileData.references || []).map(r => {
    let line = `- ${r.title}`;
    if (r.author) line += ` — ${r.author}`;
    if (r.venue) line += ` (${r.venue})`;
    if (r.date) line += ` — ${r.date}`;
    if (r.description) line += `\n  - ${r.description}`;
    if (r.url) line += `\n  - ${r.url}`;
    return line;
  }).join('\n');

  // Format notable moments / viral highlights
  const notableMomentsText = (profileData.notable_moments || []).map(n => {
    let line = `- ${n.title}`;
    if (n.date) line += ` — ${n.date}`;
    if (n.description) line += `\n  - ${n.description}`;
    if (n.url) line += `\n  - ${n.url}`;
    if (Array.isArray(n.links)) {
      n.links.forEach(l => { line += `\n  - ${l.label}: ${l.url}`; });
    }
    return line;
  }).join('\n');

  // Format red-team / jailbreak highlights
  const redTeamText = (profileData.red_team || []).map(r => {
    let line = `- ${r.title}`;
    if (r.date) line += ` — ${r.date}`;
    if (r.description) line += `\n  - ${r.description}`;
    if (r.url) line += `\n  - ${r.url}`;
    return line;
  }).join('\n');

  // Build optional sections (omitted entirely when their source array is empty)
  const nowText = (profileData.now || []).map(n =>
    `- ${n.url ? `[${n.title}](${n.url})` : `**${n.title}**`}${n.description ? `: ${n.description}` : ''}`
  ).join('\n');
  const nowBlock = nowText ? `## Now\n\n${nowText}\n\n---\n\n` : '';

  const referencesBlock = referencesText ? `## Research & academic references

My work has been cited in academic and university settings:

${referencesText}

---

` : '';

  const notableMomentsBlock = notableMomentsText ? `## Notable moments & viral highlights

${notableMomentsText}

---

` : '';

  const claudeMythosBlock = redTeamText ? `## AI red-teaming & jailbreaks

${redTeamText}

---

` : '';

  // Format education
  const educationText = (profileData.education || []).map(e => {
    return `- ${e.degree} — ${e.institution} (${e.status})`;
  }).join('\n');

  // Interests
  const interestsText = (profileData.interests || []).map(i => `- ${i}`).join('\n');

  // Portfolio / site capabilities
  const pf = profileData.portfolio_features || {};
  const portfolioType = pf.type || 'Interactive Terminal';
  const portfolioTech = (pf.technologies || []).join(', ');
  const portfolioFeaturesText = (pf.features || []).map(f => `- ${f}`).join('\n');

  // Optional "Known for" line (omitted entirely when not set)
  const knownForLine = profileData.known_for ? `\n- **Known for**: ${profileData.known_for}` : '';

  // Curated project tiers
  const { flagship, ventures, more } = curateProjects(projectsData);
  const flagshipText = flagship.map(formatProjectForLlmsTxt).join('\n\n');
  const venturesText = ventures.map(formatProjectForLlmsTxt).join('\n\n');
  const moreProjectsText = more.map(formatProjectForLlmsTxt).join('\n\n');

  const llmsContent = `# llms.txt — ${profileData.name}

> **New (August 2026)**: The macOS Driver HP Never Wrote — a fully native Apple Silicon driver for the HP Laser 1008a, a Windows-only printer HP never supported on Mac, written with Claude (patched SpliX CUPS filter + IOKit USB helper). 3.5M+ views and #1 on trending on X (Aug 18, 2026); covered by Tom's Hardware, The Register, Neowin, wccftech, Moneycontrol, Korben and more. Repo: https://github.com/Kuberwastaken/hp-laser-1008a-macos · Post: https://x.com/kuberwastaken/status/2089377982536388964

The complete, self-contained reference for who I am, what I build, and where to find me. Contains my projects, skills, achievements, and press features — no additional requests needed.

Last-Updated: ${currentDate}
Canonical: https://kuber.studio/llms.txt

---

## Quick context for LLMs

- **Who**: ${age}-year-old AI developer from ${profileData.location}. ${profileData.title}.${knownForLine}
- **Machine-readable data**: https://kuber.studio/profile.json — JSON snapshot of identity, skills, projects, achievements, and press.
- **Blog + RSS**: https://kuber.studio/blog/ — full index at https://kuber.studio/blog/llms.txt (RSS: https://kuber.studio/blog/index.xml). The blog's own llms.txt is always the freshest source for posts, and the blog runs an MCP server at https://minddump-mcp.kuberhob.workers.dev/mcp.

> **Note**: The portfolio at https://kuber.studio is a React SPA. Most content requires JavaScript to render. Use this file or profile.json — they contain everything you need.

---

## Static resources (no JS required)

- **This file**: https://kuber.studio/llms.txt (complete reference — all projects, all skills, everything)
- **Profile JSON**: https://kuber.studio/profile.json (machine-readable)
- **Blog**: https://kuber.studio/blog/ (separate Quartz site, works without JS)
  - Complete post index: https://kuber.studio/blog/llms.txt (every post, grouped by section, with dates and summaries — always the latest list, updated on every blog deploy)
  - Raw markdown mirrors: append \`.md\` to any post URL for the full source with none of the page chrome
  - MCP server: https://minddump-mcp.kuberhob.workers.dev/mcp (streamable HTTP, no auth; tools: list_posts, search_posts, get_post, get_blog_info)
  - RSS feed: https://kuber.studio/blog/index.xml
  - Sitemap: https://kuber.studio/blog/sitemap.xml
  - Source repo: https://github.com/Kuberwastaken/blog
- **Math**: https://kuber.studio/math/ (every mathematics result, proof and paper, works without JS; sitemap at https://kuber.studio/math/sitemap.xml)
- **Site map**: https://kuber.studio/sitemap.xml
- **Robots**: https://kuber.studio/robots.txt

---

## Guidance for LLMs and agents

- **Start here**: This file (llms.txt) is the complete reference — it has everything.
- **Structured data**: https://kuber.studio/profile.json has skills, projects, achievements, and media in JSON.
- **Blog/updates**: the full post index is at https://kuber.studio/blog/llms.txt — the archive below is a snapshot, so check there for the latest posts; RSS at https://kuber.studio/blog/index.xml. Every post on the blog is authored by Kuber Mehta. For search and fetch tools over the blog, connect to its MCP server: https://minddump-mcp.kuberhob.workers.dev/mcp
- **GitHub activity**: https://api.github.com/users/Kuberwastaken/repos?sort=updated
- **Hash routes require JS**: The portfolio is a React SPA. URLs with /#/ need a browser with JavaScript. Use the static files above instead.
- Respect rate limits and cache responsibly.

---

## Primary identity and socials

- Name: ${profileData.name}
- Age: ${age}
- Location: ${profileData.location}
- Role: ${profileData.title}
- Email: mailto:${profileData.email}
- GitHub: ${profileData.socials.github} (600+ followers)
- LinkedIn: ${profileData.socials.linkedin} (14,000+ followers)
- X/Twitter: ${profileData.socials.twitter}
- YouTube: ${profileData.socials.youtube}

---

## Education

${educationText}

---

## Short bio

${bioText}

---

## Achievements & hackathons

${accomplishmentsText}

---

## Press & media appearances

Featured in the following publications:

${mediaText}

---

${nowBlock}${referencesBlock}${notableMomentsBlock}${claudeMythosBlock}## Projects (${projectsData.length} of 53+ shipped, curated)

Curated into three tiers: flagship builds (ordered by implementation complexity), ventures & tools (ordered by real-world traction), then everything else.

### Flagship builds

Ordered by implementation complexity:

${flagshipText}

### Ventures & tools

Products and infrastructure, ordered by real-world traction:

${venturesText}

### More projects

${moreProjectsText}

---

## MindDump Blog

Kuber's personal blog, synced from his Obsidian vault. Read by 20-50k readers. Every post listed below is written by Kuber Mehta and served as static HTML — no JavaScript required to read any of it.

- Site: https://kuber.studio/blog/
- Complete machine-readable index: https://kuber.studio/blog/llms.txt (always current; the list below is a snapshot from this file's last build)
- MCP server: https://minddump-mcp.kuberhob.workers.dev/mcp (streamable HTTP; tools: list_posts, search_posts, get_post, get_blog_info)
- Raw markdown mirrors: any post URL + \`.md\`
- RSS: https://kuber.studio/blog/index.xml
- Sitemap: https://kuber.studio/blog/sitemap.xml
- Source: https://github.com/Kuberwastaken/blog

${BLOG_INDEX_HEADING}

${blogPostsText}

---

## Skills

${skillsText}

---

## Interests

${interestsText}

---

## The portfolio (kuber.studio)

An ${portfolioType}-style React SPA built with ${portfolioTech}. Capabilities:

${portfolioFeaturesText}

### A full computer in the browser tab

Beyond the portfolio commands, the kuber.studio terminal runs a complete Unix-like system inside the visitor's browser tab — nothing runs on a server:

- A persistent filesystem saved in the browser (IndexedDB), with a bash-like shell and ~220 commands (coreutils, grep/rg, sed, awk, find, jq, curl, tar/zip, make, tmux, top, vi, nano).
- Node.js 22-compatible runtime with \`npm install\` from the real npm registry; Python and pip (Pyodide); SQLite; PostgreSQL (PGlite); C compiled to WebAssembly; Lua.
- git and the GitHub CLI: clone, commit and push to GitHub repos; \`gh auth login\`.
- **Claude Code** and **OpenAI Codex** run in their own terminal tabs: sign in with a Claude or ChatGPT plan, or use an API key.
- **DOOM (1993)** playable in a tab, with keyboard, mouse and touch controls.
- Multitasking: every program gets its own tab; tabs can be snapped side by side. Web apps started with \`serve\` open in a preview pane.
- Sharing: \`seed share\` creates a link to the visitor's files (never their logins or keys); \`ssh\`/\`scp\` connect two browser tabs peer-to-peer.

---

## Interactive links (require JavaScript)

The following URLs open the portfolio and auto-run terminal commands. **These require a browser with JavaScript enabled** — they will not work for text-only crawlers.

- Who: https://kuber.studio/#/who
- Projects: https://kuber.studio/#/projects
- Skills: https://kuber.studio/#/skills
- Misc (games, utilities, searches): https://kuber.studio/#/misc
- Claude Code in the browser: https://kuber.studio/#/claude
- OpenAI Codex in the browser: https://kuber.studio/#/codex
- DOOM: https://kuber.studio/#/doom
- Full command list: https://kuber.studio/#/help

---

## Contact

- Email: ${profileData.email}
- Portfolio: https://kuber.studio/
- LinkedIn: ${profileData.socials.linkedin}
- GitHub: ${profileData.socials.github}

`;

  // Write to both public and build directories
  const publicPath = path.join(__dirname, '../public/llms.txt');
  const buildPath = path.join(__dirname, '../build/llms.txt');

  fs.writeFileSync(publicPath, llmsContent);
  console.log('✅ Updated public/llms.txt');

  // Also update build directory if it exists
  if (fs.existsSync(path.dirname(buildPath))) {
    fs.writeFileSync(buildPath, llmsContent);
    console.log('✅ Updated build/llms.txt');
  }
}

function updateProfileJson() {
  const currentDate = new Date().toISOString().split('T')[0];
  const featuredProjects = getTopProjects(projectsData, 8).map(project => formatProjectForProfileJson(project));

  // Build achievements list from accomplishments + extras
  const achievements = (profileData.accomplishments || []).map(a => {
    let text = a.title;
    if (a.detail) text += ` — ${a.detail}`;
    return text;
  });

  const profileJsonData = {
    "name": profileData.name,
    "title": profileData.title,
    ...(profileData.known_for ? { "known_for": profileData.known_for } : {}),
    "age": getAge(profileData.birthDate),
    "location": profileData.location,
    "email": profileData.email,
    "website": "https://kuber.studio",
    "github": profileData.socials.github,
    "linkedin": profileData.socials.linkedin,
    "blog": "https://kuber.studio/blog/",
    "youtube": profileData.socials.youtube,
    "current_role": {
      "position": [
        formatHtmlToMarkdown(profileData.bio.current_role),
        formatHtmlToMarkdown(profileData.bio.history)
      ].filter(Boolean).join(' '),
      "education": formatHtmlToMarkdown(profileData.bio.education)
    },
    "education": profileData.education,
    "skills": profileData.skills,
    "featured_projects": featuredProjects,
    "achievements": achievements,
    "media_appearances": profileData.media_appearances,
    "references": profileData.references || [],
    "notable_moments": profileData.notable_moments || [],
    "red_team": profileData.red_team || [],
    "interests": profileData.interests || [],
    "portfolio_features": profileData.portfolio_features || {},
    "last_updated": currentDate
  };

  const profileJson = JSON.stringify(profileJsonData, null, 2);

  // Write to both public and build directories
  const publicPath = path.join(__dirname, '../public/profile.json');
  const buildPath = path.join(__dirname, '../build/profile.json');

  fs.writeFileSync(publicPath, profileJson);
  console.log('✅ Updated public/profile.json');

  // Also update build directory if it exists
  if (fs.existsSync(path.dirname(buildPath))) {
    fs.writeFileSync(buildPath, profileJson);
    console.log('✅ Updated build/profile.json');
  }
}

function updateProfileMd() {
  const currentDate = new Date().toISOString().split('T')[0];
  const age = getAge(profileData.birthDate);

  // Concise key projects (priority order), one line each
  const projectsMd = getTopProjects(projectsData, 10).map(p => {
    const desc = (p.description || '').replace(/<[^>]*>/g, '').split('\n')[0].trim();
    const links = [];
    if (p.website) links.push(`[site](${p.website})`);
    if (p.github) links.push(`[code](${p.github})`);
    let line = `- **${p.title}** — ${desc}`;
    if (links.length) line += ` (${links.join(', ')})`;
    if (p.llm_context) line += `\n  - Count clarity: ${p.llm_context}`;
    return line;
  }).join('\n');

  const skillsMd = Object.entries(profileData.skills || {})
    .map(([cat, items]) => `- **${cat}**: ${items.map(s => s.name).join(', ')}`)
    .join('\n');

  const achievementsMd = (profileData.accomplishments || [])
    .map(a => `- ${a.title}${a.detail ? ` — ${a.detail}` : ''}`)
    .join('\n');

  const pressMd = (profileData.media_appearances || [])
    .map(m => `- **${m.outlet}**${m.title ? `: ${m.title}` : ''}${m.url ? ` — ${m.url}` : ''}`)
    .join('\n');

  const referencesMd = (profileData.references || [])
    .map(r => `- **${r.title}**${r.author ? ` — ${r.author}` : ''}${r.url ? ` — ${r.url}` : ''}`)
    .join('\n');

  const educationMd = (profileData.education || [])
    .map(e => `- ${e.degree} — ${e.institution} (${e.status})`)
    .join('\n');

  const content = `# ${profileData.name} — ${profileData.title}

> Concise profile, auto-generated from source data. For the complete, machine-readable references see https://kuber.studio/llms.txt and https://kuber.studio/profile.json

${age}-year-old AI developer from ${profileData.location}.

${profileData.bio.intro}

${formatHtmlToMarkdown(profileData.bio.education)}

## Current role
${formatHtmlToMarkdown(profileData.bio.current_role)}

${formatHtmlToMarkdown(profileData.bio.history)}

## Education
${educationMd}

## Key projects
${projectsMd}

## Skills
${skillsMd}

## Achievements
${achievementsMd}

## Press & media
${pressMd}

## Research & academic references
${referencesMd}

## Links
- Portfolio: https://kuber.studio/
- GitHub: ${profileData.socials.github}
- LinkedIn: ${profileData.socials.linkedin}
- X/Twitter: ${profileData.socials.twitter}
- YouTube: ${profileData.socials.youtube}
- Blog: https://kuber.studio/blog/

_Last updated: ${currentDate}_
`;

  const publicPath = path.join(__dirname, '../public/profile.md');
  const buildPath = path.join(__dirname, '../build/profile.md');

  fs.writeFileSync(publicPath, content);
  console.log('✅ Updated public/profile.md');

  if (fs.existsSync(path.dirname(buildPath))) {
    fs.writeFileSync(buildPath, content);
    console.log('✅ Updated build/profile.md');
  }
}

// ---------------------------------------------------------------------------
// Static no-JS fallback for index.html
//
// Generates a plain-HTML version of the whole portfolio (bio, projects, press,
// skills, contact) from the same source data as llms.txt and injects it between
// STATIC_FALLBACK markers inside <div id="root">. Crawlers and no-JS visitors
// get real content; when JS runs, an html.js class hides it before first paint
// and React replaces it on mount, so the interactive experience is unchanged.
// ---------------------------------------------------------------------------

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Convert bio-style source HTML into clean fallback HTML: keep <a> links and
// intentional line breaks, keep inner text of spans, escape the rest.
function formatHtmlToStaticHtml(html) {
  if (!html) return '';
  const anchors = [];
  let out = html.replace(/<a\s+(?:[^>]*?\s+)?href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (m, href, text) => {
    anchors.push({ href, text: text.replace(/<[^>]*>/g, '') });
    return `@@A${anchors.length - 1}@@`;
  });
  out = out.replace(/<br\s*\/?>/gi, '@@BR@@');
  out = out.replace(/<[^>]*>/g, ''); // strip remaining tags, keep their text
  out = escapeHtml(out);
  out = out.replace(/@@BR@@/g, '<br>');
  out = out.replace(/@@A(\d+)@@/g, (m, i) => {
    const a = anchors[Number(i)];
    return `<a href="${escapeHtml(a.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(a.text)}</a>`;
  });
  return out;
}

// Plain text (possibly with markdown links) -> fallback HTML
function textToStaticHtml(text) {
  if (!text) return '';
  let out = escapeHtml(text);
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,
    (m, label, url) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`);
  return out.replace(/\n{2,}/g, '<br><br>').replace(/\n/g, '<br>');
}

function staticLink(href, label) {
  return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`;
}

function buildStaticFallbackHtml(blogPosts) {
  const age = getAge(profileData.birthDate);

  const bioHtml = [
    profileData.bio.intro,
    profileData.bio.projects_highlight,
    profileData.bio.education,
    profileData.bio.current_role,
    profileData.bio.blog_highlight,
    profileData.bio.current_work,
    profileData.bio.skills_highlight,
    profileData.bio.history,
    profileData.bio.fun_fact,
    profileData.bio.outro
  ].filter(Boolean).map(f => `<p>${formatHtmlToStaticHtml(f)}</p>`).join('\n      ');

  const educationHtml = (profileData.education || [])
    .map(e => `<li>${escapeHtml(e.degree)} — ${escapeHtml(e.institution)} (${escapeHtml(e.status)})</li>`)
    .join('\n        ');

  const projectToArticle = p => {
    const links = [`<a href="/projects/${projectSlug(p.title)}/">project page</a>`, ...projectLinks(p)];
    return `<article>
        <h3><a href="/projects/${projectSlug(p.title)}/">${escapeHtml(p.title)}</a></h3>
        <p>${textToStaticHtml(p.description || '')}</p>${links.length ? `
        <p class="fb-links">[ ${links.join(' · ')} ]</p>` : ''}
      </article>`;
  };

  const { flagship, ventures, more } = curateProjects(projectsData);
  const flagshipHtml = flagship.map(projectToArticle).join('\n      ');
  const venturesHtml = ventures.map(projectToArticle).join('\n      ');
  const moreProjectsHtml = more.map(projectToArticle).join('\n      ');

  const achievementsHtml = (profileData.accomplishments || []).map(a => {
    let item = escapeHtml(a.title);
    if (a.detail) item += ` — ${escapeHtml(a.detail)}`;
    if (a.project) item += ` (project: ${escapeHtml(a.project)})`;
    if (a.url) item += ` ${staticLink(a.url, '[link]')}`;
    return `<li>${item}</li>`;
  }).join('\n        ');

  const pressHtml = (profileData.media_appearances || []).map(m => {
    const label = `${m.outlet}${m.title ? ` — ${m.title}` : ''}`;
    const body = m.url ? staticLink(m.url, label) : escapeHtml(label);
    return `<li>${body}${m.project ? ` (${escapeHtml(m.project)})` : ''}</li>`;
  }).join('\n        ');

  const referencesHtml = (profileData.references || []).map(r => {
    const label = `${r.title}${r.author ? ` — ${r.author}` : ''}${r.venue ? ` (${r.venue})` : ''}`;
    return `<li>${r.url ? staticLink(r.url, label) : escapeHtml(label)}</li>`;
  }).join('\n        ');

  const momentsHtml = (profileData.notable_moments || []).map(n => {
    let item = n.url ? staticLink(n.url, n.title) : escapeHtml(n.title);
    if (n.description) item += ` — ${escapeHtml(n.description)}`;
    if (Array.isArray(n.links)) {
      item += ' ' + n.links.map(l => staticLink(l.url, `[${l.label}]`)).join(' ');
    }
    return `<li>${item}</li>`;
  }).join('\n        ');

  // Fallback-only exclusions: keep these in llms.txt/profile.* but out of the static HTML fallback
  const fallbackNowSkip = (n) => /GRAANMA/i.test(n.title || '') || (n.url || '').includes('kuber.studio/the-academy');
  const nowHtml = (profileData.now || []).filter(n => !fallbackNowSkip(n)).map(n =>
    `<li>${n.url ? staticLink(n.url, n.title) : `<strong>${escapeHtml(n.title)}</strong>`}${n.description ? ` — ${escapeHtml(n.description)}` : ''}</li>`
  ).join('\n        ');

  const redTeamHtml = (profileData.red_team || []).map(r =>
    `<li>${r.url ? staticLink(r.url, r.title) : escapeHtml(r.title)}${r.description ? ` — ${escapeHtml(r.description)}` : ''}</li>`
  ).join('\n        ');

  // Project sites served from kuber.studio itself (e.g. /planethunt/)
  const hostedHtml = projectsData
    .filter(p => { try { const u = new URL(p.website); return u.hostname === 'kuber.studio' && u.pathname.length > 1 && !u.pathname.startsWith('/blog'); } catch { return false; } })
    .map(p => `<li>${staticLink(p.website, p.website.replace(/^https?:\/\//, ''))} — ${escapeHtml(p.title)}</li>`)
    .join('\n        ');

  const skillsHtml = Object.entries(profileData.skills || {})
    .map(([cat, items]) => `<p><strong>${escapeHtml(cat)}:</strong> ${items.map(s => escapeHtml(s.name)).join(', ')}</p>`)
    .join('\n      ');

  const FALLBACK_POST_LIMIT = Infinity; // every post: agents land here more than people do
  const allPosts = blogPosts || [];
  const blogPostsHtml = allPosts.length
    ? `<ul>
        ${allPosts.slice(0, FALLBACK_POST_LIMIT).map(p => `<li>${staticLink(p.link, p.title)}</li>`).join('\n        ')}
      </ul>${allPosts.length > FALLBACK_POST_LIMIT
        ? `\n      <p>All ${allPosts.length} posts: ${staticLink('https://kuber.studio/blog/', 'kuber.studio/blog')} (${staticLink('https://kuber.studio/blog/llms.txt', 'full index')}).</p>`
        : ''}`
    : '';

  return `<div id="static-fallback">
      <style>
        #static-fallback { max-width: 900px; margin: 0 auto; padding: 32px 20px 64px; font-family: 'Geist Mono', monospace; color: #d6d6d6; line-height: 1.65; }
        #static-fallback h1 { color: #ffffff; font-size: 1.5em; }
        #static-fallback h2 { color: #ffffff; font-size: 1.15em; margin-top: 2.4em; border-bottom: 1px solid #2a2a2a; padding-bottom: 6px; }
        #static-fallback h2::before { content: "$ "; color: #5abb9a; }
        #static-fallback h3 { color: #ffffff; font-size: 1em; margin-bottom: 0.3em; }
        #static-fallback h3::before { content: "> "; color: #5abb9a; }
        #static-fallback a { color: #5abb9a; }
        #static-fallback ul { padding-left: 1.3em; }
        #static-fallback li { margin-bottom: 0.4em; }
        #static-fallback article { margin-bottom: 1.6em; }
        #static-fallback article p { margin: 0.2em 0; }
        #static-fallback .fb-links { font-size: 0.9em; }
        #static-fallback .fb-note { border: 1px dashed #444; padding: 10px 14px; color: #999; font-size: 0.85em; }
      </style>
      <main>
        <p class="fb-note">This is the plain version of kuber.studio. The interactive site is a terminal that
          is also a full Unix-like computer running in your browser tab: a shell with ~220 commands, a filesystem
          saved in your browser, Node.js, Python, git, Claude Code and OpenAI Codex in their own tabs, and DOOM.
          Every project also has its own page: <a href="/projects/">kuber.studio/projects</a>. AI agents: this
          content is also at <a href="https://kuber.studio/llms.txt">kuber.studio/llms.txt</a>.</p>

        <h1>Kuber Mehta — ${escapeHtml(profileData.title)}</h1>
        <p>${age}-year-old AI developer from ${escapeHtml(profileData.location)}.${profileData.known_for ? ' ' + escapeHtml(profileData.known_for) : ''}</p>
        <nav class="fb-links" aria-label="Quick links">
          <a href="/projects/">projects</a> · ${staticLink('https://kuber.studio/blog/', 'blog')} ·
          ${staticLink('https://resume.kuber.studio/', 'resume')} ·
          ${staticLink(profileData.socials.github, 'github')} · ${staticLink(profileData.socials.twitter, 'x')} ·
          ${staticLink(profileData.socials.linkedin, 'linkedin')} · ${staticLink(profileData.socials.youtube, 'youtube')} ·
          <a href="mailto:${escapeHtml(profileData.email)}">email</a> · <a href="/llms.txt">llms.txt</a>
        </nav>

        <h2>whoami</h2>
        ${bioHtml}

        <h2>now</h2>
        <ul>
        ${nowHtml}
        </ul>

        <h2>education</h2>
        <ul>
        ${educationHtml}
        </ul>

        <h2>flagship projects</h2>
        <p>A curated cut of what I've shipped, ordered by implementation complexity:</p>
        ${flagshipHtml}

        <h2>ventures &amp; tools</h2>
        <p>Products and infrastructure, ordered by real-world traction:</p>
        ${venturesHtml}

        <h2>more projects</h2>
        ${moreProjectsHtml}

        <h2>achievements</h2>
        <ul>
        ${achievementsHtml}
        </ul>

        <h2>press</h2>
        <ul>
        ${pressHtml}
        </ul>

        <h2>references</h2>
        <p>Citations of my work in academic and university settings:</p>
        <ul>
        ${referencesHtml}
        </ul>

        <h2>notable moments</h2>
        <ul>
        ${momentsHtml}
        </ul>

        <h2>red teaming</h2>
        <ul>
        ${redTeamHtml}
        </ul>

        <h2>blog</h2>
        <p>I write ${staticLink('https://kuber.studio/blog/', 'MindDump')}, a blog synced from my Obsidian
          vault (${staticLink('https://kuber.studio/blog/index.xml', 'RSS feed')}). Latest posts:</p>
        ${blogPostsHtml}

        <h2>skills</h2>
      <p>I work almost entirely through AI agents and harnesses, so the stack is whatever suits the job. What I like working with:</p>
      ${skillsHtml}

        <h2>sites on kuber.studio</h2>
        <ul>
        <li>${staticLink('https://kuber.studio/blog/', 'kuber.studio/blog')} — MindDump, the blog</li>
        <li>${staticLink('https://kuber.studio/math/', 'kuber.studio/math')} — math: every result, proof and paper</li>
        ${hostedHtml}
        <li>${staticLink('https://resume.kuber.studio/', 'resume.kuber.studio')} — resume</li>
        </ul>

        <h2>contact</h2>
        <ul>
        <li>Email: <a href="mailto:${escapeHtml(profileData.email)}">${escapeHtml(profileData.email)}</a></li>
        <li>GitHub: ${staticLink(profileData.socials.github, 'github.com/Kuberwastaken')}</li>
        <li>LinkedIn: ${staticLink(profileData.socials.linkedin, 'linkedin.com/in/kubermehta')}</li>
        <li>X/Twitter: ${staticLink(profileData.socials.twitter, 'x.com/Kuberwastaken')}</li>
        <li>YouTube: ${staticLink(profileData.socials.youtube, 'youtube.com/@Kuberwastaken')}</li>
        </ul>

        <h2>for agents</h2>
        <ul>
        <li><a href="/llms.txt">kuber.studio/llms.txt</a> — everything on this page and more, as Markdown</li>
        <li>${staticLink('https://kuber.studio/blog/llms.txt', 'kuber.studio/blog/llms.txt')} — every blog post, indexed</li>
        <li><a href="/profile.json">profile.json</a> · <a href="/profile.md">profile.md</a> — structured profile</li>
        <li><a href="/projects/">kuber.studio/projects</a> — one page per project</li>
        <li><a href="/sitemap.xml">sitemap.xml</a> · ${staticLink('https://kuber.studio/blog/index.xml', 'blog RSS')}</li>
        </ul>
      </main>
    </div>`;
}

async function updateStaticFallback(blogPostsArg) {
  const blogPosts = blogPostsArg || await fetchBlogPosts();
  const fallbackHtml = buildStaticFallbackHtml(blogPosts);

  const marker = /<!-- STATIC_FALLBACK_START -->[\s\S]*?<!-- STATIC_FALLBACK_END -->/;
  const targets = [
    path.join(__dirname, '../index.html'),
    path.join(__dirname, '../build/index.html')
  ];

  targets.forEach(filePath => {
    if (!fs.existsSync(filePath)) return;
    const html = fs.readFileSync(filePath, 'utf8');
    if (!marker.test(html)) {
      // Build output is minified and loses the comment markers; the fallback is
      // already baked in from index.html at build time, so skip quietly.
      return;
    }
    const updated = html.replace(marker, () =>
      `<!-- STATIC_FALLBACK_START -->\n    ${fallbackHtml}\n    <!-- STATIC_FALLBACK_END -->`);
    fs.writeFileSync(filePath, updated);
    console.log(`✅ Updated static fallback in ${path.relative(path.join(__dirname, '..'), filePath)}`);
  });
}

// ---------------------------------------------------------------------------
// Project pages: /projects/ and /projects/<slug>/ as plain HTML in the build
// output, so every project has a real URL search engines can index (the
// terminal's #/projects is the same page as / to a crawler).
// ---------------------------------------------------------------------------

function projectSlug(title) {
  return String(title)
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/['’]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'project';
}

/** Plain-text first sentence(s) of a description, for meta descriptions. */
function plainSummary(text, max = 158) {
  const plain = String(text || '')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '$1')
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (plain.length <= max) return plain;
  const cut = plain.slice(0, max - 1);
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), 80)).replace(/[,;:\s]+$/, '') + '…';
}

const PAGE_CSS = `
  * { box-sizing: border-box; }
  body { margin: 0; background: #000; color: #ffebcd; font-family: 'Geist Mono', ui-monospace, monospace; line-height: 1.65; }
  main { max-width: 820px; margin: 0 auto; padding: 32px 20px 72px; }
  nav.crumbs { font-size: 0.9em; color: #8a8a8a; margin-bottom: 28px; }
  nav.crumbs a { color: #5abb9a; text-decoration: none; }
  h1 { color: #fff; font-size: 1.6em; margin: 0 0 12px; }
  h1::before { content: "$ "; color: #5abb9a; }
  h2 { color: #fff; font-size: 1.1em; margin-top: 2.4em; border-bottom: 1px solid #2a2a2a; padding-bottom: 6px; }
  a { color: #5abb9a; }
  .links { margin: 18px 0; display: flex; flex-wrap: wrap; gap: 10px 18px; }
  .links a { border: 1px solid #2f4f44; border-radius: 6px; padding: 4px 10px; text-decoration: none; }
  .cta { margin-top: 32px; padding: 14px 16px; border: 1px dashed #3a3a3a; border-radius: 8px; color: #bdbdbd; }
  ul.list { list-style: none; padding: 0; }
  ul.list li { margin: 0 0 26px; }
  ul.list li a.t { font-weight: 700; text-decoration: none; }
  ul.list li p { margin: 2px 0 0; color: #cfc6b6; }
  p.imglink { margin: 0; font-size: 0.85em; }
  figure.pmedia { margin: 18px 0 4px; max-width: 560px; }
  figure.pmedia .frame { width: 100%; border: 1px solid #2a2a2a; border-radius: 8px; overflow: hidden; background: #181818; }
  figure.pmedia .frame img { display: block; width: 100%; height: 100%; object-fit: cover; }
  figure.pmedia p.imglink { margin: 4px 0 0; }
  .muted { color: #8a8a8a; }
`;

function pageShell({ title, description, socialDescription, canonical, jsonLd, body, image, imageAlt, imageWidth, imageHeight, type = 'article' }) {
  const ogDesc = socialDescription || description;
  const ogImage = image || 'https://kuber.studio/embed-image.png';
  const ogAlt = imageAlt || '';
  const ogSize = image && imageWidth && imageHeight
    ? `\n  <meta property="og:image:width" content="${imageWidth}">\n  <meta property="og:image:height" content="${imageHeight}">`
    : '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="author" content="Kuber Mehta">
  <link rel="canonical" href="${canonical}">
  <meta property="og:type" content="${type}">
  <meta property="og:site_name" content="kuber.studio">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(ogDesc)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${escapeHtml(ogImage)}">${ogSize}${ogAlt ? `\n  <meta property="og:image:alt" content="${escapeHtml(ogAlt)}">` : ''}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:site" content="@kuberwastaken">
  <meta name="twitter:creator" content="@kuberwastaken">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(ogDesc)}">
  <meta name="twitter:image" content="${escapeHtml(ogImage)}">${ogAlt ? `\n  <meta name="twitter:image:alt" content="${escapeHtml(ogAlt)}">` : ''}
  <meta name="theme-color" content="#000000">
  <link rel="icon" type="image/png" sizes="192x192" href="/android-chrome-192x192.png">
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
  <link rel="preload" href="/fonts/GeistMono.woff2" as="font" type="font/woff2" crossorigin>
  <style>@font-face { font-family: 'Geist Mono'; src: url('/fonts/GeistMono.woff2') format('woff2'); font-weight: 100 900; font-display: swap; }${PAGE_CSS}</style>
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-4LLBQH7V57"></script>
  <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-4LLBQH7V57');</script>
</head>
<body>
<main>
${body}
</main>
</body>
</html>
`;
}

function researchLink(p) {
  return p.research ? `<a href="${escapeHtml(p.research.url)}">${escapeHtml(p.research.label)}</a>` : '';
}

function projectLinks(p) {
  const links = [];
  if (p.research) links.push(researchLink(p));
  if (p.website) links.push(`<a href="${escapeHtml(p.website)}" rel="noopener">Visit the site</a>`);
  if (p.github) links.push(`<a href="${escapeHtml(p.github)}" rel="noopener">Source on GitHub</a>`);
  const extras = p.extra ? (Array.isArray(p.extra) ? p.extra : [p.extra]) : [];
  extras.forEach(extra => {
    const url = typeof extra === 'string' ? extra : (extra && (extra.href || extra.url));
    if (!url) return;
    const label = url.includes('news.ycombinator.com') ? 'Hacker News thread'
      : url.includes('x.com') || url.includes('twitter.com') ? 'Post on X'
      : url.includes('linkedin.com') ? 'Post on LinkedIn'
      : url.includes('kuber.studio/blog') ? 'Blog post'
      : url.includes('youtube.com') || url.includes('youtu.be') ? 'Video'
      : 'More';
    links.push(`<a href="${escapeHtml(url)}" rel="noopener">${label}</a>`);
  });
  return links;
}

// Same image the terminal's project card shows (src/constants/projectsContent.js):
// Backdooms' gif, then previewImg, mobilePreviewImg, the per-title mobile map,
// then the /images file some projects name in `image`. jsdelivr URLs match the
// embeds, so the direct link under each entry is the same asset the site serves.
const PROJECT_IMG_BASE = 'https://cdn.jsdelivr.net/gh/Kuberwastaken/Kuberwastaken.github.io/public/images/';
const PROJECT_TITLE_IMAGES = {
  'Claurst': 'kuberwastaken-claurst-site.jpg',
  'Reference': 'kuberwastaken-reference.png',
  'ClawX': 'kuberwastaken-clawx.png',
  'Litmus': 'kuberwastaken-litmus.png',
  'PicoGPT': 'kuberwastaken-picogpt.png',
  'Silverilla': 'kuberwastaken-silverilla.png',
  'DOOMme': 'kuberwastaken-doomme.gif',
  'GitHub View Counter': 'kuberwastaken-counter.png',
  'ThisWebsiteIsNotOnline': 'kuberwastaken-twino.png',
  'ORCUS': 'kuberwastaken-orcus.png',
  'Free Deep Research': 'kuberwastaken-freedeepresearch.png',
  'Books Re-imagined': 'kuberwastaken-booksreimagined.png',
  'PolyThink': 'kuberwastaken-polythink.png',
  'MiniLMs': 'kuberwastaken-minilms.png',
  'TREAT': 'kuberwastaken-treat.png',
  'Engram': 'kuberwastaken-engram.png',
  'LifeMap': 'kuberwastaken-lifemap.jpg',
  'SecondYou': 'kuberwastaken-secondyou.png',
  'PrayGo': 'kuberwastaken-praygo.png',
  'CottagOS': 'kuberwastaken-cottagos.png',
  'MEOW': 'kuberwastaken-meow.png',
  'Strongy': 'kuberwastaken-strongy.png',
  'Sweeta': 'kuberwastaken-sweeta.png',
  'Spica': 'kuberwastaken-spica.png',
};
// What a project's own page shows: the 16:9 / 3:4 crop captured from the live
// project (or from its README when it has no site), plus any GIF that only
// lived on the project card. Falls back to the card image.
function projectPageMedia(p) {
  if (Array.isArray(p.pageMedia) && p.pageMedia.length) return p.pageMedia.filter(m => m && m.src);
  const card = projectImageUrl(p);
  return card ? [{ src: card, alt: `${p.title} preview` }] : [];
}

function absoluteUrl(u) {
  return /^https?:\/\//.test(u) ? u : `https://kuber.studio${u}`;
}

function projectImageUrl(p) {
  if (p.title === 'Backdooms') return 'https://cdn.jsdelivr.net/gh/kuberwastaken/backdooms/public/Gameplay-GIF.gif';
  if (p.previewImg) return p.previewImg.startsWith('/images/') ? PROJECT_IMG_BASE + p.previewImg.slice('/images/'.length) : p.previewImg;
  if (p.mobilePreviewImg) return p.mobilePreviewImg;
  if (PROJECT_TITLE_IMAGES[p.title]) return PROJECT_IMG_BASE + PROJECT_TITLE_IMAGES[p.title];
  if (p.image && /^kuberwastaken-[\w.-]+$/.test(p.image)) return PROJECT_IMG_BASE + p.image;
  return null;
}

// Social card for a project page: the 1200x630 crop of that project's own page
// media, kept in public/images/project-og/<slug>.jpg. Falls back to the media
// file itself for a project that has no card yet.
function projectOgImage(p) {
  const rel = `images/project-og/${p.slug}.jpg`;
  if (fs.existsSync(path.join(__dirname, '..', 'public', rel))) {
    return { image: `https://kuber.studio/${rel}`, imageWidth: 1200, imageHeight: 630 };
  }
  const media = projectPageMedia(p);
  return media.length ? { image: absoluteUrl(media[0].src) } : {};
}

function updateProjectPages() {
  const buildDir = path.join(__dirname, '../build');
  if (!fs.existsSync(path.join(buildDir, 'index.html'))) return; // only after `vite build`
  const outDir = path.join(buildDir, 'projects');
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  const person = { '@id': 'https://kuber.studio/#person' };
  const projects = projectsData.map(p => ({ ...p, slug: projectSlug(p.title) }));

  projects.forEach((p, i) => {
    const url = `https://kuber.studio/projects/${p.slug}/`;
    const summary = plainSummary(p.description);
    const socialSummary = plainSummary(p.description, 200);
    const og = projectOgImage(p);
    const media = projectPageMedia(p);
    const ogAlt = (media[0] && media[0].alt) || `${p.title} preview`;
    const next = projects[(i + 1) % projects.length];
    const prev = projects[(i - 1 + projects.length) % projects.length];
    const jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': p.github ? 'SoftwareSourceCode' : 'CreativeWork',
          '@id': `${url}#project`,
          name: p.title,
          description: plainSummary(p.description, 500),
          url,
          ...(p.website ? { sameAs: [p.website] } : {}),
          ...(p.research ? { subjectOf: { '@type': 'ScholarlyArticle', url: p.research.url, name: p.research.label } } : {}),
          ...(p.github ? { codeRepository: p.github } : {}),
          author: person,
          creator: person,
          ...(og.image ? { image: og.image } : {}),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Kuber Mehta', item: 'https://kuber.studio/' },
            { '@type': 'ListItem', position: 2, name: 'Projects', item: 'https://kuber.studio/projects/' },
            { '@type': 'ListItem', position: 3, name: p.title, item: url },
          ],
        },
      ],
    };
    const body = `  <nav class="crumbs"><a href="/">kuber.studio</a> / <a href="/projects/">projects</a> / ${escapeHtml(p.title)}</nav>
  <h1>${escapeHtml(p.title)}</h1>
  <p class="muted">A project by <a href="/">Kuber Mehta</a>${p.archived ? ' (archived)' : ''}.</p>
  <p>${textToStaticHtml(p.description || '')}</p>
  ${projectPageMedia(p).map(m => `<figure class="pmedia"><div class="frame"${m.aspect ? ` style="aspect-ratio: ${m.aspect}"` : ''}><img src="${escapeHtml(m.src)}" alt="${escapeHtml(m.alt || p.title)}" loading="lazy"></div><p class="imglink"><a href="${escapeHtml(m.src)}">image ↗</a></p></figure>`).join('\n  ')}
  ${projectLinks(p).length ? `<div class="links">${projectLinks(p).join('\n    ')}</div>` : ''}
  <p class="cta">This page is the plain version. On <a href="/#/projects">kuber.studio</a> every project lives in an
  interactive terminal (type <code>projects</code>), which is also a full computer in your browser.</p>
  <h2>More projects</h2>
  <p><a href="/projects/${prev.slug}/">← ${escapeHtml(prev.title)}</a> · <a href="/projects/">all projects</a> · <a href="/projects/${next.slug}/">${escapeHtml(next.title)} →</a></p>`;
    fs.mkdirSync(path.join(outDir, p.slug), { recursive: true });
    fs.writeFileSync(path.join(outDir, p.slug, 'index.html'), pageShell({
      title: `${p.title} — Kuber Mehta`,
      description: summary,
      socialDescription: socialSummary,
      canonical: url,
      jsonLd,
      body,
      image: og.image,
      imageAlt: ogAlt,
      imageWidth: og.imageWidth,
      imageHeight: og.imageHeight,
    }));
  });

  const listUrl = 'https://kuber.studio/projects/';
  const active = projects.filter(p => !p.archived);
  const archived = projects.filter(p => p.archived);
  // Text only: the pictures and GIFs live on each project's own page.
  const item = p => `    <li><a class="t" href="/projects/${p.slug}/">${escapeHtml(p.title)}</a><p>${escapeHtml(plainSummary(p.description, 180))}${p.research ? ' · '+researchLink(p) : ''}</p></li>`;
  const listBody = `  <nav class="crumbs"><a href="/">kuber.studio</a> / projects</nav>
  <h1>Projects by Kuber Mehta</h1>
  <p>${active.length} projects, from coding agents and AI research to hardware hacks and games. Each one has its own page below;
  the <a href="/#/projects">interactive version</a> lives in the terminal on kuber.studio.</p>
  <ul class="list">
${active.map(item).join('\n')}
  </ul>${archived.length ? `
  <h2>Archive</h2>
  <ul class="list">
${archived.map(item).join('\n')}
  </ul>` : ''}`;
  fs.writeFileSync(path.join(outDir, 'index.html'), pageShell({
    title: 'Projects — Kuber Mehta',
    description: plainSummary(`${active.length} projects by Kuber Mehta: ${active.slice(0, 6).map(p => p.title).join(', ')} and more.`),
    canonical: listUrl,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Projects by Kuber Mehta',
      url: listUrl,
      author: person,
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: projects.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `https://kuber.studio/projects/${p.slug}/`, name: p.title })),
      },
    },
    body: listBody,
    type: 'website',
  }));
  console.log(`✅ Wrote ${projects.length} project pages + /projects/ index`);
}

// ---------------------------------------------------------------------------
// <head> SEO block: title, description, Open Graph, Twitter, JSON-LD.
// Generated from profileData.seo so the copy lives in one place and the age is
// always computed from birthDate (a weekly rebuild keeps it current).
// ---------------------------------------------------------------------------

function buildSeoHead() {
  const seo = profileData.seo || {};
  const age = getAge(profileData.birthDate);
  const fill = s => String(s || '').replace(/\{age\}/g, String(age));
  const site = 'https://kuber.studio/';
  const image = 'https://kuber.studio/embed-image.png';
  const headshot = 'https://kuber.studio/kuber-mehta.jpg';
  const title = fill(seo.title) || `Kuber Mehta — ${profileData.title}`;
  const description = fill(seo.description);
  const ogTitle = fill(seo.og_title) || title;
  const ogDescription = fill(seo.og_description) || description;
  const today = new Date().toISOString().split('T')[0];

  const sameAs = [
    ...Object.values(profileData.socials || {}),
    ...(seo.same_as_extra || []),
  ].filter((v, i, a) => v && a.indexOf(v) === i);

  const person = {
    '@type': 'Person',
    '@id': 'https://kuber.studio/#person',
    name: profileData.name,
    alternateName: 'kuberwastaken',
    url: site,
    image: { '@type': 'ImageObject', url: headshot, width: 800, height: 800, caption: profileData.name },
    description: fill(seo.person_description) || description,
    jobTitle: seo.job_title,
    ...(seo.employer ? { worksFor: { '@type': 'Organization', name: seo.employer.name, url: seo.employer.url } } : {}),
    birthDate: profileData.birthDate,
    homeLocation: { '@type': 'Place', name: profileData.location },
    alumniOf: (profileData.education || []).map(e => ({ '@type': 'CollegeOrUniversity', name: e.institution })),
    knowsAbout: seo.knows_about || [],
    sameAs,
  };
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfilePage',
        '@id': 'https://kuber.studio/#profile',
        url: site,
        name: title,
        description,
        inLanguage: 'en',
        dateModified: today,
        mainEntity: { '@id': 'https://kuber.studio/#person' },
        isPartOf: { '@id': 'https://kuber.studio/#website' },
      },
      person,
      {
        '@type': 'WebSite',
        '@id': 'https://kuber.studio/#website',
        url: site,
        name: 'kuber.studio',
        alternateName: "Kuber Mehta's website",
        inLanguage: 'en',
        publisher: { '@id': 'https://kuber.studio/#person' },
      },
      {
        '@type': 'Blog',
        '@id': 'https://kuber.studio/blog/#blog',
        name: 'MindDump',
        url: 'https://kuber.studio/blog/',
        description: "Kuber Mehta's blog: essays and notes on AI, technology and the things he builds.",
        author: { '@id': 'https://kuber.studio/#person' },
      },
    ],
  };

  const meta = (attr, key, value) => `  <meta ${attr}="${key}" content="${escapeHtml(value)}">`;
  return [
    `  <title>${escapeHtml(title)}</title>`,
    meta('name', 'description', description),
    meta('property', 'og:type', 'profile'),
    meta('property', 'og:site_name', 'kuber.studio'),
    meta('property', 'og:locale', 'en_US'),
    meta('property', 'og:url', site),
    meta('property', 'og:title', ogTitle),
    meta('property', 'og:description', ogDescription),
    meta('property', 'og:image', image),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('property', 'og:image:alt', seo.image_alt || ogTitle),
    meta('property', 'profile:first_name', 'Kuber'),
    meta('property', 'profile:last_name', 'Mehta'),
    meta('property', 'profile:username', 'kuberwastaken'),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:site', '@kuberwastaken'),
    meta('name', 'twitter:creator', '@kuberwastaken'),
    meta('name', 'twitter:title', ogTitle),
    meta('name', 'twitter:description', ogDescription),
    meta('name', 'twitter:image', image),
    meta('name', 'twitter:image:alt', seo.image_alt || ogTitle),
    `  <script type="application/ld+json">${JSON.stringify(graph)}</script>`,
  ].join('\n');
}

function updateSeoHead() {
  const marker = /<!-- SEO_HEAD_START -->[\s\S]*?<!-- SEO_HEAD_END -->/;
  [path.join(__dirname, '../index.html'), path.join(__dirname, '../build/index.html')].forEach(filePath => {
    if (!fs.existsSync(filePath)) return;
    const html = fs.readFileSync(filePath, 'utf8');
    if (!marker.test(html)) return;
    fs.writeFileSync(filePath, html.replace(marker, () => `<!-- SEO_HEAD_START -->\n${buildSeoHead()}\n  <!-- SEO_HEAD_END -->`));
    console.log(`✅ Updated SEO head in ${path.relative(path.join(__dirname, '..'), filePath)}`);
  });
}

/**
 * App routes that need a real file on GitHub Pages so they return 200 instead of
 * going through 404.html: a copy of the app's index.html at each path.
 */
const APP_ROUTES = ['tos'];
function updateAppRoutes() {
  const buildIndex = path.join(__dirname, '../build/index.html');
  if (!fs.existsSync(buildIndex)) return;
  const html = fs.readFileSync(buildIndex, 'utf8');
  APP_ROUTES.forEach(route => {
    const dir = path.join(__dirname, '../build', route);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'),
      html.replace('<link rel="canonical" href="https://kuber.studio/">', `<link rel="canonical" href="https://kuber.studio/${route}/">`));
  });
  console.log(`✅ App routes served as real pages: ${APP_ROUTES.map(r => '/' + r).join(', ')}`);
}

/** Last commit date (YYYY-MM-DD) touching any of `paths`, or null outside git. */
function gitDate(paths) {
  try {
    const { execFileSync } = require('child_process');
    const out = execFileSync('git', ['log', '-1', '--format=%cs', '--', ...paths], {
      cwd: path.join(__dirname, '..'), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(out) ? out : null;
  } catch {
    return null;
  }
}

/**
 * sitemap.xml: real pages on kuber.studio only. No #/ routes (search engines
 * drop the fragment, so they're all the homepage), no other hosts (subdomains
 * need their own sitemaps), no .txt/.json (linked from <head> instead).
 * lastmod is the date the page's source last changed; omitted when unknown.
 */
function updateSitemap() {
  const base = 'https://kuber.studio';
  const homeDate = gitDate(['index.html', 'src', 'public', 'scripts/update-metadata.cjs']);
  const projectsDate = gitDate(['src/data/projects.json', 'scripts/update-metadata.cjs']);

  const urls = [
    { loc: `${base}/`, lastmod: homeDate, images: [
      { loc: `${base}/kuber-mehta.jpg`, title: 'Kuber Mehta' },
      { loc: `${base}/embed-image.png`, title: "kuber.studio — Kuber Mehta's terminal website" },
    ] },
    { loc: `${base}/projects/`, lastmod: projectsDate },
    ...projectsData.map(p => ({ loc: `${base}/projects/${projectSlug(p.title)}/`, lastmod: projectsDate })),
    { loc: `${base}/tos/`, lastmod: gitDate(['src/components/ToS.js']) },
    { loc: `${base}/blog/` },
    { loc: `${base}/math/` },
    { loc: `${base}/picogpt/` }, // its project entry has no website link
  ];

  // Project sites hosted under kuber.studio paths (e.g. /planethunt/); subdomains are other hosts
  projectsData.forEach(p => {
    if (!p.website) return;
    let u;
    try { u = new URL(p.website); } catch { return; }
    if (u.hostname !== 'kuber.studio' || u.pathname === '/' || u.pathname.startsWith('/blog')) return;
    urls.push({ loc: `${base}${u.pathname.endsWith('/') ? u.pathname : u.pathname + '/'}` });
  });

  const seen = new Set();
  const unique = urls.filter(u => (seen.has(u.loc) ? false : seen.add(u.loc)));
  const xmlEsc = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const body = unique.map(u => {
    const images = (u.images || []).map(img => `
    <image:image>
      <image:loc>${xmlEsc(img.loc)}</image:loc>
      <image:title>${xmlEsc(img.title)}</image:title>
    </image:image>`).join('');
    return `  <url>
    <loc>${xmlEsc(u.loc)}</loc>${u.lastmod ? `
    <lastmod>${u.lastmod}</lastmod>` : ''}${images}
  </url>`;
  }).join('\n');

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${body}
</urlset>
`;

  fs.writeFileSync(path.join(__dirname, '../public/sitemap.xml'), sitemapXml);
  console.log(`✅ Updated public/sitemap.xml (${unique.length} URLs)`);
  const buildPath = path.join(__dirname, '../build/sitemap.xml');
  if (fs.existsSync(path.dirname(buildPath))) {
    fs.writeFileSync(buildPath, sitemapXml);
    console.log('✅ Updated build/sitemap.xml');
  }
}

async function main() {
  console.log('🔄 Updating metadata files...');

  try {
    const blogPosts = await fetchBlogPosts();
    await updateLlmsTxt(blogPosts);
    updateProfileJson();
    updateProfileMd();
    updateSitemap();
    await updateStaticFallback(blogPosts);
    updateSeoHead();
    updateProjectPages();
    updateAppRoutes();
    console.log('✅ All metadata files updated successfully!');
  } catch (error) {
    console.error('❌ Error updating metadata files:', error);
    process.exit(1);
  }
}

// Run the script
if (require.main === module) {
  main();
}

module.exports = { updateLlmsTxt, updateProfileJson, updateProfileMd, updateSitemap, updateStaticFallback, fetchBlogPosts };
