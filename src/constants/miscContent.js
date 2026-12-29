const link = (cmd, label, what) =>
  `<a href="/#/${cmd}" class="command-link" data-command="${cmd}" style="color: #5abb9a;">[${label}]</a> - ${what}<br>`;

const miscContent = `
<div style="margin: 20px 0;">
  <h3>Games:</h3>
  <p style="margin: 10px 0;">
    ${link('doom', 'doom', 'Play DOOM (1993) in its own tab, keyboard or touch controls')}
    ${link('thebackdooms', 'backdooms', 'Play The Backdooms')}
    ${link('snake', 'snake', 'Play Snake')}
    ${link('tetris', 'tetris', 'Play Tetris')}
    ${link('2048', '2048', 'Play 2048')}
    ${link('flappybird', 'flappybird', 'Play Flappy Bird')}
    ${link('gameoflife', 'gameoflife', "Play Kuber's Game of Life")}
  </p>
  <h3>Utilities:</h3>
  <p style="margin: 10px 0;">
    ${link('secret', 'SECRET', '?????')}
    ${link('ascii-selfie', 'ascii-selfie', 'See a selfie of me :)')}
    ${link('calculator', 'calculator', 'People build projects for calculators, I put calculators in projects')}
    ${link('qr-generator', 'qr-generator', 'Make a QR code for text or a URL')}
    ${link('password-generator', 'password-generator', 'Make a secure password')}
    ${link('github-feed', 'github-feed', 'Live updates from my GitHub repositories')}
    ${link('neofetch', 'neofetch', 'Neofetch')}
    ${link('theme', 'theme', 'Change the theme')}
    ${link('hackermode', 'hackermode', 'Toggle the Matrix effect')}
    ${link('clear', 'clear', 'Clear the screen (or c)')}
  </p>
  <h3>Search:</h3>
  <p style="margin: 10px 0;">
    ${link('google', 'google query', 'Search Google')}
    ${link('youtube', 'youtube query', 'Search YouTube')}
    ${link('wiki', 'wiki query', 'Search Wikipedia')}
    ${link('chatgpt', 'chatgpt query', 'Ask ChatGPT')}
    ${link('perplexity', 'perplexity query', 'Ask Perplexity')}
  </p>
</div>`;

export default miscContent;
