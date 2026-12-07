/**
 * What visitors find in ~ when they type `ls`.
 *
 * Written once per browser, then again only when the content changes. Files someone
 * deleted stay deleted, and a file of theirs with the same name is never replaced
 * on the first run.
 */
import projects from './data/projects.json';

const HOME = '/home/user';
/** The site's profile.md, refreshed at every load (system.ts). ~/about.md links here. */
export const PROFILE_PATH = `${HOME}/.kuber/profile.md`;
const MARKER = `${HOME}/.kuber/home-files`;

interface SeedFs {
  readFile(path: string, encoding?: 'utf8'): Promise<string | Uint8Array>;
  writeFile(path: string, data: string | Uint8Array): Promise<void>;
  mkdir(path: string, options?: { recursive?: boolean }): Promise<void>;
  symlink(target: string, path: string): Promise<void>;
  exists(path: string): Promise<boolean>;
}

const README = `Hi! This is a real filesystem, saved in your browser.

  cat about.md           who I am
  ls projects            things I've built
  cat projects/doomme.md

  claude, codex          coding agents, right here
  doom                   yes
  help                   everything else

Make files, break things. Nobody else sees them.
`;

interface Project { title: string; description: string; website?: string; github?: string }

function files(): Record<string, string> {
  const out: Record<string, string> = { 'README.txt': README };
  for (const p of projects as Project[]) {
    const slug = p.title.toLowerCase().replace(/\(.*?\)/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const links = [p.website && `Site: ${p.website}`, p.github && `Code: ${p.github}`].filter(Boolean).join('\n');
    out[`projects/${slug}.md`] = `# ${p.title}\n\n${p.description}\n${links ? `\n${links}\n` : ''}`;
  }
  return out;
}

function hash(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

export async function seedHome(fs: SeedFs): Promise<void> {
  const want = files();
  const version = hash(JSON.stringify(want));
  let before: { version: string; names: string[] } | null = null;
  try { before = JSON.parse((await fs.readFile(MARKER, 'utf8')) as string); } catch { /* first visit */ }
  if (before?.version === version) return;

  await fs.mkdir(`${HOME}/.kuber`, { recursive: true });
  if (!before || (await fs.exists(`${HOME}/projects`))) {
    await fs.mkdir(`${HOME}/projects`, { recursive: true });
    for (const [name, text] of Object.entries(want)) {
      const there = await fs.exists(`${HOME}/${name}`);
      // Ours and still there: update. Never written before and free: add. Otherwise leave it alone.
      if (before?.names.includes(name) ? there : !there) await fs.writeFile(`${HOME}/${name}`, text);
    }
  }
  if (!before && !(await fs.exists(`${HOME}/about.md`))) await fs.symlink(PROFILE_PATH, `${HOME}/about.md`);
  await fs.writeFile(MARKER, JSON.stringify({ version, names: Object.keys(want) }));
}
