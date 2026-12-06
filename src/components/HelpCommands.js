import React from 'react';

// `help`: a short, clickable overview. The full list of system commands is one
// click away (help --all) instead of printed every time.

const link = (cmd, label = cmd, color = '#5abb9a') => (
  <span key={cmd + label} className="command-link" data-command={cmd} style={{ color, cursor: 'pointer' }}>{label}</span>
);

const FEATURED = [
  ['claude', 'Claude Code', '#d97757'],
  ['codex', 'OpenAI Codex', '#7fb4ff'],
  ['doom', 'DOOM in a tab'],
  ['shell', 'a terminal tab'],
  ['git clone https://github.com/Kuberwastaken/claurst', 'clone a repo', '#5abb9a', 'git clone …'],
  ['python', 'Python'],
];

const PORTFOLIO = [
  ['me', ['who', 'skills', 'projects', 'resume', 'blog', 'neofetch']],
  ['contact', ['email', 'linkedin', 'twitter', 'github']],
  ['fun', ['games', 'hackermode', 'background', 'calculator']],
];

const muted = { color: 'rgba(255,235,205,.6)' };

const HelpCommands = () => (
  <div style={{ margin: '20px 0', lineHeight: 1.6 }}>
    <p style={{ margin: '0 0 10px', maxWidth: '60em' }}>
      This terminal is also a full Unix-like computer running in your browser tab: files saved in your browser,
      Node.js, Python, git, and 200+ commands. Nothing runs on a server.
    </p>
    <div>
      <span style={muted}>try: </span>
      {FEATURED.map(([cmd, desc, color, label], i) => (
        <React.Fragment key={cmd}>
          {i > 0 && <span style={muted}> · </span>}
          {link(cmd, label || cmd, color)} <span style={muted}>({desc})</span>
        </React.Fragment>
      ))}
    </div>
    {PORTFOLIO.map(([group, cmds]) => (
      <div key={group}>
        <span style={muted}>{group}: </span>
        {cmds.map((cmd, i) => <React.Fragment key={cmd}>{i > 0 && ', '}{link(cmd)}</React.Fragment>)}
      </div>
    ))}
    <p style={{ ...muted, marginTop: 10 }}>
      Every system command: {link('help --all')} · how one works: <span style={{ color: '#5abb9a' }}>man &lt;command&gt;</span> · Tab completes, Ctrl+C stops
    </p>
  </div>
);

export default HelpCommands;
