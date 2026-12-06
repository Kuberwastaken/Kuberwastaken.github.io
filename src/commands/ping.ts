/**
 * ping - round-trip time to a host.
 *
 * Browsers can't send ICMP, so this times HTTPS requests instead (an opaque
 * no-cors fetch, which works for any host). The first reply includes DNS and
 * TLS setup, so it's usually the slowest; later ones reuse the connection.
 *
 *   ping kuber.studio            4 pings
 *   ping -c 10 -i 0.5 github.com
 */
import type { Command } from './index';

export const pingCmd: Command = {
  name: 'ping',
  description: 'Measure round-trip time to a host (over HTTPS)',
  async exec(ctx) {
    let count = 4;
    let interval = 1;
    let target = '';
    for (let i = 0; i < ctx.args.length; i++) {
      const a = ctx.args[i];
      if (a === '-c' || a === '-n') count = Math.max(1, parseInt(ctx.args[++i] || '4', 10) || 4);
      else if (a === '-i') interval = Math.max(0.2, parseFloat(ctx.args[++i] || '1') || 1);
      else if (a === '-h' || a === '--help') { ctx.stdout = 'usage: ping [-c count] [-i seconds] host\n'; return 0; }
      else if (!a.startsWith('-')) target = a;
    }
    if (!target) { ctx.stderr = 'usage: ping [-c count] [-i seconds] host\n'; return 2; }

    let url: URL;
    try {
      url = new URL(/^https?:\/\//.test(target) ? target : `https://${target}`);
    } catch {
      ctx.stderr = `ping: ${target}: invalid host\n`;
      return 2;
    }
    const host = url.host;

    // Stream lines when printing to a terminal; collect them when piped
    const out = (s: string) => {
      if (ctx.terminal && ctx.stdoutIsTTY !== false) ctx.terminal.writeOutput(s.replace(/\n/g, '\r\n'));
      else ctx.stdout += s;
    };
    const signal = ctx.shell.abortController?.signal;
    const sleep = (ms: number) => new Promise<void>((r) => {
      const t = setTimeout(r, ms);
      signal?.addEventListener('abort', () => { clearTimeout(t); r(); }, { once: true });
    });

    out(`PING ${host} (${url.protocol.replace(':', '').toUpperCase()}, ${url.origin})\n`);
    const times: number[] = [];
    let sent = 0;
    for (let seq = 1; seq <= count && !signal?.aborted; seq++) {
      sent++;
      const probe = new URL(url.toString());
      probe.searchParams.set('_ping', `${Date.now()}-${seq}`); // defeat caches
      const t0 = performance.now();
      try {
        const timeout = AbortSignal.timeout(5000);
        await fetch(probe.toString(), { mode: 'no-cors', cache: 'no-store', signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
        const ms = performance.now() - t0;
        times.push(ms);
        out(`reply from ${host}: seq=${seq} time=${ms.toFixed(1)} ms\n`);
      } catch (e: any) {
        if (signal?.aborted) break;
        out(`request timeout or unreachable: seq=${seq}${e?.name === 'TimeoutError' ? ' (5 s)' : ''}\n`);
      }
      if (seq < count) await sleep(interval * 1000);
    }

    const recv = times.length;
    const loss = sent ? Math.round(((sent - recv) / sent) * 100) : 0;
    out(`\n--- ${host} ping statistics ---\n${sent} requests, ${recv} replies, ${loss}% loss\n`);
    if (recv) {
      const min = Math.min(...times), max = Math.max(...times);
      const avg = times.reduce((a, b) => a + b, 0) / recv;
      out(`rtt min/avg/max = ${min.toFixed(1)}/${avg.toFixed(1)}/${max.toFixed(1)} ms\n`);
    }
    return recv ? 0 : 1;
  },
};
