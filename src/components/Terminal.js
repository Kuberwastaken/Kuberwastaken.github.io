import React, { useState, useRef, useEffect, Suspense, lazy, useCallback, useMemo } from 'react';
import { useTheme } from '../context/ThemeContext';
import skillsBar from '../constants/skillsBar';
import helpContent from '../constants/helpContent';
import { showNeofetch } from '../constants/neofetchContent';
import { getAsciiArt } from '../constants/asciiSelfie';
import gamesContent from '../constants/gamesContent';
import miscContent from '../constants/miscContent';
import HollywoodEffect from './HollywoodEffect/HollywoodEffect';
import WhoamiCard from './WhoamiCard';
import HelpCommands from './HelpCommands';
import ProjectsMasonry from '../constants/projectsContent';
import { getSystem, preloadSystem, systemStartError } from '../utils/system-loader';
import { trackCommand } from '../utils/track-command';
import { ansiToHtml } from '../utils/ansi';
import { pageWidth, onPageResize } from '../utils/page-width';

// Lazy load heavy game components
const Calculator = lazy(() => import('./Calculator/Calculator'));
const SnakeGame = lazy(() => import('./SnakeGame/SnakeGame'));
const TetrisGame = lazy(() => import('./TetrisGame/TetrisGame'));
const Game2048 = lazy(() => import('./Game2048/Game2048'));
const TerminalFlappyBird = lazy(() => import('./FlappyBird/TerminalFlappyBird'));
const GameOfLife = lazy(() => import('./GameOfLife/GameOfLife'));
const RickrollAnimation = lazy(() => import('./RickrollAnimation'));

// Lazy load utility components
const QRGenerator = lazy(() => import('./QRGenerator/QRGenerator'));
const PasswordGenerator = lazy(() => import('./PasswordGenerator/PasswordGenerator'));
const GitHubFeed = lazy(() => import('./GitHubFeed/GitHubFeed'));

// Memoized Levenshtein distance calculation
const levenshteinDistance = (str1, str2) => {
  const m = str1.length;
  const n = str2.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i - 1][j - 1], dp[i][j - 1]);
      }
    }
  }
  return dp[m][n];
};

// Memoized command similarity finder
const findSimilarCommands = (input, availableCommands) => {
  const suggestions = availableCommands
    .map(cmd => ({
      command: cmd,
      distance: levenshteinDistance(input.toLowerCase(), cmd.toLowerCase())
    }))
    .filter(({ distance }) => distance <= 2 && distance > 0)
    .sort((a, b) => a.distance - b.distance)
    .map(({ command }) => command);

  return suggestions.slice(0, 3); // Return top 3 suggestions
};

// Portfolio commands that share a name with a real Unix/OS command. Typed bare they
// keep their portfolio meaning (gh opens GitHub, cv opens the resume…); with
// arguments they go to the OS (gh auth login, time ls, rm notes.txt…).
const SHARED_NAMES = new Set(['gh', 'cv', 'time', 'date', 'rm', 'sudo', 'help', 'clear', 'c', 'w', 'who', 's', 'b', 'g', 'nf', 'em', 'li', 'yt', 'ds', 'pj', 'sk', 'resume']);
const SHELL_SYNTAX = /[|<>;&`$(){}=*?~\[\]]|^\.{0,2}\//;
const OS_ENTRY_COMMANDS = new Set(['shell', 'os', 'terminal', 'bash', 'sh', 'zsh']);

const displayCwd = (cwd) => {
  if (!cwd) return '~';
  return cwd === '/home/user' ? '~' : cwd.startsWith('/home/user/') ? '~' + cwd.slice('/home/user'.length) : cwd;
};

let osEntrySeq = 0;

const Terminal = () => {
  const [output, setOutput] = useState([]);
  const [commandHistory, setCommandHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= 768);
  const [input, setInput] = useState('');
  const [hackermode, setHackermode] = useState(false);
  const [osBusy, setOsBusy] = useState(false);
  const [cwd, setCwd] = useState('/home/user');
  const osBusyRef = useRef(false);
  const inputRef = useRef(null);
  const terminalRef = useRef(null);
  const suppressAutoScrollRef = useRef(false);
  const pendingScrollOffsetRef = useRef(0);
  const lastHandledHashRef = useRef('');
  const { changeBackgroundColor, backgrounds } = useTheme();

  // Memoized available commands array
  const availableCommands = useMemo(() => [
    'help', 'skills', 's', 'github', 'gh', 'discord', 'ds', 'email', 'em',
    'youtube', 'yt', 'linkedin', 'li', 'twitter',
    'ascii-selfie', 'projects', 'pj',
    'blog', 'b', 'math', 'm', 'misc', 'miscellaneous', 'clear', 'c', 'games', 'g', 'who', 'w', 'wiki', 'wikipedia',
    'chatgpt', 'gpt', 'neofetch', 'nf', 'resume',
    'cv', 'google', 'snake', 'backdooms', 'tetris', '2048',
    'flappybird', 'gameoflife', 'time', 'date', 'background', 'theme', 'themes', 'bg',
    'color', 'calculator', 'perplexity', 'perp', 'hackermode', 'qr-generator',
    'password-generator', 'github-feed', 'rm', 'sudo'
  ], []);

  // Memoized banners to avoid recreation on every render
  const banners = useMemo(() => ({
    large: `
 
.##....##.##.....##.########..########.########.........##.....##.########.##.....##.########....###...
.##...##..##.....##.##.....##.##.......##.....##........###...###.##.......##.....##....##......##.##..
.##..##...##.....##.##.....##.##.......##.....##........####.####.##.......##.....##....##.....##...##.
.#####....##.....##.########..######...########.........##.###.##.######...#########....##....##.....##
.##..##...##.....##.##.....##.##.......##...##..........##.....##.##.......##.....##....##....#########
.##...##..##.....##.##.....##.##.......##....##.........##.....##.##.......##.....##....##....##.....##
.##....##..#######..########..########.##.....##........##.....##.########.##.....##....##....##.....##                                                              `,
    small: `
..##....##....##.....##..
..##...##.....###...###..
..##..##......####.####..
..#####.......##.###.##..
..##..##......##.....##..
..##...##.....##.....##..
..##....##....##.....##..`
  }), []);

  // Memoized add to output function
  const addToOutput = useCallback((newEntry) => {
    setOutput(prev => {
      const updated = [...prev, newEntry];
      // Keep only the last 100 entries to prevent memory bloat
      return updated.length > 100 ? updated.slice(-100) : updated;
    });
  }, []);

  // Run a line in the in-browser OS and stream its output into one entry.
  const runInOS = useCallback(async (line) => {
    const id = ++osEntrySeq;
    let text = '';
    let scheduled = false;
    const flush = () => {
      scheduled = false;
      const snapshot = text;
      setOutput(prev => prev.map(e => (e.id === id ? { ...e, text: snapshot } : e)));
    };
    const push = (chunk) => {
      text += chunk;
      if (!scheduled) { scheduled = true; requestAnimationFrame(flush); }
    };
    addToOutput({ type: 'os', id, text: '' });
    osBusyRef.current = true;
    setOsBusy(true);
    let sys;
    const slow = setTimeout(() => push('\x1b[2mstarting the system…\x1b[0m\r'), 250);
    try {
      sys = await getSystem();
    } catch (e) {
      clearTimeout(slow);
      push(`\x1b[31m${systemStartError(e)}\x1b[0m\n`);
      osBusyRef.current = false;
      setOsBusy(false);
      return;
    }
    clearTimeout(slow);
    if (text.startsWith('\x1b[2mstarting')) text = '';
    const charW = 9.6;
    const cols = Math.max(40, Math.floor(((terminalRef.current?.clientWidth || 960) - 32) / charW));
    let code = 0;
    // Full-screen programs move to their own tab; say so here instead of a blank line.
    const onTab = (e) => push(`\x1b[2m↗ running in the "${e.detail?.title}" tab above\x1b[0m\n`);
    window.addEventListener('ks-command-tab', onTab);
    try {
      code = await sys.run(line, { out: push, err: (s) => push(`\x1b[31m${s}\x1b[0m`) }, { cols });
    } catch (e) {
      push(`\x1b[31m${e && e.message ? e.message : e}\x1b[0m\n`);
    } finally {
      window.removeEventListener('ks-command-tab', onTab);
    }
    if (code === 127 || /command not found/.test(text.slice(-200))) {
      const first = line.trim().split(/\s+/)[0];
      const suggestions = findSimilarCommands(first, availableCommands);
      if (suggestions.length) push(`did you mean: ${suggestions.join(', ')}?\n`);
    }
    flush();
    setCwd(sys.shell.cwd);
    osBusyRef.current = false;
    setOsBusy(false);
    requestAnimationFrame(() => { if (!document.documentElement.classList.contains("ks-stage-open")) inputRef.current?.focus(); });
  }, [addToOutput, availableCommands]);

  const openOsShell = useCallback(async () => {
    addToOutput({ type: 'output', content: 'Opening the full terminal… (type <span style="color:#5abb9a">exit</span> to come back)' });
    try {
      const sys = await getSystem();
      await sys.openShell();
      setCwd(sys.shell.cwd);
    } catch (e) {
      addToOutput({ type: 'output', content: systemStartError(e) });
    }
    requestAnimationFrame(() => { if (!document.documentElement.classList.contains("ks-stage-open")) inputRef.current?.focus(); });
  }, [addToOutput]);

  // Memoized similar commands finder
  const getSimilarCommands = useCallback((input) => {
    return findSimilarCommands(input, availableCommands);
  }, [availableCommands]);

  // Memoized command handler (defined early to avoid dependency issues)
  const handleCommand = useCallback((command) => {
    // "claude code …" / "claude-code …" are Claude Code too
    const raw = command.trim().replace(/^claude(?:\s+code|-code)(?=\s|$)/i, 'claude');
    const [cmd, ...args] = raw.toLowerCase().split(/\s+/);
    const argument = args.join(' ');

    // Jokes stay jokes.
    const isRmJoke = (cmd === 'rm' && argument === '-rf /') || (cmd === 'sudo' && argument === 'rm -rf /');
    if (OS_ENTRY_COMMANDS.has(cmd) && args.length === 0) {
      openOsShell();
      setInput('');
      return;
    }
    const isPortfolio = availableCommands.includes(cmd) || ['secret', 'tos', 'thebackdooms', 'wikipedia'].includes(cmd);
    const goesToOS = !isRmJoke && (
      SHELL_SYNTAX.test(raw) ||
      !isPortfolio ||
      (SHARED_NAMES.has(cmd) && args.length > 0 && !['help'].includes(cmd) ? true : false) ||
      (cmd === 'help' && args.length > 0)
    );
    if (goesToOS && !['google', 'wiki', 'wikipedia', 'chatgpt', 'gpt', 'perplexity', 'perp', 'background', 'theme', 'themes', 'bg'].includes(cmd)) {
      runInOS(raw);
      setInput('');
      return;
    }

    // Unknown commands were routed to the OS above.
    if (false) {
      const suggestions = getSimilarCommands(cmd);
      if (suggestions.length > 0) {
        const suggestionLinks = suggestions
          .map(suggestion => `<a href="/#/${suggestion}" class="command-link" style="color: #5abb9a; cursor: pointer;" data-command="${suggestion}">${suggestion}</a>`)
          .join(', ');
        addToOutput({ type: 'output', content: `Command not found. Did you mean: ${suggestionLinks}?` });
        return;
      }
    }

    switch (cmd) {
      case 'skills':
      case 'sk':
      case 's':
        addToOutput({ type: 'output', content: skillsBar });
        break;
      case 'github':
      case 'gh':
        window.open('https://github.com/Kuberwastaken', '_blank');
        addToOutput({ type: 'output', content: 'Opening GitHub profile...' });
        break;
      case 'discord':
      case 'ds':
        window.open('https://discord.com/users/1296085958374068316', '_blank');
        addToOutput({ type: 'output', content: 'Opening Discord profile...' });
        break;
      case 'email':
      case 'em':
        window.open('mailto:kuberhob@gmail.com', '_blank');
        addToOutput({ type: 'output', content: 'Opening email client...' });
        break;
      case 'youtube':
      case 'yt':
        window.open('https://www.youtube.com/@Kuberwastaken', '_blank');
        addToOutput({ type: 'output', content: 'Opening YouTube channel...' });
        break;
      case 'linkedin':
      case 'li':
        window.open('https://www.linkedin.com/in/kubermehta/', '_blank');
        addToOutput({ type: 'output', content: 'Opening LinkedIn profile...' });
        break;
      case 'twitter':
        window.open('https://x.com/Kuberwastaken', '_blank');
        addToOutput({ type: 'output', content: 'I refuse to call it X lol' });
        break;
      case 'ascii-selfie':
        addToOutput({ type: 'output', content: getAsciiArt() });
        break;
      case 'projects':
      case 'pj':
        // Temporarily disable full autoscroll and request a tiny partial scroll
        suppressAutoScrollRef.current = true;
        pendingScrollOffsetRef.current = Math.round((terminalRef.current?.clientHeight || 0) * 0.8) || 450;
        addToOutput({ type: 'component', content: <ProjectsMasonry /> });
        // Re-enable autoscroll shortly after render settles
        setTimeout(() => { suppressAutoScrollRef.current = false; }, 600);
        break;
      case 'blog':
      case 'b':
        window.open('https://kuber.studio/blog/', '_blank');
        addToOutput({ type: 'output', content: 'Opening blog...' });
        break;
      case 'math':
      case 'm':
        window.open('https://kuber.studio/math/', '_blank');
        addToOutput({ type: 'output', content: 'Opening math...' });
        break;
      case 'misc':
      case 'miscellaneous':
        addToOutput({ type: 'output', content: miscContent });
        break;
      case 'clear':
      case 'c':
        setOutput([]);
        break;
      case 'games':
      case 'g':
        addToOutput({ type: 'output', content: gamesContent });
        break;
      case 'help':
        addToOutput({ type: 'component', content: <HelpCommands /> });
        break;
      case "neofetch":
      case "nf":
        showNeofetch(addToOutput);
        break;
      case 'resume':
      case 'cv':
        window.open('https://resume.kuber.studio/', '_blank');
        addToOutput({ type: 'output', content: 'Opening resume...' });
        break;
      case 'google':
        if (argument) {
          window.open(`https://www.google.com/search?q=${encodeURIComponent(argument)}`, '_blank');
          addToOutput({ type: 'output', content: `Searching Google for: ${argument}` });
        } else {
          addToOutput({ type: 'output', content: 'Please provide a search query.' });
        }
        break;
      case 'who':
      case 'w':
        if (isMobile) suppressAutoScrollRef.current = true;
        addToOutput({ type: 'component', content: <WhoamiCard /> });
        if (isMobile) {
          window.setTimeout(() => {
            const cards = document.querySelectorAll('.whoami-glass-card');
            cards[cards.length - 1]?.scrollIntoView({ block: 'start' });
            suppressAutoScrollRef.current = false;
          }, 100);
        }
        break;
      case 'wiki':
      case 'wikipedia':
        if (argument) {
          window.open(`https://wikipedia.org/w/index.php?search=${encodeURIComponent(argument)}`, '_blank');
          addToOutput({ type: 'output', content: `Searching Wikipedia for: ${argument}` });
        } else {
          addToOutput({ type: 'output', content: 'Please provide a search query.' });
        }
        break;
      case 'chatgpt':
      case 'gpt':
        if (argument) {
          window.open(`https://chatgpt.com/?q=${encodeURIComponent(argument)}`, '_blank');
          addToOutput({ type: 'output', content: `Searching ChatGPT for: ${argument}` });
        } else {
          addToOutput({ type: 'output', content: 'Please provide a search query.' });
        }
        break;
      case 'perplexity':
      case 'perp':
        if (argument) {
          window.open(`https://www.perplexity.ai/?q=${encodeURIComponent(argument)}`, '_blank');
          addToOutput({ type: 'output', content: `Searching Perplexity for: ${argument}` });
        } else {
          addToOutput({ type: 'output', content: 'Please provide a search query.' });
        }
        break;
      case 'hackermode':
        setHackermode(prev => !prev);
        addToOutput({ type: 'output', content: `Hackermode ${hackermode ? 'deactivated' : 'activated'}` });
        break;
      case 'calculator':
        addToOutput({
          type: 'component', content: (
            <Suspense fallback={<div>Loading calculator...</div>}>
              <Calculator />
            </Suspense>
          )
        });
        break;
      case 'qr-generator':
        addToOutput({
          type: 'component', content: (
            <Suspense fallback={<div>Loading QR Generator...</div>}>
              <QRGenerator />
            </Suspense>
          )
        });
        break;
      case 'password-generator':
        addToOutput({
          type: 'component', content: (
            <Suspense fallback={<div>Loading Password Generator...</div>}>
              <PasswordGenerator />
            </Suspense>
          )
        });
        break;
      case 'github-feed':
        addToOutput({
          type: 'component', content: (
            <Suspense fallback={<div>Loading GitHub Feed...</div>}>
              <GitHubFeed />
            </Suspense>
          )
        });
        break;
      case 'snake':
        addToOutput({
          type: 'component', content: (
            <Suspense fallback={<div>Loading Snake game...</div>}>
              <SnakeGame />
            </Suspense>
          )
        });
        break;
      case 'backdooms':
      case 'thebackdooms':
        window.open('https://kuber.studio/backdooms/', '_blank');
        addToOutput({ type: 'output', content: 'Opening The Backdooms...' });
        break;
      case 'tetris':
        addToOutput({
          type: 'component', content: (
            <Suspense fallback={<div>Loading Tetris game...</div>}>
              <TetrisGame />
            </Suspense>
          )
        });
        break;
      case '2048':
        addToOutput({
          type: 'component', content: (
            <Suspense fallback={<div>Loading 2048 game...</div>}>
              <Game2048 />
            </Suspense>
          )
        });
        break;
      case 'flappybird':
        addToOutput({
          type: 'component', content: (
            <Suspense fallback={<div>Loading Flappy Bird game...</div>}>
              <TerminalFlappyBird />
            </Suspense>
          )
        });
        break;
      case 'gameoflife':
        addToOutput({
          type: 'component', content: (
            <Suspense fallback={<div>Loading Game of Life...</div>}>
              <GameOfLife />
            </Suspense>
          )
        });
        break;
      case 'secret':
        addToOutput({
          type: 'component', content: (
            <Suspense fallback={<div>Loading secret...</div>}>
              <RickrollAnimation />
            </Suspense>
          )
        });
        break;
      case 'time':
        addToOutput({ type: 'output', content: `Current Time: ${new Date().toLocaleTimeString()}` });
        break;
      case 'date':
        addToOutput({ type: 'output', content: `Current Date: ${new Date().toLocaleDateString()}` });
        break;
      case 'background':
      case 'theme':
      case 'themes':
      case 'bg':
      case 'color':
        if (argument) {
          const selectedBackground = [...backgrounds.solid, ...backgrounds.gradients].find(bg => bg.name.toLowerCase() === argument.toLowerCase());
          if (selectedBackground) {
            changeBackgroundColor(selectedBackground.value);
            addToOutput({ type: 'output', content: `Background changed to ${selectedBackground.name}` });
          } else {
            addToOutput({ type: 'output', content: 'Invalid background. Please choose from the list.' });
          }
        } else {
          const backgroundOptions = [...backgrounds.solid, ...backgrounds.gradients].map(bg => (
            `<div key="${bg.name}" style="display: inline-block; margin: 5px;">
                <div style="width: 50px; height: 50px; background: ${bg.value}; cursor: pointer;" onclick="document.dispatchEvent(new CustomEvent('backgroundSelected', { detail: '${bg.name}' }))"></div>
              </div>`
          )).join('');
          addToOutput({ type: 'output', content: `<div style="display: flex; flex-wrap: wrap;">${backgroundOptions}</div>` });
        }
        break;
      case 'tos':
        window.open('/tos', '_blank');
        addToOutput({ type: 'output', content: 'Opening Terms of Service...' });
        break;
      case 'rm':
        if (argument === '-rf /') {
          addToOutput({ type: 'output', content: 'Deleting root filesystem... just kidding, goodbye!' });
          setHackermode(true);
          const allBgs = [...backgrounds.solid, ...backgrounds.gradients];
          let bgIndex = 0;
          document.body.style.transition = 'none'; // skip CSS transition
          const bgInterval = setInterval(() => {
            const currentBg = allBgs[bgIndex].value;
            changeBackgroundColor(currentBg);
            document.body.style.background = currentBg;
            bgIndex = (bgIndex + 1) % allBgs.length;
          }, 50);

          setTimeout(() => {
            clearInterval(bgInterval);
            window.close();
            // Fallback if window.close() fails due to browser security
            document.body.style.background = '#000';
            document.body.style.transition = '';
            document.body.innerHTML = '<div style="background:#000;color:#0f0;height:100vh;display:flex;align-items:center;justify-content:center;font-family:monospace;font-size:24px;">Connection closed.</div>';
          }, 4500);
        } else {
          addToOutput({ type: 'output', content: `rm: cannot remove '${argument}': No such file or directory` });
        }
        break;
      case 'sudo':
        if (argument === 'rm -rf /') {
          addToOutput({ type: 'output', content: '[sudo] password for kuber: *******\nDeleting root filesystem... goodbye!' });
          setHackermode(true);
          const allBgs = [...backgrounds.solid, ...backgrounds.gradients];
          let bgIndex = 0;
          document.body.style.transition = 'none'; // skip CSS transition
          const bgInterval = setInterval(() => {
            const currentBg = allBgs[bgIndex].value;
            changeBackgroundColor(currentBg);
            document.body.style.background = currentBg;
            bgIndex = (bgIndex + 1) % allBgs.length;
          }, 50);

          setTimeout(() => {
            clearInterval(bgInterval);
            window.close();
            // Fallback if window.close() fails due to browser security
            document.body.style.background = '#000';
            document.body.style.transition = '';
            document.body.innerHTML = '<div style="background:#000;color:#0f0;height:100vh;display:flex;align-items:center;justify-content:center;font-family:monospace;font-size:24px;">Connection closed.</div>';
          }, 4500);
        } else {
          addToOutput({ type: 'output', content: `sudo: ${argument}: command not found` });
        }
        break;
      default:
        addToOutput({ type: 'output', content: 'Command not found. Type "help" for a list of commands.' });
        break;
    }
    setInput(''); // Clear the input field after handling the command
  }, [availableCommands, getSimilarCommands, addToOutput, hackermode, setHackermode, backgrounds, changeBackgroundColor, isMobile, runInOS, openOsShell]);

  // Memoized command execution function
  const executeCommand = useCallback((command) => {
    setCommandHistory(prev => [...prev, command]);
    setHistoryIndex(-1);
    setInput('');
    trackCommand(command);
    handleCommand(command);
  }, [handleCommand]);

  // Memoized typing simulation function
  const simulateTyping = useCallback((command) => {
    if (!command || typeof command !== 'string') {
      console.error('Invalid command:', command);
      return;
    }

    // Clean the command string to ensure no undefined characters
    const cleanCommand = command.trim();
    if (!cleanCommand) {
      console.error('Empty command after trimming:', command);
      return;
    }

    let index = 0;
    setInput(''); // Clear input
    const interval = setInterval(() => {
      if (index < cleanCommand.length) {
        const char = cleanCommand[index];
        if (char !== undefined && char !== null) {
          setInput((prev) => prev + char); // Add each character
        }
        index++;
      } else {
        clearInterval(interval);
        executeCommand(cleanCommand);
      }
    }, Math.max(18, Math.min(100, Math.floor(1000 / cleanCommand.length))));
  }, [executeCommand]);

  // Site commands typed in a shell tab that need the page (games, themes, neofetch…)
  useEffect(() => {
    const onPageCommand = (e) => simulateTyping(e.detail);
    window.addEventListener('ks-page-command', onPageCommand);
    return () => window.removeEventListener('ks-page-command', onPageCommand);
  }, [simulateTyping]);

  // Convert URL hash to a terminal command and auto-execute
  useEffect(() => {
    const parseHashToCommand = (hash) => {
      if (!hash) return null;
      // remove leading # or #/
      const cleaned = hash.replace(/^#\/?/, '');
      if (!cleaned) return null;
      const parts = cleaned.split('/').filter(Boolean).map(p => {
        try { return decodeURIComponent(p); } catch { return p; }
      });
      if (parts.length === 0) return null;
      const head = (parts[0] || '').toLowerCase();
      const tail = parts.slice(1);
      const joinTail = tail.join(' ');

      // Map hash paths to commands
      switch (head) {
        case 'projects':
          return 'projects';
        case 'who':
          return 'who';
        case 'help':
          return 'help';
        case 'seed':
          // shared workspace links: #/seed/<id> loads those files into ~
          return tail.length ? `seed load ${tail[0]}` : 'help';
        case 'misc':
          // e.g., #/misc/calculator -> 'calculator'; bare #/misc -> 'misc'
          return tail.length ? joinTail.toLowerCase() : 'misc';
        case 'games':
          // e.g., #/games/snake -> 'snake'
          return tail.length ? tail[0].toLowerCase() : 'games';
        case 'google':
        case 'youtube':
        case 'wiki':
        case 'wikipedia':
        case 'chatgpt':
        case 'perplexity':
          // e.g., #/google/hello%20world -> 'google hello world'
          return tail.length ? `${head} ${joinTail}` : head;
        case 'background':
        case 'theme':
        case 'themes':
        case 'bg':
        case 'color':
          return tail.length ? `${head} ${joinTail}` : head;
        default: {
          // Direct command passthrough if supported
          // Examples: #/resume, #/cv, #/calculator, #/snake, #/2048
          const direct = [head, ...tail].join(' ').trim();
          return direct || null;
        }
      }
    };

    const maybeRunFromHash = () => {
      const { hash } = window.location;
      if (!hash || hash === '#' || hash === lastHandledHashRef.current) return;
      const cmd = parseHashToCommand(hash);
      if (cmd && typeof cmd === 'string') {
        lastHandledHashRef.current = hash;
        // Mirror typed input line for consistency and add to history
        addToOutput({ type: 'input', content: cmd, cwd: '/home/user' });
        executeCommand(cmd);
      }
    };

    // Run on initial load (after a microtask so React mount settles)
    Promise.resolve().then(maybeRunFromHash);
    window.addEventListener('hashchange', maybeRunFromHash);
    return () => window.removeEventListener('hashchange', maybeRunFromHash);
  }, [addToOutput, executeCommand]);

  // Files dropped on the page land in the OS filesystem (see system.ts).
  useEffect(() => {
    const onDrop = (e) => {
      const names = (e.detail?.paths || []).map(p => p.split('/').pop()).join(', ');
      addToOutput({ type: 'output', content: `<span style="color:#5abb9a">✓</span> uploaded ${names.replace(/</g, '&lt;')} to ${displayCwd(e.detail?.cwd)}` });
    };
    window.addEventListener('ks-files-dropped', onDrop);
    return () => window.removeEventListener('ks-files-dropped', onDrop);
  }, [addToOutput]);

  // When an OS command finishes the prompt reappears: focus it once it's visible
  // (not while another tab is in front).
  useEffect(() => {
    if (osBusy) return;
    if (document.documentElement.classList.contains('ks-stage-open')) return;
    inputRef.current?.focus();
  }, [osBusy]);

  // Back on tab 1 (the page) after using a program tab: give the prompt focus again.
  useEffect(() => {
    const onPageTab = () => requestAnimationFrame(() => inputRef.current?.focus());
    window.addEventListener('ks-page-tab', onPageTab);
    return () => window.removeEventListener('ks-page-tab', onPageTab);
  }, []);

  useEffect(() => {
    // The page's own width: smaller than the window when it's a tiled pane
    const handleResize = () => setIsMobile(pageWidth() <= 768);
    handleResize();
    return onPageResize(handleResize);
  }, []);

  useEffect(() => {
    const welcomeMessage = `
      <div style="margin-bottom: 20px;">
      <div class="welcome-banner">
      <pre class="banner-large" style="color: #5abb9a;">
    ${banners.large}
      </pre>
      <pre class="banner-small" style="color: #5abb9a;">
    ${banners.small}
      </pre>
      </div>
      <div style="margin: 20px 0;">
      <p>Welcome to my website! (v1.6.9)
      <p style="margin-top: 8px;">Type <a href="/#/help" class="command-link" data-command="help" style="color: #5abb9a; cursor: pointer;">'help'</a> to see the list of available commands.</p>
      <p style="margin-top: 15px;"><span class="rgb-animation">NEW</span> try <a href="/#/claude" class="command-link" data-command="claude" style="color: #d97757; cursor: pointer; text-decoration: underline;">Claude Code</a> and <a href="/#/codex" class="command-link" data-command="codex" style="color: #7fb4ff; cursor: pointer; text-decoration: underline;">Codex</a> here</p>
      </div>
      </div>`;

    // Only set the welcome/help content if nothing has been printed yet.
    // This avoids overwriting deep-linked commands executed earlier in the mount cycle.
    setOutput(prev => (prev && prev.length)
      ? prev
      : [
        { type: 'output', content: welcomeMessage },
        { type: 'output', content: helpContent }
      ]
    );
    inputRef.current?.focus();
    preloadSystem();

    const observer = new MutationObserver((mutations) => {
      const el = terminalRef.current;
      if (!el) return;

      // Expanding a project row in the mobile projects list is the reader's own
      // action, not new terminal output: don't autoscroll to the bottom for it.
      const inProjectsList = mutations.some((m) => {
        const target = m.target.nodeType === 1 ? m.target : m.target.parentElement;
        return !!(target && target.closest && target.closest('.mobile-projects-list'));
      });
      if (inProjectsList) return;

      if (pendingScrollOffsetRef.current) {
        const newTop = Math.min(el.scrollHeight, el.scrollTop + pendingScrollOffsetRef.current);
        el.scrollTo({ top: newTop, behavior: 'smooth' });
        pendingScrollOffsetRef.current = 0;
        return;
      }

      if (!suppressAutoScrollRef.current) {
        el.scrollTo({
          top: el.scrollHeight,
          behavior: 'smooth'
        });
      }
    });

    if (terminalRef.current) {
      observer.observe(terminalRef.current, { childList: true, subtree: true });
    }

    return () => observer.disconnect();
  }, [isMobile, banners.small, banners.large]);

  useEffect(() => {
    const handleCommandClick = (event) => {
      const link = event.target.closest ? event.target.closest('.command-link') : null;
      if (link) {
        // Command links are real <a href="/#/cmd"> (crawlable, open in a new tab with
        // Ctrl/⌘-click); a plain click types and runs the command here instead.
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const command = link.getAttribute('data-command');
        if (command && command.trim()) {
          simulateTyping(command.trim());
        } else {
          console.error('Invalid command from click:', command);
        }
      }
    };

    document.addEventListener('click', handleCommandClick);

    return () => {
      document.removeEventListener('click', handleCommandClick);
    };
  }, [simulateTyping]);

  const completeInput = async () => {
    const before = input;
    const words = before.split(/\s+/);
    const isFirst = words.length <= 1;
    let candidates = [];
    try {
      const sys = await getSystem();
      candidates = await sys.complete(before);
    } catch { /* OS not available: portfolio commands only */ }
    if (isFirst) {
      const p = words[0] || '';
      candidates = [...new Set([...availableCommands.filter(c => c.startsWith(p.toLowerCase())), ...candidates])];
    }
    if (!candidates.length) return;
    const partial = words[words.length - 1] || '';
    let common = candidates[0];
    for (const c of candidates) { let i = 0; while (i < common.length && c[i] === common[i]) i++; common = common.slice(0, i); }
    if (candidates.length === 1) {
      const done = candidates[0];
      setInput(before.slice(0, before.length - partial.length) + done + (done.endsWith('/') ? '' : ' '));
    } else if (common.length > partial.length) {
      setInput(before.slice(0, before.length - partial.length) + common);
    } else {
      addToOutput({ type: 'input', content: before, cwd });
      addToOutput({ type: 'os', id: ++osEntrySeq, text: candidates.slice(0, 200).join('  ') + '\n' });
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'c' && e.ctrlKey && osBusyRef.current) {
      e.preventDefault();
      getSystem().then(sys => sys.interrupt()).catch(() => {});
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      completeInput();
      return;
    }
    if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      setOutput([]);
      return;
    }
    if (e.key === 'Enter' && osBusyRef.current) {
      e.preventDefault();
      return;
    }
    if (e.key === 'Enter') {
      const command = e.target.value.trim();
      if (command) {
        setCommandHistory(prev => [...prev, command]);
        setHistoryIndex(prev => prev + 1);
        addToOutput({ type: 'input', content: command, cwd });
        trackCommand(command);
        handleCommand(command);
        e.target.value = '';
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (historyIndex > 0) {
        setHistoryIndex(prev => prev - 1);
        setInput(commandHistory[historyIndex - 1]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex < commandHistory.length - 1) {
        setHistoryIndex(prev => prev + 1);
        setInput(commandHistory[historyIndex + 1]);
      } else {
        setHistoryIndex(commandHistory.length);
        setInput('');
      }
    }
  };

  useEffect(() => {
    const handleBackgroundSelected = (event) => {
      const selectedBackground = [...backgrounds.solid, ...backgrounds.gradients].find(bg => bg.name === event.detail);
      if (selectedBackground) {
        changeBackgroundColor(selectedBackground.value);
        addToOutput({ type: 'output', content: `Background changed to ${selectedBackground.name}` });
      }
    };

    document.addEventListener('backgroundSelected', handleBackgroundSelected);

    return () => {
      document.removeEventListener('backgroundSelected', handleBackgroundSelected);
    };
  }, [backgrounds, changeBackgroundColor, addToOutput]);

  return (
    <div id="terminal" className="terminal-container" ref={terminalRef}>
      {hackermode && <HollywoodEffect />}
      {output.map((item, index) => (
        <div key={index}>
          {item.type === 'input' ? (
            <div>
              <span className="ownerTerminal"><b>kuber@profile</b></span>
              <b>:{displayCwd(item.cwd)}$</b> {item.content}
            </div>
          ) : item.type === 'os' ? (
            <pre className="os-output" dangerouslySetInnerHTML={{ __html: ansiToHtml(item.text) }} />
          ) : item.type === 'component' ? (
            <div>{item.content}</div>
          ) : (
            <div dangerouslySetInnerHTML={{ __html: item.content }} />
          )}
        </div>
      ))}

      <div className="command-input" style={osBusy ? { visibility: 'hidden' } : undefined}>
        <span className="prompt">
          <span className="ownerTerminal"><b>kuber@profile</b></span>
          <b>:{displayCwd(cwd)}$</b>
        </span>
        <input
          ref={inputRef}
          type="text"
          className="command-field"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyPress}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck="false"
        />
      </div>
    </div>
  );
};

export default Terminal;
