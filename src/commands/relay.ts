/**
 * relay - Choose which relay carries the requests a browser can't make itself.
 *
 *   relay                 # show which one is in use, and whether it answers
 *   relay local [port]    # use the one on this computer (npm run relay)
 *   relay reset           # back to the site's own
 *
 * ChatGPT refuses connections from the site's relay, so Codex on a ChatGPT plan
 * needs a local one. Only localhost is accepted: logins pass through the relay,
 * and nobody should be talked into sending theirs to someone else's server.
 */
import { Command } from './index';
import { RELAY_STORAGE_KEY, getKuberOrigin } from '../utils/kuber-origin';

const SETUP = `Run the relay on this computer first (needs Node 18 or newer):

  git clone --depth 1 https://github.com/Kuberwastaken/Kuberwastaken.github.io
  node Kuberwastaken.github.io/relay/node.mjs

If the browser asks to reach devices on your local network, allow it.
`;

async function answers(url: string): Promise<boolean> {
  try {
    // Long enough to answer the browser's local-network question
    const resp = await fetch(`${url}/health`, { signal: AbortSignal.timeout(30_000) });
    return resp.ok && (await resp.text()).trim() === 'ok';
  } catch { return false; }
}

export const relayCmd: Command = {
  name: 'relay',
  description: 'Use a relay on this computer (for Codex on a ChatGPT plan)',
  async exec(ctx) {
    const [action, port = '8787'] = ctx.args;
    if (!action || action === 'status') {
      const url = getKuberOrigin();
      ctx.stdout += `${url} (${(await answers(url)) ? 'working' : 'not answering'})\n`;
      return 0;
    }
    if (action === 'reset') {
      localStorage.removeItem(RELAY_STORAGE_KEY);
      ctx.stdout += `Using the site's relay: ${getKuberOrigin()}\n`;
      return 0;
    }
    if (action === 'local' && /^\d{1,5}$/.test(port)) {
      const url = `http://localhost:${port}`;
      if (!(await answers(url))) {
        ctx.stderr += `relay: nothing answered at ${url}\n\n${SETUP}\nThen run: relay local\n`;
        return 1;
      }
      localStorage.setItem(RELAY_STORAGE_KEY, url);
      ctx.stdout += `Using the relay on this computer: ${url}\nCodex now works with a ChatGPT plan. Run: codex\nUndo with: relay reset\n`;
      return 0;
    }
    ctx.stdout += `usage: relay [status | local [port] | reset]\n\n${SETUP}`;
    return action === '--help' || action === '-h' ? 0 : 1;
  },
};
