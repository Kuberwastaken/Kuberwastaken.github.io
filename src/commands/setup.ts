/**
 * setup - Sign in to Claude and launch Claude Code.
 *
 * Same as `claude login` followed by `claude`: the login screen runs in the
 * terminal, then Claude Code starts.
 *
 *   setup          # Sign in (again) and launch
 */

import { Command } from './index';

export const setupCmd: Command = {
  name: 'setup',
  description: 'Sign in to Claude and launch Claude Code',
  async exec(ctx) {
    const claude = ctx.shell.commands.get('claude');
    if (!claude) return 127;
    const login = await claude.exec({ ...ctx, args: ['login'] });
    if (login !== 0) return login;
    return claude.exec({ ...ctx, args: [] });
  },
};
