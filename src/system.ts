// Console capture - must be first before any other code runs (bounded ring buffer)
import { queryConsole, clearConsoleLog } from './console-log';

// Old capture API, kept as a view over the bounded log (console command, clip-report)
Object.defineProperty(window, '__kuberCapturedMessages', {
  configurable: true,
  get: () => queryConsole({ limit: 100000, maxBytes: 1e9 }).entries
    .map((e) => ({ type: e.level, message: e.count > 1 ? `${e.text} (×${e.count})` : e.text, timestamp: e.t })),
});
(window as any).__kuberClearMessages = clearConsoleLog;

import '@xterm/xterm/css/xterm.css';
import { FileSystem } from './filesystem';
import { Shell } from './shell';
import { CommandRegistry, Command } from './commands/index';
import { registry } from './registry';
import { lazyCommand } from './utils/lazy-command';
import { shellBuiltins } from './commands/shell-builtins';
import { kuberCmds } from './commands/kuber-cmds';
import { gitCmd } from './commands/git';
import { grepCmd } from './commands/grep';
import { sedCmd } from './commands/sed';
import { fetchCmd, curlCmd } from './commands/fetch';
import { globCmd } from './commands/glob';
import { jsEvalCmd, nodeCmd } from './commands/jseval';
import { npmCmd } from './commands/npm';
import { npxCmd } from './commands/npx';
import { viCmd } from './commands/vi';
import { uploadCmd, downloadCmd, kuberConfigCmd } from './commands/upload';
import { sourceCmd, dotCmd } from './commands/source';
import { jobsCmd, fgCmd, bgCmd, waitCmd } from './commands/jobs';
import { hcCmd } from './commands/hc';
import { testCmd } from './commands/test';
import { reloadCmd } from './commands/reload';
import { serveCmd, serversCmd } from './commands/serve';
import { clipReportCmd } from './commands/clip-report';
import { remoteCmd } from './commands/remote';
import { hudCmd } from './commands/hud';
import { faviconCmd } from './commands/favicon';
import { historyCmd } from './commands/history';
import { consoleCmd } from './commands/console';
import { rgCmd } from './commands/rg';
import { spawnCmd } from './commands/spawn';
import { scCmd, claudeWindowCmd } from './commands/sc';
import { claudeCmd } from './commands/claude';
import { pbcopyCmd, xclipCmd, wlCopyCmd } from './commands/pbcopy';

import { cwCmd } from './commands/cw';
import { setupCmd } from './commands/setup';
import { psCmd, killCmd } from './commands/ps';
import { htmlCmd, imgCmd } from './commands/html';
import { dougCmd } from './commands/doug';
import { becomeCmd, unbecomeCmd } from './commands/become';
import { pageCmd } from './commands/page';
import { titleCmd } from './commands/title';

import { mkTempCmd } from './commands/mktemp';
import { tputCmd } from './commands/tput';
import { sttyCmd } from './commands/stty';
import { gzipCmd, gunzipCmd } from './commands/gzip';
import { wgetCmd } from './commands/wget';
import { pgrepCmd, pkillCmd } from './commands/pgrep';
import { nprocCmd } from './commands/nproc';
import { getconfCmd } from './commands/getconf';
import { iconvCmd } from './commands/iconv';
import { speakCmd } from './commands/speak';
import { listenCmd } from './commands/listen';
import { notifyCmd } from './commands/notify';
import { cameraCmd } from './commands/camera';
import { cvCmd } from './commands/cv';
import { spiritCmd } from './commands/spirit';
// wasi and pkg are lazy-loaded (pulls in ~960-line wasi-runtime.ts)
import { processTable } from './process-table';
import { iframeServer } from './iframe-server';
import { unixCommands } from './commands/unix';
import { registerSiteCommands } from './commands/site';
import { installNodeGlobals } from './node-compat/globals';
import { KuberTerminal } from './terminal';


import { initMobileInput } from './mobile-input';


import { initFileAssociations } from './file-associations';
import { setActiveTerminal } from './active-terminal';


import { CLAUDE_BRIEF, CODEX_BRIEF, RETIRED_HOME_FILES, KUBER_CONTEXT_PATH, buildKuberContext } from './claude-md-seed';
import { PROFILE_PATH, seedHome } from './home-seed';
import { getKuberOrigin } from './utils/kuber-origin';

import { installSystemTheme } from './system-theme';
import { createTerminalWindow, PAGE_TAB } from './terminal-window';
import { type TileNode, type Rect, type Side, leaf, leafIds, contains, removeLeaf, replaceLeaf, swapLeaves, splitAt, computeLayout, setRatio, half } from './tiling';

/**
 * Register a command in both the CommandRegistry (for execution) and
 * the ModuleRegistry (for hot-reload capability).
 */
function registerCommand(commands: CommandRegistry, cmd: Command, sourcePath?: string): void {
  commands.register(cmd);
  registry.register(`commands/${cmd.name}`, cmd, sourcePath);
}

export interface OutputSink {
  out(text: string): void;
  err(text: string): void;
}

export interface SystemHandle {
  fs: FileSystem;
  shell: Shell;
  commands: CommandRegistry;
  /** True once `name` is a command the OS knows (builtin, registered, or on PATH). */
  hasCommand(name: string): boolean;
  /** Run one command line. Line-mode output goes to `sink`; full-screen programs take over the overlay. */
  run(line: string, sink: OutputSink, opts?: { cols?: number }): Promise<number>;
  /** Open the full-screen terminal with a live prompt until the user types `exit`. */
  openShell(): Promise<void>;
  /** Interrupt the running command (Ctrl+C from the page). */
  interrupt(): void;
  /** Tab-completion candidates for the last word of `line`. */
  complete(line: string): Promise<string[]>;
}

export async function bootSystem(): Promise<SystemHandle> {
  installNodeGlobals();
  navigator.storage?.persist?.().catch(() => {});

  const fs = new FileSystem();
  await fs.init();
  try {
    await fs.mkdir('/home/user/.claude', { recursive: true });
    await fs.mkdir('/home/user/.codex', { recursive: true });
    // Instructions for Claude Code (user memory, loaded in every folder) and Codex
    await fs.writeFile('/home/user/.claude/CLAUDE.md', CLAUDE_BRIEF);
    await fs.writeFile('/home/user/.codex/instructions.md', CODEX_BRIEF);
    for (const old of RETIRED_HOME_FILES) { try { await fs.unlink(old); } catch { /* not there */ } }
    await seedHome(fs);
  } catch {}
  // About-Kuber file for agents, rebuilt from the deployed /profile.md (which the
  // build regenerates from src/data). In the background: boot doesn't wait on it,
  // and if the fetch fails the previous copy stays.
  (async () => {
    let profile: string | null = null;
    try {
      const resp = await fetch(`${import.meta.env.BASE_URL}profile.md`, { cache: 'no-cache' });
      if (resp.ok && !(resp.headers.get('content-type') || '').includes('text/html')) profile = await resp.text();
    } catch { /* offline */ }
    const exists = await fs.exists(KUBER_CONTEXT_PATH).catch(() => false);
    if (!profile && exists) return;
    await fs.mkdir(KUBER_CONTEXT_PATH.slice(0, KUBER_CONTEXT_PATH.lastIndexOf('/')), { recursive: true });
    await fs.writeFile(KUBER_CONTEXT_PATH, buildKuberContext(profile));
    if (profile) await fs.writeFile(PROFILE_PATH, profile);
  })().catch((e) => console.warn('[system] could not write Kuber context:', e?.message || e));
  initFileAssociations();

  const commands = new CommandRegistry();

  // Register Unix commands (standard coreutils)
  for (const cmd of unixCommands) {
    commands.register(cmd);
  }

  // Register shell builtins (cd, export, help, command, sh, bash, grep/sed/diff overrides)
  commands.registerAll(shellBuiltins);

  // Register Kuber-specific commands (rm, ln, uname, which, type, etc.)
  commands.registerAll(kuberCmds);

  // Register additional Kuber commands
  // These are registered in both CommandRegistry and ModuleRegistry for hot-reload
  registerCommand(commands, gitCmd, 'src/commands/git.ts');
  registerCommand(commands, grepCmd, 'src/commands/grep.ts');
  registerCommand(commands, sedCmd, 'src/commands/sed.ts');
  registerCommand(commands, fetchCmd, 'src/commands/fetch.ts');
  registerCommand(commands, curlCmd, 'src/commands/fetch.ts');
  registerCommand(commands, globCmd, 'src/commands/glob.ts');
  registerCommand(commands, jsEvalCmd, 'src/commands/jseval.ts');
  registerCommand(commands, nodeCmd, 'src/commands/jseval.ts');
  registerCommand(commands, npmCmd, 'src/commands/npm.ts');
  registerCommand(commands, npxCmd, 'src/commands/npx.ts');
  registerCommand(commands, lazyCommand('build', 'Bundle TypeScript/JavaScript using esbuild-wasm',
    () => import('./commands/build').then(m => m.buildCmd)), 'src/commands/build.ts');
  registerCommand(commands, viCmd, 'src/commands/vi.ts');
  registerCommand(commands, lazyCommand('nano', 'Simple text editor (Ctrl+O save, Ctrl+X exit)',
    () => import('./commands/nano').then(m => m.nanoCmd)), 'src/commands/nano.ts');
  registerCommand(commands, uploadCmd, 'src/commands/upload.ts');
  registerCommand(commands, downloadCmd, 'src/commands/upload.ts');
  registerCommand(commands, kuberConfigCmd, 'src/commands/upload.ts');
  registerCommand(commands, sourceCmd, 'src/commands/source.ts');
  registerCommand(commands, dotCmd, 'src/commands/source.ts');
  registerCommand(commands, jobsCmd, 'src/commands/jobs.ts');
  registerCommand(commands, fgCmd, 'src/commands/jobs.ts');
  registerCommand(commands, bgCmd, 'src/commands/jobs.ts');
  registerCommand(commands, waitCmd, 'src/commands/jobs.ts');
  registerCommand(commands, hcCmd, 'src/commands/hc.ts');
  registerCommand(commands, testCmd, 'src/commands/test.ts');
  registerCommand(commands, reloadCmd, 'src/commands/reload.ts');
  registerCommand(commands, lazyCommand('termcast', 'Record terminal sessions in asciicast format',
    () => import('./commands/termcast').then(m => m.termcastCmd)), 'src/commands/termcast.ts');
  registerCommand(commands, serveCmd, 'src/commands/serve.ts');
  registerCommand(commands, serversCmd, 'src/commands/serve.ts');
  registerCommand(commands, lazyCommand('image', 'Manage kuber images (filesystem snapshots)',
    () => import('./commands/image').then(m => m.imageCmd)), 'src/commands/image.ts');
  registerCommand(commands, clipReportCmd, 'src/commands/clip-report.ts');
  registerCommand(commands, lazyCommand('seed', 'Export Kuber state (seed [blob|gif|html] [subdomain])',
    () => import('./commands/seed').then(m => m.seedCmd)), 'src/commands/seed.ts');
  registerCommand(commands, remoteCmd, 'src/commands/remote.ts');
  registerCommand(commands, hudCmd, 'src/commands/hud.ts');
  registerCommand(commands, faviconCmd, 'src/commands/favicon.ts');
  registerCommand(commands, historyCmd, 'src/commands/history.ts');
  registerCommand(commands, consoleCmd, 'src/commands/console.ts');
  registerCommand(commands, rgCmd, 'src/commands/rg.ts');
  registerCommand(commands, lazyCommand('mcp', 'MCP Streamable HTTP client',
    () => import('./commands/mcp-client').then(m => m.mcpCmd)), 'src/commands/mcp-client.ts');
  registerCommand(commands, lazyCommand('group', 'Encrypted group networking',
    () => import('./commands/group').then(m => m.groupCmd)), 'src/commands/group.ts');
  registerCommand(commands, spawnCmd, 'src/commands/spawn.ts');
  registerCommand(commands, claudeCmd, 'src/commands/claude.ts');
  registerCommand(commands, lazyCommand('codex', 'Run OpenAI Codex (ChatGPT plan or API key)',
    () => import('./commands/codex').then(m => m.codexCmd)), 'src/commands/codex.ts');
  registerCommand(commands, lazyCommand('relay', 'Use a relay on this computer (for Codex on a ChatGPT plan)',
    () => import('./commands/relay').then(m => m.relayCmd)), 'src/commands/relay.ts');
  registerCommand(commands, lazyCommand('ping', 'Measure round-trip time to a host (over HTTPS)',
    () => import('./commands/ping').then(m => m.pingCmd)), 'src/commands/ping.ts');
  registerCommand(commands, lazyCommand('doom', 'Play DOOM (1993) in a tab',
    () => import('./commands/doom').then(m => m.doomCmd)), 'src/commands/doom.ts');
  registerCommand(commands, pbcopyCmd, 'src/commands/pbcopy.ts');
  registerCommand(commands, xclipCmd, 'src/commands/pbcopy.ts');
  registerCommand(commands, wlCopyCmd, 'src/commands/pbcopy.ts');
  registerCommand(commands, claudeWindowCmd, 'src/commands/sc.ts');
  registerCommand(commands, scCmd, 'src/commands/sc.ts');
  registerCommand(commands, cwCmd, 'src/commands/cw.ts');
  registerCommand(commands, setupCmd, 'src/commands/setup.ts');
  registerCommand(commands, psCmd, 'src/commands/ps.ts');
  registerCommand(commands, killCmd, 'src/commands/ps.ts');
  registerCommand(commands, htmlCmd, 'src/commands/html.ts');
  registerCommand(commands, imgCmd, 'src/commands/html.ts');
  registerCommand(commands, dougCmd, 'src/commands/doug.ts');
  registerCommand(commands, becomeCmd, 'src/commands/become.ts');
  registerCommand(commands, unbecomeCmd, 'src/commands/become.ts');
  registerCommand(commands, pageCmd, 'src/commands/page.ts');
  registerCommand(commands, titleCmd, 'src/commands/title.ts');

  registerCommand(commands, lazyCommand('gh', 'GitHub CLI',
    () => import('./commands/gh').then(m => m.ghCmd)), 'src/commands/gh.ts');
  registerCommand(commands, lazyCommand('x86', 'Run x86-64 ELF binaries',
    () => import('./commands/x86').then(m => m.x86Cmd)), 'src/commands/x86.ts');
  registerCommand(commands, mkTempCmd, 'src/commands/mktemp.ts');
  registerCommand(commands, lazyCommand('jq', 'JSON processor',
    () => import('./commands/jq').then(m => m.jqCmd)), 'src/commands/jq.ts');
  registerCommand(commands, tputCmd, 'src/commands/tput.ts');
  registerCommand(commands, sttyCmd, 'src/commands/stty.ts');
  registerCommand(commands, gzipCmd, 'src/commands/gzip.ts');
  registerCommand(commands, gunzipCmd, 'src/commands/gzip.ts');
  registerCommand(commands, wgetCmd, 'src/commands/wget.ts');
  registerCommand(commands, pgrepCmd, 'src/commands/pgrep.ts');
  registerCommand(commands, pkillCmd, 'src/commands/pgrep.ts');
  registerCommand(commands, nprocCmd, 'src/commands/nproc.ts');
  registerCommand(commands, getconfCmd, 'src/commands/getconf.ts');
  registerCommand(commands, lazyCommand('ed', 'Line editor',
    () => import('./commands/ed').then(m => m.edCmd)), 'src/commands/ed.ts');
  registerCommand(commands, iconvCmd, 'src/commands/iconv.ts');
  registerCommand(commands, lazyCommand('zip', 'Create ZIP archives',
    () => import('./commands/zip').then(m => m.zipCmd)), 'src/commands/zip.ts');
  registerCommand(commands, lazyCommand('unzip', 'Extract ZIP archives',
    () => import('./commands/zip').then(m => m.unzipCmd)), 'src/commands/zip.ts');
  registerCommand(commands, lazyCommand('cc', 'C compiler (xcc/wcc)',
    () => import('./commands/cc').then(m => m.ccCmd)), 'src/commands/cc.ts');
  registerCommand(commands, lazyCommand('gcc', 'C compiler (alias for cc)',
    () => import('./commands/cc').then(m => m.gccCmd)), 'src/commands/cc.ts');

  // Lazy-loaded new capabilities (WASM runtimes from CDN)
  registerCommand(commands, lazyCommand('python', 'Python interpreter (Pyodide)',
    () => import('./commands/python').then(m => m.pythonCmd)), 'src/commands/python.ts');
  registerCommand(commands, lazyCommand('python3', 'Python 3 interpreter (Pyodide)',
    () => import('./commands/python').then(m => m.python3Cmd)), 'src/commands/python.ts');
  registerCommand(commands, lazyCommand('pip', 'Python package manager',
    () => import('./commands/python').then(m => m.pipCmd)), 'src/commands/python.ts');
  registerCommand(commands, lazyCommand('sqlite3', 'SQLite database engine',
    () => import('./commands/sqlite').then(m => m.sqlite3Cmd)), 'src/commands/sqlite.ts');
  registerCommand(commands, lazyCommand('finder', 'Visual file manager',
    () => import('./commands/finder').then(m => m.finderCmd)), 'src/commands/finder.ts');
  registerCommand(commands, lazyCommand('code', 'Rich code editor (CodeMirror)',
    () => import('./commands/code-editor').then(m => m.codeEditorCmd)), 'src/commands/code-editor.ts');
  registerCommand(commands, lazyCommand('monaco', 'VS Code editor (Monaco)',
    () => import('./commands/monaco-editor').then(m => m.monacoEditorCmd)), 'src/commands/monaco-editor.ts');
  registerCommand(commands, lazyCommand('mdview', 'Render markdown as formatted HTML',
    () => import('./commands/mdview').then(m => m.mdviewCmd)), 'src/commands/mdview.ts');
  registerCommand(commands, lazyCommand('builder', 'AI app builder (chat + live preview)',
    () => import('./commands/builder').then(m => m.builderCmd)), 'src/commands/builder.ts');
  registerCommand(commands, lazyCommand('ffmpeg', 'Video/audio processing (ffmpeg.wasm)',
    () => import('./commands/ffmpeg').then(m => m.ffmpegCmd)), 'src/commands/ffmpeg.ts');
  registerCommand(commands, lazyCommand('lua', 'Lua 5.4 interpreter (wasmoon)',
    () => import('./commands/lua').then(m => m.luaCmd)), 'src/commands/lua.ts');
  registerCommand(commands, lazyCommand('play', 'Auto-detect and run current project',
    () => import('./commands/play').then(m => m.playCmd)), 'src/commands/play.ts');
  registerCommand(commands, lazyCommand('psql', 'PostgreSQL database (PGlite)',
    () => import('./commands/postgres').then(m => m.psqlCmd)), 'src/commands/postgres.ts');
  registerCommand(commands, lazyCommand('convert', 'ImageMagick image conversion (magick-wasm)',
    () => import('./commands/magick').then(m => m.convertCmd)), 'src/commands/magick.ts');
  registerCommand(commands, lazyCommand('magick', 'ImageMagick (magick-wasm)',
    () => import('./commands/magick').then(m => m.magickCmd)), 'src/commands/magick.ts');
  registerCommand(commands, lazyCommand('wasi', 'Run WASM+WASI binaries',
    () => import('./commands/wasi').then(m => m.wasiCmd)), 'src/commands/wasi.ts');
  registerCommand(commands, lazyCommand('pkg', 'WASM package manager',
    () => import('./commands/pkg').then(m => m.pkgCmd)), 'src/commands/pkg.ts');
  registerCommand(commands, lazyCommand('xpkg', 'Binary (x86-64) package manager',
    () => import('./commands/xpkg').then(m => m.xpkgCmd)), 'src/commands/xpkg.ts');

  // Compression commands (lazy-loaded)
  registerCommand(commands, lazyCommand('bzip2', 'Compress files (bzip2)',
    () => import('./commands/bzip2').then(m => m.bzip2Cmd)), 'src/commands/bzip2.ts');
  registerCommand(commands, lazyCommand('bunzip2', 'Decompress bzip2 files',
    () => import('./commands/bzip2').then(m => m.bunzip2Cmd)), 'src/commands/bzip2.ts');
  registerCommand(commands, lazyCommand('xz', 'XZ compression (decompress only)',
    () => import('./commands/xz').then(m => m.xzCmd)), 'src/commands/xz.ts');
  registerCommand(commands, lazyCommand('unxz', 'Decompress XZ files',
    () => import('./commands/xz').then(m => m.unxzCmd)), 'src/commands/xz.ts');
  registerCommand(commands, lazyCommand('zstd', 'Zstandard compression (decompress only)',
    () => import('./commands/zstd').then(m => m.zstdCmd)), 'src/commands/zstd.ts');
  registerCommand(commands, lazyCommand('unzstd', 'Decompress Zstandard files',
    () => import('./commands/zstd').then(m => m.unzstdCmd)), 'src/commands/zstd.ts');

  // Web API commands (browser-native, no CDN deps)
  registerCommand(commands, speakCmd, 'src/commands/speak.ts');
  registerCommand(commands, listenCmd, 'src/commands/listen.ts');
  registerCommand(commands, notifyCmd, 'src/commands/notify.ts');
  registerCommand(commands, cameraCmd, 'src/commands/camera.ts');
  registerCommand(commands, cvCmd, 'src/commands/cv.ts');
  registerCommand(commands, spiritCmd, 'src/commands/spirit.ts');

  // TUI commands (lazy-loaded)
  registerCommand(commands, lazyCommand('top', 'Real-time process monitor',
    () => import('./commands/top').then(m => m.topCmd)), 'src/commands/top.ts');
  registerCommand(commands, lazyCommand('man', 'Manual pages',
    () => import('./commands/man').then(m => m.manCmd)), 'src/commands/man.ts');
  registerCommand(commands, lazyCommand('tmux', 'Terminal multiplexer',
    () => import('./commands/tmux').then(m => m.tmuxCmd)), 'src/commands/tmux.ts');
  registerCommand(commands, lazyCommand('systemctl', 'Control the system service manager',
    () => import('./commands/systemctl').then(m => m.systemctlCmd)), 'src/commands/systemctl.ts');
  registerCommand(commands, lazyCommand('crontab', 'Maintain crontab files',
    () => import('./commands/cron').then(m => m.crontabCmd)), 'src/commands/cron.ts');
  registerCommand(commands, lazyCommand('journalctl', 'Query the journal',
    () => import('./commands/cron').then(m => m.journalctlCmd)), 'src/commands/cron.ts');
  registerCommand(commands, lazyCommand('ssh', 'Connect to remote Kuber via WebRTC',
    () => import('./commands/ssh').then(m => m.sshCmd)), 'src/commands/ssh.ts');
  registerCommand(commands, lazyCommand('scp', 'Copy files over WebRTC',
    () => import('./commands/scp').then(m => m.scpCmd)), 'src/commands/scp.ts');

  // Subscribe to hot-reload events to update CommandRegistry
  registry.subscribe((name, newModule, oldModule) => {
    if (name.startsWith('commands/') && newModule) {
      const cmd = newModule as Command;
      commands.register(cmd); // Re-register updates the command
      console.log(`[HotReload] Updated command: ${cmd.name}`);
    }
  });

  // Create PATH shims for builtins so programs can discover them via `which`, `execFile`, etc.
  // This is how an OS advertises its commands — the PATH mechanism, not the builtin registry.
  const shimCommands = [
    'git', 'node', 'npm', 'npx', 'ls', 'cat', 'grep', 'sed', 'find', 'curl',
    'mkdir', 'rm', 'cp', 'mv', 'echo', 'touch', 'chmod', 'head', 'tail',
    'sort', 'uniq', 'wc', 'tr', 'tee', 'diff', 'env', 'which', 'test',
    'sh', 'bash', 'vi', 'nano', 'rg', 'esbuild',
    'mktemp', 'jq', 'tput', 'stty', 'gzip', 'gunzip', 'wget',
    'pgrep', 'pkill', 'nproc', 'getconf', 'ed', 'iconv', 'zip', 'unzip',
    'cc', 'gcc', 'python', 'python3', 'pip', 'sqlite3',
  ];
  (async () => {
    try {
      await fs.mkdir('/usr/local/bin', { recursive: true });
      for (const cmd of shimCommands) {
        const shimPath = `/usr/local/bin/${cmd}`;
        // Don't overwrite real scripts (like claude bin stub)
        if (await fs.exists(shimPath)) continue;
        await fs.writeFile(shimPath, `#!/bin/sh\n${cmd} "$@"\n`);
      }
      // Create /bin/sh, /bin/bash, /usr/bin/env so stat() checks pass
      await fs.mkdir('/bin', { recursive: true });
      await fs.mkdir('/usr/bin', { recursive: true });
      if (!await fs.exists('/bin/sh')) await fs.writeFile('/bin/sh', '#!/bin/sh\n');
      if (!await fs.exists('/bin/bash')) await fs.writeFile('/bin/bash', '#!/bin/bash\n');
      if (!await fs.exists('/usr/bin/env')) await fs.writeFile('/usr/bin/env', '#!/bin/sh\n');
    } catch {}
  })();


  const shell = new Shell(fs, commands);
  shell.env['USER'] = 'kuber';
  const storedAnthropicKey = localStorage.getItem('kuber_anthropic_key') || localStorage.getItem('kuber_api_key');
  if (storedAnthropicKey) shell.env['ANTHROPIC_API_KEY'] = storedAnthropicKey;
  const storedOpenaiKey = localStorage.getItem('kuber_openai_key');
  if (storedOpenaiKey) shell.env['OPENAI_API_KEY'] = storedOpenaiKey;
  const storedGoogleKey = localStorage.getItem('kuber_google_key');
  if (storedGoogleKey) shell.env['GOOGLE_API_KEY'] = storedGoogleKey;
  const storedGithubToken = localStorage.getItem('kuber_github_token');
  if (storedGithubToken) shell.env['GITHUB_TOKEN'] = storedGithubToken;

  // ── Terminal window: a macOS-Terminal-style window with tabs. Full-screen
  // programs (claude, codex, vi, top…) run in a tab; `shell` / ＋ open login shells.
  installSystemTheme();
  const win = createTerminalWindow();
  // A terminal must exist before anything else runs: some commands reach
  // `shell.terminal` directly. It lives in a hidden tab host until needed.
  const parking = document.createElement('div');
  parking.className = 'ks-parking';
  document.body.appendChild(parking);
  const mainHost = document.createElement('div');
  mainHost.className = 'ks-xterm-host';
  parking.appendChild(mainHost);
  const terminal = new KuberTerminal(mainHost, shell);
  shell.setTerminal(terminal);
  initMobileInput(terminal);

  interface Tab {
    id: number;
    title: string;
    /** null for app tabs (DOOM…), which draw their own content */
    term: KuberTerminal | null;
    host: HTMLElement;
    kind: 'command' | 'shell' | 'app';
    tabShell: Shell;
    close: () => void;
    /** App tabs: give keyboard focus to the app when the tab is shown */
    focus?: () => void;
  }
  const tabs: Tab[] = [];
  let active: Tab | null = null;
  let tabSeq = 0;

  const PAGE_TITLE = 'kuber@profile';
  /** Same cutoff the page uses for its mobile view: no tiling there. */
  const isPhoneLayout = () => window.innerWidth <= 768 || matchMedia('(pointer: coarse)').matches;
  // Tiling: which tabs are on screen and how they're arranged (tab 1, the page,
  // is a pane like any other). `focused` gets the keyboard.
  let tree: TileNode = leaf(PAGE_TAB);
  let focused = PAGE_TAB;
  let lastPanes = new Map<number, Rect>();

  const tabById = (id: number) => tabs.find((t) => t.id === id);
  const titleOf = (id: number) => {
    if (id === PAGE_TAB) return PAGE_TITLE;
    const t = tabById(id);
    if (!t) return '';
    return t.term ? `${t.title} — ${t.term.term.cols}×${t.term.term.rows}` : t.title;
  };
  const render = () => win.renderTabs(
    tabs.map((t) => ({ id: t.id, title: t.title, active: contains(tree, t.id), focused: t.id === focused })),
    { title: PAGE_TITLE, active: contains(tree, PAGE_TAB), focused: focused === PAGE_TAB },
  );
  const fitTab = (t: Tab) => { if (t.term) { try { t.term.fitAddon.fit(); } catch {} } };

  // Divider drags: the newest pointer position is applied once per frame, and
  // the expensive parts (terminal refits, tab bar) wait until the drag ends.
  let pendingDrag: { path: string; ratio: number } | null = null;
  let dragFrame = 0;
  const flushDrag = () => {
    dragFrame = 0;
    if (!pendingDrag) return;
    tree = setRatio(tree, pendingDrag.path, pendingDrag.ratio);
    pendingDrag = null;
    applyLayout(true);
    // Keep terminal contents following the resize, but not on every frame
    const now = performance.now();
    if (now - lastDragFit > 120) {
      lastDragFit = now;
      for (const id of leafIds(tree)) { const t = tabById(id); if (t) fitTab(t); }
    }
  };
  let lastDragFit = 0;

  /** Lay out every pane, the page and the dividers from `tree`. `light`: positions
   *  only (used while dragging a divider). */
  const applyLayout = (light = false) => {
    const root = document.documentElement;
    // Apps (DOOM) have their own controls: no terminal key bar over them on phones
    root.classList.toggle('ks-app-focused', tabById(focused)?.kind === 'app');
    const pageOnly = tree.kind === 'leaf' && tree.id === PAGE_TAB;
    const tiled = tree.kind === 'split';
    // Show or hide the tab bar and the phone key bar before measuring: both take
    // space from the panes. The page shows through when it's one of several panes.
    if (!light) render();
    win.showStage(!pageOnly, contains(tree, PAGE_TAB));
    const area = win.stageRect();
    const { panes, dividers } = computeLayout(tree, area);
    lastPanes = panes;
    const pageRect = panes.get(PAGE_TAB);
    root.classList.toggle('ks-page-tiled', !!pageRect && !pageOnly);
    root.classList.toggle('ks-tiled', tiled);
    root.classList.toggle('ks-page-focused', tiled && focused === PAGE_TAB);
    if (pageRect && !pageOnly) {
      root.style.setProperty('--kp-l', `${pageRect.x}px`);
      root.style.setProperty('--kp-t', `${pageRect.y}px`);
      root.style.setProperty('--kp-w', `${pageRect.w}px`);
      root.style.setProperty('--kp-h', `${pageRect.h}px`);
    }
    for (const t of tabs) {
      const r = panes.get(t.id);
      const st = t.host.style;
      if (!r) { st.display = 'none'; continue; }
      st.display = 'block';
      st.left = `${r.x - area.x}px`; st.top = `${r.y - area.y}px`;
      st.width = `${r.w}px`; st.height = `${r.h}px`;
      st.right = 'auto'; st.bottom = 'auto';
      t.host.classList.toggle('focused', tiled && t.id === focused);
    }
    win.setDividers(dividers.map((d) => ({
      key: d.path, dir: d.dir,
      line: { x: d.line.x - area.x, y: d.line.y - area.y, w: d.line.w, h: d.line.h },
      onDrag: (x: number, y: number) => {
        pendingDrag = { path: d.path, ratio: d.dir === 'row' ? (x - d.area.x) / d.area.w : (y - d.area.y) / d.area.h };
        if (!dragFrame) dragFrame = requestAnimationFrame(flushDrag);
      },
      onEnd: () => {
        if (dragFrame) { cancelAnimationFrame(dragFrame); flushDrag(); }
        applyLayout();
      },
    })));
    if (light) return;
    win.setTitle(titleOf(focused));
    requestAnimationFrame(() => {
      for (const id of leafIds(tree)) { const t = tabById(id); if (t) fitTab(t); }
      win.setTitle(titleOf(focused));
    });
  };

  const focusPane = (id: number) => {
    focused = id;
    applyLayout();
    requestAnimationFrame(() => {
      if (id === PAGE_TAB) { window.dispatchEvent(new CustomEvent('ks-page-tab')); return; }
      const t = tabById(id);
      if (!t) return;
      if (t.term) { t.term.term.focus(); setActiveTerminal(t.term); } else t.focus?.();
    });
  };

  /** Bring a tab on screen: focus it if visible, else show it in the focused pane. */
  const showTab = (id: number) => {
    if (!contains(tree, id)) tree = replaceLeaf(tree, contains(tree, focused) ? focused : leafIds(tree)[0], id);
    focusPane(id);
  };
  /** A newly opened tab: full screen when nothing is tiled; when panes are
   *  tiled, it splits the focused pane along its longer side instead of covering it. */
  const activate = (tab: Tab) => {
    if (tree.kind === 'split' && !contains(tree, tab.id) && !isPhoneLayout()) {
      const target = contains(tree, focused) ? focused : leafIds(tree)[0];
      const r = lastPanes.get(target);
      const side: Side = r && r.h > r.w ? 'bottom' : 'right';
      tree = splitAt(tree, target, tab.id, side);
      focusPane(tab.id);
      return;
    }
    showTab(tab.id);
  };
  /** Yellow light / closing everything: just the page again. */
  const activatePage = () => { tree = leaf(PAGE_TAB); focusPane(PAGE_TAB); };

  // Clicking inside a pane gives it the keyboard
  document.addEventListener('pointerdown', (e) => {
    if (tree.kind !== 'split') return;
    const el = e.target as HTMLElement;
    const host = el.closest?.('.ks-host');
    if (host) {
      const t = tabs.find((x) => x.host === host);
      if (t && focused !== t.id) { focused = t.id; render(); win.setTitle(titleOf(focused)); applyLayout(); }
    } else if (el.closest?.('.terminal-container') && focused !== PAGE_TAB) {
      focused = PAGE_TAB; applyLayout();
    }
  }, true);

  /** Where a dragged tab would land: an outer edge splits the whole screen, a
   *  pane's edge splits that pane, its middle swaps the tab in. */
  const tabDropTarget = (id: number, x: number, y: number): { preview: Rect; apply: () => void } | null => {
    const area = win.stageRect();
    if (y < area.y) return null;
    const narrow = isPhoneLayout(); // phones: no splits, just swap
    const without = contains(tree, id) ? removeLeaf(tree, id) : tree;
    const EDGE = 26;
    if (!narrow && without && leafIds(tree).some((t) => t !== id)) {
      const outer: Side | null = x < area.x + EDGE ? 'left' : x > area.x + area.w - EDGE ? 'right'
        : y > area.y + area.h - EDGE ? 'bottom' : y < area.y + EDGE ? 'top' : null;
      if (outer) return { preview: half(area, outer), apply: () => { tree = splitAt(without, null, id, outer); focusPane(id); } };
    }
    let hit: [number, Rect] | null = null;
    for (const [pid, r] of lastPanes) if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) hit = [pid, r];
    if (!hit) return null;
    const [pid, r] = hit;
    if (pid === id) return null;
    const fx = (x - r.x) / r.w, fy = (y - r.y) / r.h;
    const m = Math.min(fx, 1 - fx, fy, 1 - fy);
    if (narrow || m > 0.28) {
      return { preview: r, apply: () => { tree = contains(tree, id) ? swapLeaves(tree, id, pid) : replaceLeaf(tree, pid, id); focusPane(id); } };
    }
    const side: Side = m === fx ? 'left' : m === 1 - fx ? 'right' : m === fy ? 'top' : 'bottom';
    return { preview: half(r, side), apply: () => { tree = splitAt(without || leaf(pid), pid, id, side); focusPane(id); } };
  };
  win.setDropPreview((id, x, y) => tabDropTarget(id, x, y)?.preview || null);
  win.onDrop((id, x, y) => tabDropTarget(id, x, y)?.apply());

  const removeTab = (tab: Tab) => {
    const i = tabs.indexOf(tab);
    if (i < 0) return;
    tabs.splice(i, 1);
    tab.host.remove();
    if (tab.term && tab.term !== terminal) tab.term.dispose();
    if (contains(tree, tab.id)) {
      // Its pane closes; if it was the only one, show the newest remaining tab (or the page)
      tree = removeLeaf(tree, tab.id) || leaf(tabs.length ? tabs[tabs.length - 1].id : PAGE_TAB);
    }
    if (!contains(tree, focused)) focused = leafIds(tree)[0];
    if (!tabs.length) {
      tree = leaf(PAGE_TAB);
      focusPane(PAGE_TAB);
      window.dispatchEvent(new CustomEvent('ks-window-closed'));
      return;
    }
    focusPane(focused);
  };

  /** Tab that hosts a command started from the page terminal (uses the main shell). */
  // Leave the terminal the way a fresh one starts: no mouse tracking, normal
  // screen, visible cursor, no bracketed paste (a killed program can't undo these).
  const resetTerminalModes = () => {
    terminal.term.write('\x1b[?1000l\x1b[?1002l\x1b[?1003l\x1b[?1005l\x1b[?1006l\x1b[?1015l\x1b[?1004l\x1b[?2004l\x1b[?1049l\x1b[?25h\x1b[0m');
    terminal.term.reset();
  };

  const openCommandTab = (title: string, onClose?: () => void): Tab => {
    const host = win.addHost();
    // The main xterm moves into this tab; only one page command runs at a time.
    host.appendChild(terminal.container);
    resetTerminalModes();
    const tab: Tab = {
      id: ++tabSeq, title, term: terminal, host, kind: 'command', tabShell: shell,
      close: () => {
        onClose?.();
        if (terminal.isRunning()) { shell.abortController?.abort(); terminal.forceExitForeground(); }
        resetTerminalModes();
        parking.appendChild(terminal.container);
        removeTab(tab);
        window.dispatchEvent(new CustomEvent('ks-command-tab-closed', { detail: { id: tab.id } }));
      },
    };
    tabs.push(tab);
    activate(tab);
    window.dispatchEvent(new CustomEvent('ks-command-tab', { detail: { title } }));
    return tab;
  };

  /**
   * Run a full-screen program (claude, codex, vi, top…) in a tab of its own, on
   * its own copy of the page's shell (same folder, variables, aliases). The page
   * terminal stays free, and several programs can run side by side.
   */
  const launchInTab = (line: string, title: string): void => {
    const host = win.addHost();
    const tabShell = shell.fork();
    const term = new KuberTerminal(host, tabShell);
    tabShell.setTerminal(term);
    const tab: Tab = {
      id: ++tabSeq, title, term, host, kind: 'command', tabShell,
      close: () => {
        if (term.isRunning()) { tabShell.abortController?.abort(); term.forceExitForeground(); }
        removeTab(tab);
      },
    };
    tabs.push(tab);
    activate(tab);
    window.dispatchEvent(new CustomEvent('ks-command-tab', { detail: { title } }));
    // Start once the tab is laid out, so the program sees the real terminal size
    requestAnimationFrame(() => requestAnimationFrame(async () => {
      try { term.fitAddon.fit(); } catch {}
      term.setRunning(true);
      let code = 1;
      try {
        code = await tabShell.execute(line, (s) => term.writeOutput(s), (s) => term.writeOutput(`\x1b[31m${s}\x1b[0m`), false, term);
      } catch (e: any) {
        term.writeOutput(`\r\n\x1b[31m${e?.message || e}\x1b[0m`);
      }
      term.setRunning(false);
      try { term.exitStdinPassthrough(); term.exitRawMode(); } catch {}
      if (!tabs.includes(tab)) return;
      if (code !== 0) {
        term.writeOutput(`\r\n\x1b[2m[process exited with code ${code} — press any key to close]\x1b[0m`);
        await new Promise<void>((resolve) => {
          term.enterRawMode(() => { term.exitRawMode(); resolve(); });
          const iv = setInterval(() => { if (!tabs.includes(tab)) { clearInterval(iv); resolve(); } }, 500);
        });
      }
      if (tabs.includes(tab)) removeTab(tab);
    }));
  };

  /** New login shell tab (own shell, same filesystem; env and cwd copied). */
  const openShellTab = (): Tab => {
    const host = win.addHost();
    const tabShell = new Shell(fs, commands);
    Object.assign(tabShell.env, shell.env);
    tabShell.cwd = shell.cwd;
    const term = new KuberTerminal(host, tabShell);
    tabShell.setTerminal(term);
    const tab: Tab = {
      id: ++tabSeq, title: 'zsh', term, host, kind: 'shell', tabShell,
      close: () => removeTab(tab),
    };
    term.onExit = () => tab.close();
    tabs.push(tab);
    activate(tab);
    term.startPane();
    return tab;
  };

  win.onSelect((id) => showTab(id));
  win.onCloseTab((id) => { const t = tabs.find((x) => x.id === id); t?.close(); });
  win.onNewTab(() => openShellTab());
  win.onCloseAll(() => { for (const t of [...tabs]) t.close(); });
  win.onResize(() => applyLayout());

  /**
   * A tab that hosts an app instead of a terminal (DOOM, previews…).
   * `mount` fills the element and returns a cleanup function; `focus` is called
   * whenever the tab comes to the front.
   */
  const openAppTab = (title: string, mount: (el: HTMLElement) => (() => void) | void, focus?: () => void): { close: () => void } => {
    const host = win.addHost();
    host.classList.add('ks-app-host');
    let cleanup: (() => void) | void;
    const tab: Tab = {
      id: ++tabSeq, title, term: null, host, kind: 'app', tabShell: shell, focus,
      close: () => { try { cleanup?.(); } catch {} removeTab(tab); },
    };
    tabs.push(tab);
    cleanup = mount(host);
    activate(tab);
    return { close: tab.close };
  };

  /**
   * TerminalLike handed to commands run from the page. Plain output streams back to
   * the page; the first time a program asks for keystrokes or touches xterm itself,
   * a tab opens in the terminal window and everything after that goes there.
   */
  const makeBridge = (sink: OutputSink, inlineCols: number, title: string) => {
    let tab: Tab | null = null;
    // Once its tab is closed, a program that keeps running (it ignored Ctrl+C)
    // no longer reaches the terminal: its output and input hooks are dropped.
    let detached = false;
    const takeOver = () => { if (!tab && !detached) tab = openCommandTab(title, () => { detached = true; }); };
    const bridge: any = {
      get takenOver() { return !!tab; },
      get tab() { return tab; },
      writeOutput(text: string) {
        if (detached) return;
        if (tab) terminal.writeOutput(text); else sink.out(shell.maskSecrets(text));
      },
      enterStdinPassthrough(cb: (d: string) => void, force?: () => void) { if (detached) return; takeOver(); terminal.enterStdinPassthrough(cb, force); },
      exitStdinPassthrough() { if (!detached) terminal.exitStdinPassthrough(); },
      enterRawMode(cb: (k: string) => void) { if (detached) return; takeOver(); terminal.enterRawMode(cb); },
      exitRawMode() { if (!detached) terminal.exitRawMode(); },
      isRawMode() { return terminal.isRawMode(); },
      onResize(cb: (c: number, r: number) => void) { return terminal.onResize(cb); },
      getSize() { return tab ? terminal.getSize() : { cols: inlineCols, rows: 40 }; },
      getBufferContent() { return terminal.getBufferContent(); },
      get term() { takeOver(); return terminal.term; },
      get fitAddon() { return terminal.fitAddon; },
    };
    return new Proxy(bridge, {
      get(target, prop, recv) {
        if (prop in target) return Reflect.get(target, prop, recv);
        const v = (terminal as any)[prop];
        return typeof v === 'function' ? v.bind(terminal) : v;
      },
    });
  };

  // Programs that are full-screen from their first byte open their tab up front,
  // so early output (banners, alt-screen switches) lands in xterm.
  const FULLSCREEN = new Set(['claude', 'codex', 'vi', 'vim', 'nano', 'tmux', 'top', 'less', 'more', 'man', 'watch', 'ed', 'claude-window', 'sc', 'cw', 'spawn', 'ssh', 'htop']);
  const REPL_WHEN_BARE = new Set(['node', 'python', 'python3', 'lua', 'sqlite3', 'psql', 'sh', 'bash', 'js', 'jseval']);

  const handle: SystemHandle = {
    fs, shell, commands,
    hasCommand(name: string) {
      return !!commands.get(name) || shell.aliases.has(name) || name in shell.functions;
    },
    async run(line, sink, opts) {
      const words = line.trim().split(/\s+/);
      const first = words[0] || '';
      const bare = words.length === 1;
      const bridge = makeBridge(sink, opts?.cols || 100, first);
      // --version / --help / print mode (claude -p, codex -q) print a few lines: keep them on the page.
      const inlineFlags = /^(-v|--version|-h|--help|-p|--print|-q|--quiet|logout|update|upgrade|mcp|config|doctor)$/;
      const inlineRun = words.slice(1).some((w) => inlineFlags.test(w));
      // Full-screen programs get their own tab and shell; the page stays free.
      if ((FULLSCREEN.has(first) && !inlineRun) || (bare && REPL_WHEN_BARE.has(first))) {
        launchInTab(line, first);
        return 0;
      }
      terminal.setRunning(true);
      let code = 1;
      // If the user closes the command's tab, the page gets its prompt back even
      // when the program doesn't unwind (Ctrl+C is sent first; this is the fallback).
      let onClosed: ((e: Event) => void) | null = null;
      const closedByUser = new Promise<number>((resolve) => {
        onClosed = (e: Event) => {
          const t = bridge.tab as Tab | null;
          if (!t || (e as CustomEvent).detail?.id !== t.id) return;
          setTimeout(() => resolve(130), 1500);
        };
        window.addEventListener('ks-command-tab-closed', onClosed);
      });
      let forced = false;
      try {
        const exec = shell.execute(line, (s) => bridge.writeOutput(s), (s) => {
          if (bridge.takenOver) terminal.writeOutput(`\x1b[31m${s}\x1b[0m`); else sink.err(shell.maskSecrets(s));
        }, false, bridge);
        code = await Promise.race([exec, closedByUser.then((c) => { forced = true; return c; })]);
        // A program that fails in its tab would vanish with its error: keep the
        // tab until a key is pressed, like Terminal.app's "process completed".
        const t = bridge.tab as Tab | null;
        if (!forced && code !== 0 && t && tabs.includes(t)) {
          try { terminal.exitStdinPassthrough(); terminal.exitRawMode(); } catch {}
          terminal.writeOutput(`\r\n\x1b[2m[process exited with code ${code} — press any key to close]\x1b[0m`);
          await new Promise<void>((resolve) => {
            terminal.enterRawMode(() => { terminal.exitRawMode(); resolve(); });
            window.addEventListener('ks-command-tab-closed', () => resolve(), { once: true });
          });
        }
      } finally {
        if (onClosed) window.removeEventListener('ks-command-tab-closed', onClosed);
        if (forced) {
          // The abandoned command still holds the shell's nesting counter.
          (shell as any).executeDepth = 0;
          terminal.resetAfterForcedClose();
        }
        terminal.setRunning(false);
        try { terminal.exitStdinPassthrough(); terminal.exitRawMode(); } catch {}
        const t = bridge.tab as Tab | null;
        if (t && tabs.includes(t)) { parking.appendChild(terminal.container); removeTab(t); }
      }
      return code;
    },
    async openShell() {
      const tab = openShellTab();
      await new Promise<void>((resolve) => {
        const check = () => { if (!tabs.includes(tab)) { window.removeEventListener('ks-window-closed', check); clearInterval(iv); resolve(); } };
        const iv = setInterval(check, 300);
        window.addEventListener('ks-window-closed', check);
      });
    },
    interrupt() {
      shell.abortController?.abort();
    },
    async complete(line) {
      return terminal.completionsFor(line);
    },
  };

  /** Switch to the page and run one of its own commands there (site commands typed in a shell tab). */
  const runOnPage = (line: string) => {
    showTab(PAGE_TAB);
    window.dispatchEvent(new CustomEvent('ks-page-command', { detail: line }));
  };

  // Last, so real programs keep their names
  registerSiteCommands(commands);

  (window as any).__kuber = { fs, shell, terminal, commands, registry, iframeServer, processTable, openAppTab, runOnPage };

  // OAuth callback bridge for `setup` flows (popup posts back to this origin)
  window.addEventListener('message', (event) => {
    if (event.origin !== getKuberOrigin() && event.origin !== location.origin) return;
    if (event.data?.type !== 'kuber-oauth-callback') return;
    const { code, state, params } = event.data;
    let port = event.data.port;
    if (!port && state) { const m = state.match(/^port_(\\d+)_/); if (m) port = m[1]; }
    if (!port) return;
    const cb = new URLSearchParams();
    if (code) cb.set('code', code);
    if (state) cb.set('state', state);
    if (params) for (const [k, v] of Object.entries(params)) if (k !== 'port' && !cb.has(k)) cb.set(k, v as string);
    iframeServer.fetch(parseInt(port, 10), '/oauth/callback?' + cb.toString()).catch(() => {});
  });

  window.addEventListener('beforeunload', (e) => {
    iframeServer.cleanup();
    if (fs.pendingWrites > 0) { e.preventDefault(); e.returnValue = ''; }
  });

  // Drag files anywhere onto the page: they're written into the current
  // directory (the active shell tab's, or the page's). Folders keep their tree.
  // Files land in the focused pane's folder (the page's shell when the page has focus)
  const fileDropTab = () => (focused === PAGE_TAB ? null : tabById(focused) || null);
  const dropTarget = () => fileDropTab()?.tabShell || shell;
  document.addEventListener('dragover', (e) => {
    if (!e.dataTransfer?.types?.includes('Files')) return;
    e.preventDefault();
    document.documentElement.classList.add('ks-dragging');
  });
  document.addEventListener('dragleave', (e) => {
    if (!(e as DragEvent).relatedTarget) document.documentElement.classList.remove('ks-dragging');
  });
  document.addEventListener('drop', async (e) => {
    if (!e.dataTransfer?.files?.length) return;
    e.preventDefault();
    document.documentElement.classList.remove('ks-dragging');
    const target = dropTarget();
    const written: string[] = [];
    for (const file of Array.from(e.dataTransfer.files)) {
      const rel = ((file as any).webkitRelativePath || file.name) as string;
      const dest = fs.resolvePath(rel, target.cwd);
      const dir = dest.slice(0, dest.lastIndexOf('/')) || '/';
      try {
        await fs.mkdir(dir, { recursive: true });
        await fs.writeFile(dest, new Uint8Array(await file.arrayBuffer()));
        written.push(dest);
      } catch (err: any) {
        console.warn('[drop] failed to write', dest, err?.message || err);
      }
    }
    if (written.length) {
      window.dispatchEvent(new CustomEvent('ks-files-dropped', { detail: { paths: written, cwd: target.cwd } }));
      const ft = fileDropTab();
      if (ft?.term) ft.term.writeOutput(`\r\n\x1b[32m✓\x1b[0m uploaded ${written.map((p) => p.split('/').pop()).join(', ')}\r\n`);
    }
  });

  // ~/.profile (aliases, exports) — same as a login shell
  try {
    const profile = await fs.readFile('/home/user/.profile');
    const text = typeof profile === 'string' ? profile : new TextDecoder().decode(profile);
    if (text.trim()) await shell.execute(text, () => {}, () => {});
  } catch {}

  return handle;
}
