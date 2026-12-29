/**
 * The website's own commands (who, skills, projects, blog, snake…) for shell tabs.
 * The page prompt has its own versions in components/Terminal.js; without these,
 * a zsh tab would only know the Unix side.
 *
 *   text:  printed in the tab, with clickable links
 *   links: open the same URL as the page command
 *   page:  need the page (games, themes, neofetch), so they switch to it and run there
 */
import type { Command, CommandContext, CommandRegistry } from './index';
import profile from '../data/profile.json';
import projects from '../data/projects.json';
import { SKILLS_INTRO } from '../constants/skillsBar';
import { C, link, wrapVisible } from '../tui';

const title = (s: string) => `${C.bold}${C.accent}${s}${C.reset}`;
const url = (href: string, text: string) => link(href, `${C.accent}${text}${C.reset}`);

/** The small HTML subset used in profile.json, as terminal text. */
function htmlToAnsi(html: string): string {
  return html
    .replace(/\s*\n\s*/g, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<a\b[^>]*\bhref="(https?:[^"]+)"[^>]*>(.*?)<\/a>/gi, (_, href, text) => url(href, text))
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
    .trim();
}

function print(ctx: CommandContext, text: string, indent = ''): void {
  const cols = Math.min(100, (ctx.terminal?.getSize().cols || 80) - 1);
  for (const line of text.split('\n')) {
    for (const part of wrapVisible(line, Math.max(20, cols - indent.length))) ctx.stdout += `${indent}${part}\n`;
  }
}

const command = (name: string, description: string, run: (ctx: CommandContext) => number | void): Command => ({
  name, description, async exec(ctx) { return run(ctx) || 0; },
});

const who = command('who', 'About Kuber', (ctx) => {
  const { bio } = profile;
  print(ctx, title(profile.name));
  for (const part of [bio.intro, bio.education, bio.projects_highlight, bio.blog_highlight, bio.history, bio.fun_fact, bio.outro]) {
    if (part) { ctx.stdout += '\n'; print(ctx, htmlToAnsi(part)); }
  }
});

const skills = command('skills', 'What Kuber likes working with', (ctx) => {
  print(ctx, htmlToAnsi(SKILLS_INTRO));
  for (const [category, items] of Object.entries(profile.skills)) {
    ctx.stdout += '\n';
    print(ctx, title(category.toLowerCase()));
    print(ctx, items.map((s) => s.name).join(` ${C.dim}·${C.reset} `), '  ');
  }
});

const projectsCmd = command('projects', "Kuber's projects", (ctx) => {
  for (const p of projects as Array<{ title: string; description?: string; website?: string; github?: string; archived?: boolean }>) {
    if (p.archived) continue;
    const links = [p.website && url(p.website, 'site'), p.github && url(p.github, 'code')].filter(Boolean).join(' · ');
    print(ctx, `${title(p.title)}${links ? `  ${links}` : ''}`);
    print(ctx, htmlToAnsi((p.description || '').replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>')), '  ');
    ctx.stdout += '\n';
  }
  print(ctx, `All of them: ${url('https://kuber.studio/projects/', 'kuber.studio/projects')}`);
});

const GAMES: Array<[string, string]> = [
  ['doom', 'DOOM (1993), in its own tab'],
  ['backdooms', 'the DOOM-inspired game that fits in a QR code'],
  ['snake', 'Snake'],
  ['tetris', 'Tetris'],
  ['2048', '2048'],
  ['flappybird', 'Flappy Bird'],
  ['gameoflife', "Kuber's Game of Life"],
];
const games = command('games', 'Games you can play here', (ctx) => {
  for (const [name, what] of GAMES) print(ctx, `${C.accent}${name.padEnd(12)}${C.reset}${what}`);
});

const opens = (name: string, href: string, what: string): Command => command(name, `Open ${what}`, (ctx) => {
  window.open(href, '_blank');
  // Printed too: a popup blocker may have stopped the new tab
  ctx.stdout = `Opening ${what}: ${url(href, href.replace(/^(https:\/\/(www\.)?|mailto:)/, ''))}\n`;
});

const searches = (name: string, what: string, base: string): Command => command(name, `Search ${what}`, (ctx) => {
  if (!ctx.args.length) { ctx.stderr = `usage: ${name} QUERY\n`; return 1; }
  const href = base + encodeURIComponent(ctx.args.join(' '));
  window.open(href, '_blank');
  ctx.stdout = `Searching ${what}: ${url(href, ctx.args.join(' '))}\n`;
});

const onPage = (name: string, description: string): Command => command(name, description, (ctx) => {
  (window as any).__kuber?.runOnPage?.([name, ...ctx.args].join(' '));
  ctx.stdout = `${C.dim}↖ running on the kuber@profile tab${C.reset}\n`;
});

const alias = (name: string, cmd: Command): Command => ({ ...cmd, name });

export function registerSiteCommands(commands: CommandRegistry): void {
  const { socials, email } = profile;
  const blog = opens('blog', 'https://kuber.studio/blog/', 'the blog');
  const resume = opens('resume', 'https://resume.kuber.studio/', 'the resume');
  const mail = opens('email', `mailto:${email}`, 'an email to Kuber');
  const linkedin = opens('linkedin', socials.linkedin, 'LinkedIn');
  const youtube = opens('youtube', socials.youtube, 'YouTube');
  const discord = opens('discord', 'https://discord.com/users/1296085958374068316', 'Discord');
  const math = opens('math', 'https://kuber.studio/math/', 'math');
  const misc = command('misc', 'Games, utilities and searches', (ctx) => {
    for (const [name, what] of GAMES) print(ctx, `${C.accent}${name.padEnd(12)}${C.reset}${what}`);
    ctx.stdout += '\n';
    for (const name of ['calculator', 'qr-generator', 'password-generator', 'github-feed', 'neofetch', 'theme', 'hackermode', 'google', 'youtube', 'wiki', 'chatgpt', 'perplexity']) print(ctx, `${C.accent}${name}${C.reset}`);
  });
  const backdooms = opens('backdooms', 'https://kuber.studio/backdooms/', 'The Backdooms');
  const wiki = searches('wiki', 'Wikipedia', 'https://wikipedia.org/w/index.php?search=');
  const chatgpt = searches('chatgpt', 'ChatGPT', 'https://chatgpt.com/?q=');
  const perplexity = searches('perplexity', 'Perplexity', 'https://www.perplexity.ai/?q=');
  const neofetch = onPage('neofetch', 'System info card');

  const all: Command[] = [
    skills, alias('sk', skills), alias('s', skills),
    projectsCmd, alias('pj', projectsCmd),
    games, alias('g', games), math, alias('m', math), misc, alias('miscellaneous', misc),
    blog, alias('b', blog), resume,
    mail, alias('em', mail), linkedin, alias('li', linkedin), youtube, alias('yt', youtube), discord, alias('ds', discord),
    opens('github', socials.github, 'GitHub'), opens('twitter', socials.twitter, 'Twitter'),
    opens('tos', `${location.origin}/tos/`, 'the Terms of Service'), backdooms, alias('thebackdooms', backdooms),
    searches('google', 'Google', 'https://www.google.com/search?q='), wiki, alias('wikipedia', wiki),
    chatgpt, alias('gpt', chatgpt), perplexity, alias('perp', perplexity),
    neofetch, alias('nf', neofetch),
    onPage('snake', 'Play Snake'), onPage('tetris', 'Play Tetris'), onPage('2048', 'Play 2048'),
    onPage('flappybird', 'Play Flappy Bird'), onPage('gameoflife', "Kuber's Game of Life"),
    onPage('calculator', 'Calculator'), onPage('qr-generator', 'Make a QR code'),
    onPage('password-generator', 'Make a password'), onPage('github-feed', "Kuber's GitHub activity"),
    onPage('ascii-selfie', 'Kuber in ASCII'), onPage('hackermode', 'Toggle hackermode'), onPage('secret', '???'),
    onPage('theme', 'Change the page background'), onPage('themes', 'Change the page background'),
    onPage('background', 'Change the page background'),
  ];
  // Never replace a real program of the same name
  for (const cmd of all) if (!commands.get(cmd.name)) commands.register(cmd);

  // Names that are also Unix/OS commands: typed bare at a prompt they mean the site's
  // version, like on the page; with arguments or in a pipe, the original.
  for (const [name, site] of [['who', who], ['w', who], ['cv', resume]] as Array<[string, Command]>) {
    const original = commands.get(name);
    commands.register({
      name,
      description: original?.description || site.description,
      exec: (ctx) => (original && (ctx.args.length || ctx.stdoutIsTTY === false) ? original : site).exec(ctx),
    });
  }
}
