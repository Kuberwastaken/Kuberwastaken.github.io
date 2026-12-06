import { FileSystem } from '@kuber/filesystem';
import { Shell } from '@kuber/shell';
import { CommandRegistry } from '@kuber/commands/index';
import { KuberTerminal } from '@kuber/terminal';
import { shellBuiltins } from '@kuber/commands/shell-builtins';
import { kuberCmds } from '@kuber/commands/kuber-cmds';
import { unixCommands } from '@kuber/commands/unix';
import { gitCmd } from '@kuber/commands/git';
import { globCmd } from '@kuber/commands/glob';
import { jsEvalCmd, nodeCmd } from '@kuber/commands/jseval';
import { npmCmd } from '@kuber/commands/npm';
import { npxCmd } from '@kuber/commands/npx';
import { fetchCmd, curlCmd } from '@kuber/commands/fetch';
import { rgCmd } from '@kuber/commands/rg';
import { mkTempCmd } from '@kuber/commands/mktemp';
import { jqCmd } from '@kuber/commands/jq';
import { tputCmd } from '@kuber/commands/tput';
import { sttyCmd } from '@kuber/commands/stty';
import { gzipCmd, gunzipCmd } from '@kuber/commands/gzip';
import { wgetCmd } from '@kuber/commands/wget';
import { pgrepCmd, pkillCmd } from '@kuber/commands/pgrep';
import { nprocCmd } from '@kuber/commands/nproc';
import { getconfCmd } from '@kuber/commands/getconf';
import { edCmd } from '@kuber/commands/ed';
import { iconvCmd } from '@kuber/commands/iconv';
import { zipCmd, unzipCmd } from '@kuber/commands/zip';
import { wasiCmd } from '@kuber/commands/wasi';
import { pkgCmd } from '@kuber/commands/pkg';
import { xpkgCmd } from '@kuber/commands/xpkg';
import { bzip2Cmd, bunzip2Cmd } from '@kuber/commands/bzip2';
import { xzCmd, unxzCmd } from '@kuber/commands/xz';
import { zstdCmd, unzstdCmd } from '@kuber/commands/zstd';
import { historyCmd } from '@kuber/commands/history';
import { speakCmd } from '@kuber/commands/speak';
import { listenCmd } from '@kuber/commands/listen';
import { notifyCmd } from '@kuber/commands/notify';
import { cameraCmd } from '@kuber/commands/camera';
import { cvCmd } from '@kuber/commands/cv';
import { spiritCmd } from '@kuber/commands/spirit';
import { serveCmd, serversCmd } from '@kuber/commands/serve';
import { groupCmd } from '@kuber/commands/group';
import { topCmd } from '@kuber/commands/top';
import { manCmd } from '@kuber/commands/man';
import { systemctlCmd } from '@kuber/commands/systemctl';
import { crontabCmd, journalctlCmd } from '@kuber/commands/cron';
import { sshCmd } from '@kuber/commands/ssh';
import { scpCmd } from '@kuber/commands/scp';

export async function createTestShell(): Promise<{ fs: FileSystem; shell: Shell }> {
  const fs = new FileSystem();
  await fs.init();

  const commands = new CommandRegistry();

  // Register Unix commands (standard coreutils)
  for (const cmd of unixCommands) {
    commands.register(cmd);
  }

  // Register shell builtins (cd, export, help, command, sh, bash, grep/sed/diff overrides)
  commands.registerAll(shellBuiltins);

  // Register Kuber-specific commands (rm, find, ln, uname, which, type, etc.)
  commands.registerAll(kuberCmds);

  // Register additional Kuber commands
  commands.register(gitCmd);
  commands.register(globCmd);
  commands.register(jsEvalCmd);
  commands.register(nodeCmd);
  commands.register(npmCmd);
  commands.register(npxCmd);
  commands.register(fetchCmd);
  commands.register(curlCmd);
  commands.register(rgCmd);
  commands.register(mkTempCmd);
  commands.register(jqCmd);
  commands.register(tputCmd);
  commands.register(sttyCmd);
  commands.register(gzipCmd);
  commands.register(gunzipCmd);
  commands.register(wgetCmd);
  commands.register(pgrepCmd);
  commands.register(pkillCmd);
  commands.register(nprocCmd);
  commands.register(getconfCmd);
  commands.register(edCmd);
  commands.register(iconvCmd);
  commands.register(zipCmd);
  commands.register(unzipCmd);
  commands.register(wasiCmd);
  commands.register(pkgCmd);
  commands.register(xpkgCmd);
  commands.register(bzip2Cmd);
  commands.register(bunzip2Cmd);
  commands.register(xzCmd);
  commands.register(unxzCmd);
  commands.register(zstdCmd);
  commands.register(unzstdCmd);
  commands.register(historyCmd);
  commands.register(speakCmd);
  commands.register(listenCmd);
  commands.register(notifyCmd);
  commands.register(cameraCmd);
  commands.register(cvCmd);
  commands.register(spiritCmd);
  commands.register(serveCmd);
  commands.register(serversCmd);
  commands.register(groupCmd);
  commands.register(topCmd);
  commands.register(manCmd);
  commands.register(systemctlCmd);
  commands.register(crontabCmd);
  commands.register(journalctlCmd);
  commands.register(sshCmd);
  commands.register(scpCmd);

  const shell = new Shell(fs, commands);
  return { fs, shell };
}

/**
 * Create a full Kuber OS with real xterm.js terminal in linkedom.
 * This gives you the complete interactive environment: stdin passthrough,
 * raw mode, resize events — everything ink/React terminal apps need.
 */
export async function createTestOS(): Promise<{
  fs: FileSystem;
  shell: Shell;
  terminal: KuberTerminal;
  /** Send raw keystrokes to the terminal (as if typed) */
  type: (data: string) => void;
}> {
  const { fs, shell } = await createTestShell();

  // Create a DOM container for the terminal
  const container = document.createElement('div');
  container.id = 'terminal';
  document.body.appendChild(container);

  const terminal = new KuberTerminal(container, shell);
  shell.setTerminal(terminal);

  return {
    fs,
    shell,
    terminal,
    type: (data: string) => {
      // Feed data into xterm as if typed — triggers onData → handleInput.
      // Deferred to next tick so ProcessExitError from process.exit() inside
      // stdin handlers doesn't propagate back to the caller.
      setTimeout(() => (terminal.term as any)._core._onData.fire(data), 0);
    },
  };
}

export async function run(shell: Shell, cmd: string): Promise<{ output: string; exitCode: number }> {
  let output = '';
  const exitCode = await shell.execute(cmd, (s: string) => { output += s; });
  return { output, exitCode };
}
