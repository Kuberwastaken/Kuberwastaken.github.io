import React from 'react';

// `help`: short and clickable, in the same [command] style as the welcome screen.

// Commands that are really pages elsewhere on kuber.studio link there directly.
const HREFS = { math: '/math/' };

const cmd = (name) => (
  <a key={name} href={HREFS[name] || `/#/${name}`} className="command-link" data-command={name} style={{ color: '#5abb9a', cursor: 'pointer' }}>[{name}]</a>
);

const row = (names) => names.map((n, i) => <React.Fragment key={n}>{i > 0 && ' '}{cmd(n)}</React.Fragment>);

const HelpCommands = () => (
  <div style={{ margin: '20px 0', lineHeight: 1.7 }}>
    <h3>About me:</h3>
    <p>{row(['who', 'skills', 'projects', 'resume', 'blog', 'math', 'misc'])}</p>
    <h3>Contact me:</h3>
    <p>{row(['email', 'linkedin', 'twitter', 'github'])}</p>
    <h3>This site is also a computer:</h3>
    <p style={{ maxWidth: '60em' }}>
      The terminal runs a full Unix-like OS in your browser tab: a shell with 200+ commands, a filesystem saved
      in your browser, Node.js, Python, git, and Claude Code and Codex in their own tabs. Nothing runs on a server.
    </p>
    <p>{row(['claude', 'codex', 'doom', 'shell', 'ls', 'python'])}</p>
    <p style={{ color: 'rgba(255,235,205,.6)' }}>Most Unix commands work here. Try man &lt;command&gt;.</p>
  </div>
);

export default HelpCommands;
