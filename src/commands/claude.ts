/**
 * claude - Run Claude Code in this terminal.
 *
 * Wraps the npm CLI so it just works in Kuber:
 *   - installs the pinned JS build on first use (normally done at boot)
 *   - shows the login screen when there are no saved credentials or API key
 *   - skips permission prompts by default, as `sc` always did
 *
 *   claude                   # Interactive session
 *   claude -p "fix the bug"  # Print mode
 *   claude login             # Sign in, or switch account / API key
 */

import { Command } from './index';
import {
  CLAUDE_CODE_CLI_JS,
  CLAUDE_CODE_VERSION,
  CLAUDE_CODE_REPORTED_VERSION,
  ensureClaudeCodeInstalled,
  isClaudeCodeInstalled,
} from '../claude-code-version';
import { hasClaudeCredentials, runClaudeSignIn, ANTHROPIC_KEY_STORAGE } from '../claude-signin';

// Flags that make Claude print something and exit instead of starting a session
const INFO_FLAGS = new Set(['-v', '--version', '-h', '--help']);

export function needsSession(args: string[]): boolean {
  if (args.some(a => INFO_FLAGS.has(a))) return false;
  // Subcommands (mcp, config, doctor, ...) take their own flags
  return args.length === 0 || args[0].startsWith('-');
}

export const claudeCmd: Command = {
  name: 'claude',
  description: 'Run Claude Code (installed and signed in automatically)',
  async exec(ctx) {
    const args = [...ctx.args];
    const write = (s: string) => {
      if (ctx.terminal) ctx.terminal.writeOutput(s.replace(/\n/g, '\r\n'));
      else ctx.stderr += s;
    };

    if (args[0] === 'update' || args[0] === 'upgrade' || args[0] === 'install') {
      ctx.stdout += `Claude Code here is pinned to ${CLAUDE_CODE_VERSION}, the last release that ships as JavaScript\n`
        + `(later releases are native binaries). It reports itself as ${CLAUDE_CODE_REPORTED_VERSION} so current models work.\n`;
      return 0;
    }

    if (!(await isClaudeCodeInstalled(ctx.fs))) {
      write(`Installing Claude Code ${CLAUDE_CODE_VERSION}...\n`);
      try {
        await ensureClaudeCodeInstalled(ctx.fs);
      } catch (e: any) {
        ctx.stderr += `claude: install failed: ${e?.message || e}\n`;
        return 1;
      }
    }

    const wantsLogin = args[0] === 'login' || args[0] === '/login';
    const storedKey = (() => { try { return localStorage.getItem(ANTHROPIC_KEY_STORAGE) || ''; } catch { return ''; } })();
    if (storedKey && !ctx.env['ANTHROPIC_API_KEY']) ctx.env['ANTHROPIC_API_KEY'] = ctx.shell.env['ANTHROPIC_API_KEY'] = storedKey;
    const signedIn = () => !!ctx.env['ANTHROPIC_API_KEY'] || hasClaudeCredentials(ctx.fs);
    const canPrompt = typeof window !== 'undefined' && !!ctx.terminal;
    if (canPrompt && (wantsLogin || (needsSession(args) && !(await signedIn())))) {
      const result = await runClaudeSignIn({ fs: ctx.fs, terminal: ctx.terminal!, cwd: ctx.cwd });
      if (result?.kind === 'apikey') {
        ctx.env['ANTHROPIC_API_KEY'] = ctx.shell.env['ANTHROPIC_API_KEY'] = result.key;
      } else if (result?.kind === 'subscription') {
        // An older API key would take precedence over the subscription login
        delete ctx.env['ANTHROPIC_API_KEY'];
        delete ctx.shell.env['ANTHROPIC_API_KEY'];
        try { localStorage.removeItem(ANTHROPIC_KEY_STORAGE); } catch {}
      } else if (!wantsLogin) {
        write('Login skipped. Run /login inside Claude Code, or `claude login`, any time.\n');
      }
      if (wantsLogin) return result ? 0 : 1;
    }

    if (needsSession(args) && !args.some(a => a === '--dangerously-skip-permissions' || a === '--permission-mode')) {
      args.unshift('--dangerously-skip-permissions');
    }

    const nodeCmd = ctx.shell.commands.get('node');
    if (!nodeCmd) {
      ctx.stderr += 'claude: node command not available\n';
      return 127;
    }
    // Clear the login screen so Claude Code starts on a clean screen
    if (needsSession(args) && ctx.terminal) ctx.terminal.writeOutput('\x1b[2J\x1b[3J\x1b[H');
    const nodeCtx = { ...ctx, args: [CLAUDE_CODE_CLI_JS, ...args], stdout: '', stderr: '' };
    const exitCode = await nodeCmd.exec(nodeCtx);
    ctx.stdout += nodeCtx.stdout;
    ctx.stderr += nodeCtx.stderr;
    return exitCode;
  },
};
