import React, { useEffect, useState } from 'react';
import { getSystem } from '../utils/system-loader';

// `help`: everything you can type here, all clickable. The welcome screen keeps
// the short list; this is the full one.

const link = (cmd, label = cmd, color = '#5abb9a') => (
  <span key={cmd + label} className="command-link" data-command={cmd} style={{ color, cursor: 'pointer' }}>{label}</span>
);

const FEATURED = [
  ['claude', 'Claude Code, Anthropic\'s coding agent: sign in with your Claude plan or an API key', '#d97757'],
  ['codex', 'OpenAI Codex: sign in with ChatGPT or an API key', '#7fb4ff'],
  ['doom', 'DOOM (1993) in its own tab, keyboard or touch'],
  ['shell', 'a full-screen terminal tab (or press Ctrl+Shift+T)'],
  ['git clone https://github.com/Kuberwastaken/claurst', 'clone any GitHub repo into your files'],
  ['node -e "console.log(process.version)"', 'Node.js 22, with npm install from the real registry'],
  ['python', 'Python (Pyodide), plus pip'],
  ['ls -la ~', 'your files, saved in this browser'],
  ['top', 'what\'s running'],
];

const PORTFOLIO = [
  ['About me', [['who', 'w'], ['skills', 's'], ['projects', 'pj'], ['resume', 'cv'], ['neofetch', 'nf'], ['ascii-selfie'], ['blog', 'b']]],
  ['Contact', [['email', 'em'], ['linkedin', 'li'], ['twitter'], ['github', 'gh'], ['youtube', 'yt'], ['discord', 'ds']]],
  ['Fun', [['games', 'g'], ['doom'], ['snake'], ['tetris'], ['2048'], ['flappybird'], ['gameoflife'], ['backdooms'], ['hackermode']]],
  ['Tools', [['calculator'], ['qr-generator'], ['password-generator'], ['github-feed'], ['background', 'bg'], ['clear', 'c']]],
  ['Search', [['google <query>'], ['wiki <query>'], ['chatgpt <query>'], ['perplexity <query>']]],
];

// Shell keywords and internal names aren't commands anyone types on their own
const NOT_COMMANDS = new Set(['if', 'then', 'else', 'elif', 'fi', 'for', 'while', 'until', 'do', 'done', 'case', 'esac',
  'in', 'function', 'select', 'time', '[', '[[', ']]', '{', '}', '!', 'break', 'continue', 'return', 'local', 'readonly',
  'declare', 'typeset', 'let', 'shift', 'trap', 'eval', 'exec', 'builtin', 'command', 'true', 'false', ':', 'shrine', 'spirit', 'doug', 'become', 'unbecome']);

const section = { margin: '18px 0 6px' };
const muted = { color: 'rgba(255,235,205,.6)' };

const HelpCommands = () => {
  const [osCommands, setOsCommands] = useState(null);

  useEffect(() => {
    let live = true;
    getSystem()
      .then((sys) => {
        if (!live) return;
        const names = sys.commands.list().map((c) => c.name).filter((n) => /^[a-z0-9][\w.-]*$/i.test(n) && !NOT_COMMANDS.has(n));
        setOsCommands([...new Set(names)].sort());
      })
      .catch(() => live && setOsCommands([]));
    return () => { live = false; };
  }, []);

  return (
    <div style={{ margin: '20px 0', lineHeight: 1.6 }}>
      <h3>This site is a real computer</h3>
      <p style={{ margin: '8px 0', maxWidth: '62em' }}>
        Besides my portfolio, this terminal runs a full Unix-like system right in your browser tab: a bash-like
        shell with {osCommands ? osCommands.length : '200+'} commands, a filesystem that's saved in your browser,
        Node.js and npm, Python, git, SQLite, C, vi, tmux and more. Nothing runs on a server. Your files stay with you.
      </p>

      <h3 style={section}>Try these</h3>
      {FEATURED.map(([cmd, desc, color]) => (
        <div key={cmd}>{link(cmd, cmd, color)} <span style={muted}>· {desc}</span></div>
      ))}

      <h3 style={section}>Portfolio commands</h3>
      {PORTFOLIO.map(([group, cmds]) => (
        <div key={group}>
          <span style={muted}>{group}: </span>
          {cmds.map(([cmd, alias], i) => (
            <React.Fragment key={cmd}>
              {i > 0 && ', '}
              {cmd.includes('<') ? <span style={{ color: '#5abb9a' }}>{cmd}</span> : link(cmd)}
              {alias && <span style={muted}> ({alias})</span>}
            </React.Fragment>
          ))}
        </div>
      ))}

      <h3 style={section}>Every system command</h3>
      {osCommands === null && <div style={muted}>loading…</div>}
      {osCommands && osCommands.length === 0 && <div style={muted}>The system couldn't start in this browser.</div>}
      {osCommands && osCommands.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 14px', maxWidth: '72em' }}>
          {osCommands.map((n) => link(n))}
        </div>
      )}
      <p style={{ ...muted, marginTop: 12 }}>
        Click any command to run it. Pipes and redirects work (<span style={{ color: '#5abb9a' }}>ls | grep md &gt; list.txt</span>),
        Tab completes, Ctrl+C stops a command, and <span style={{ color: '#5abb9a' }}>man &lt;command&gt;</span> explains one.
      </p>
    </div>
  );
};

export default HelpCommands;
