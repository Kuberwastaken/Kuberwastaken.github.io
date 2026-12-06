// Run in CI after the build, before publishing.
//
// Vite names files in assets/ by content hash, and publishing replaces the whole
// gh-pages branch. A tab opened before a deploy would then get a 404 for anything
// it loads later (the OS chunk, for example). This copies the assets of the last
// few deploys into the new build so already-open tabs keep working.
//
// Each deploy lists the files it built itself in assets/deploy-files.txt, so
// files carried over from older deploys expire instead of piling up forever.

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const KEEP_DEPLOYS = 15;
const LIST = 'deploy-files.txt';
const REF = 'refs/remotes/origin/gh-pages';
const assetsDir = path.join(__dirname, '../build/assets');

const git = (...args) => execFileSync('git', args, {
  cwd: path.join(__dirname, '..'), maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'],
});

const own = fs.readdirSync(assetsDir).filter(f => f !== LIST);
fs.writeFileSync(path.join(assetsDir, LIST), own.join('\n') + '\n');

let commits = [];
try {
  git('fetch', `--depth=${KEEP_DEPLOYS}`, 'origin', `+refs/heads/gh-pages:${REF}`);
  commits = git('log', `-${KEEP_DEPLOYS}`, '--format=%H', REF).toString().trim().split('\n').filter(Boolean);
} catch (e) {
  // Never block a deploy over this
  console.warn('⚠️ Could not read earlier deploys, publishing without their assets:', e.message);
}

let kept = 0;
for (const commit of commits) {
  const files = git('ls-tree', '--name-only', commit, 'assets/').toString().trim().split('\n')
    .filter(Boolean).map(f => path.posix.basename(f));
  const built = files.includes(LIST)
    ? new Set(git('show', `${commit}:assets/${LIST}`).toString().trim().split('\n'))
    : new Set(files); // deploys from before this script only contain their own files
  for (const file of files) {
    const target = path.join(assetsDir, file);
    if (file === LIST || !built.has(file) || fs.existsSync(target)) continue;
    fs.writeFileSync(target, git('show', `${commit}:assets/${file}`));
    kept++;
  }
}
console.log(`✅ ${own.length} new assets, ${kept} kept from the last ${commits.length} deploys`);
