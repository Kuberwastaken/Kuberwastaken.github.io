// Counts which commands visitors run, as Google Analytics events named cmd_<name>.
// Only names on this list are sent: never arguments, file names or anything else typed.

const TRACKED = new Set([
  'help', 'who', 'skills', 'projects', 'blog', 'resume', 'games', 'email', 'linkedin', 'twitter', 'github',
  'youtube', 'discord', 'neofetch', 'claude', 'codex', 'doom', 'shell', 'backdooms', 'snake', 'tetris', '2048',
  'flappybird', 'gameoflife', 'calculator', 'theme', 'hackermode', 'secret',
  'ls', 'cat', 'git', 'gh', 'node', 'npm', 'npx', 'python', 'vi', 'nano', 'curl', 'ssh', 'seed', 'serve', 'ping',
]);

const ALIASES = {
  w: 'who', s: 'skills', sk: 'skills', pj: 'projects', b: 'blog', cv: 'resume', g: 'games', em: 'email',
  li: 'linkedin', yt: 'youtube', ds: 'discord', nf: 'neofetch', thebackdooms: 'backdooms', 'claude-code': 'claude',
  zsh: 'shell', bash: 'shell', sh: 'shell', os: 'shell', terminal: 'shell',
  themes: 'theme', background: 'theme', bg: 'theme', python3: 'python', vim: 'vi',
};

export function trackCommand(line) {
  const first = String(line).trim().toLowerCase().split(/\s+/)[0];
  const name = Object.hasOwn(ALIASES, first) ? ALIASES[first] : first;
  if (TRACKED.has(name) && typeof window.gtag === 'function') window.gtag('event', `cmd_${name}`);
}
