/**
 * codex - Run OpenAI Codex in this terminal.
 *
 *   codex                 # interactive session
 *   codex "fix the bug"   # start with a prompt
 *   codex -q "…"          # quiet / non-interactive
 *   codex login           # sign in with ChatGPT, or switch to an API key
 *   codex logout
 *
 * Installs the pinned JavaScript release on first use, shows the login screen
 * when there is no ChatGPT login or API key, and runs with auto-approve (the
 * filesystem is this browser's sandbox).
 */
import { Command } from './index';
import { CODEX_CLI_JS, CODEX_CONFIG_PATH, CODEX_AUTH_PATH, CODEX_DEFAULT_MODEL_API, CODEX_DEFAULT_MODEL_CHATGPT, CODEX_VERSION, CHATGPT_CODEX_PATH, CODEX_SIGNED_OUT_KEY, ensureCodexInstalled, isCodexInstalled } from '../codex-version';
import { OPENAI_KEY_STORAGE, freshCodexAuth, runCodexSignIn } from '../codex-signin';
import { getKuberOrigin } from '../utils/kuber-origin';

const INFO_FLAGS = new Set(['-h', '--help', '-v', '--version']);

export const codexCmd: Command = {
  name: 'codex',
  description: 'Run OpenAI Codex (ChatGPT plan or API key)',
  async exec(ctx) {
    const args = [...ctx.args];
    const write = (s: string) => {
      if (ctx.terminal) ctx.terminal.writeOutput(s.replace(/\n/g, '\r\n'));
      else ctx.stderr += s;
    };

    if (args[0] === 'logout') {
      try { localStorage.removeItem(OPENAI_KEY_STORAGE); localStorage.removeItem('kuber_codex_account'); } catch {}
      try { await ctx.fs.unlink(CODEX_AUTH_PATH); } catch {}
      delete ctx.shell.env['OPENAI_API_KEY'];
      ctx.stdout += 'Signed out of Codex.\n';
      return 0;
    }
    if (args[0] === 'update' || args[0] === 'upgrade') {
      ctx.stdout += `Codex here is pinned to ${CODEX_VERSION}, the last release that ships as JavaScript (later ones are native binaries).\n`;
      return 0;
    }

    if (!(await isCodexInstalled(ctx.fs))) {
      write(`Installing Codex ${CODEX_VERSION}…\n`);
      try { await ensureCodexInstalled(ctx.fs); } catch (e: any) {
        ctx.stderr += `codex: install failed: ${e?.message || e}\n`;
        return 1;
      }
    }

    const wantsLogin = args[0] === 'login';
    const info = args.some((a) => INFO_FLAGS.has(a));
    let chatgpt = wantsLogin ? null : await freshCodexAuth(ctx.fs).catch(() => null);
    let apiKey = ctx.env['OPENAI_API_KEY'] || (() => { try { return localStorage.getItem(OPENAI_KEY_STORAGE) || ''; } catch { return ''; } })();

    if (!info && (wantsLogin || (!chatgpt && !apiKey)) && ctx.terminal) {
      const result = await runCodexSignIn(ctx.fs, ctx.terminal);
      if (result?.kind === 'chatgpt') { chatgpt = result.auth; apiKey = ''; try { localStorage.removeItem(OPENAI_KEY_STORAGE); } catch {} }
      else if (result?.kind === 'apikey') { apiKey = result.key; chatgpt = null; try { await ctx.fs.unlink(CODEX_AUTH_PATH); } catch {} }
      // Skipped: open Codex anyway (it asks for a key itself; `codex login` any time)
      if (wantsLogin) return result ? 0 : 1;
    }

    const userModel = (() => { const i = args.findIndex((a) => a === '-m' || a === '--model'); return i >= 0 ? args[i + 1] : ''; })();
    const model = userModel || (chatgpt ? CODEX_DEFAULT_MODEL_CHATGPT : CODEX_DEFAULT_MODEL_API);
    const env: Record<string, string> = { ...ctx.env };
    if (chatgpt) {
      // ChatGPT plan: the access token is the bearer, requests go to the Codex backend via the relay.
      env['OPENAI_API_KEY'] = chatgpt.access_token;
      env['OPENAI_BASE_URL'] = getKuberOrigin() + CHATGPT_CODEX_PATH;
      try { localStorage.setItem('kuber_codex_model', model); } catch {}
    } else if (apiKey) {
      env['OPENAI_API_KEY'] = apiKey;
      delete env['OPENAI_BASE_URL'];
    } else if (!info) {
      // Skipped login: open Codex itself rather than its built-in login screen
      // (whose ChatGPT option waits on a localhost callback a tab can't receive).
      env['OPENAI_API_KEY'] = CODEX_SIGNED_OUT_KEY;
      delete env['OPENAI_BASE_URL'];
    }

    // Config: model, and no server-side response storage on the ChatGPT backend.
    try {
      await ctx.fs.mkdir('/home/user/.codex', { recursive: true });
      let config: any = {};
      try { config = JSON.parse((await ctx.fs.readFile(CODEX_CONFIG_PATH, 'utf8')) as string); } catch {}
      config.model = config.model && !chatgpt ? config.model : model;
      if (chatgpt) config.disableResponseStorage = true;
      await ctx.fs.writeFile(CODEX_CONFIG_PATH, JSON.stringify(config, null, 2));
    } catch { /* config is optional */ }

    const runArgs = [...args];
    if (!info && !runArgs.includes('--dangerously-auto-approve-everything') && !runArgs.some((a) => a.startsWith('--approval-mode') || a === '-a')) {
      runArgs.unshift('--dangerously-auto-approve-everything');
    }
    if (!userModel && !info) runArgs.unshift('--model', model);

    const nodeCmd = ctx.shell.commands.get('node');
    if (!nodeCmd) { ctx.stderr += 'codex: node command not available\n'; return 127; }
    // Clear the login screen so Codex starts on a clean screen
    if (!info && ctx.terminal) ctx.terminal.writeOutput('\x1b[2J\x1b[3J\x1b[H');
    const nodeCtx = { ...ctx, env, args: [CODEX_CLI_JS, ...runArgs], stdout: '', stderr: '' };
    const code = await nodeCmd.exec(nodeCtx);
    ctx.stdout += nodeCtx.stdout;
    ctx.stderr += nodeCtx.stderr;
    return code;
  },
};
