import profileData from '../data/profile.json';

// Also printed by `skills` in shell tabs (commands/site.ts)
export const SKILLS_INTRO = `I work almost entirely through AI agents and harnesses, so the language, stack or framework is
  whatever suits the job best, and it's usually abstracted away anyway. I started
  <a href="https://github.com/Kuberwastaken/claurst" target="_blank" rel="noopener noreferrer">Claurst</a> barely knowing
  Rust, learned it properly while building it, and ended up shipping 500k+ lines of a TUI agent harness along the way.
  That said, here's what I like working with:`;

const generateSkillsHTML = () => {
  const categories = Object.entries(profileData.skills).map(([category, skills]) => `
    <div class="skill-row">
      <span class="skill-cat">${category.toLowerCase()}</span>
      <span class="skill-items">${skills.map(skill => `<span class="skill-item" data-tooltip="${skill.desc}">${skill.name}</span>`).join(' <span class="skill-sep">·</span> ')}</span>
    </div>
  `).join('');

  return `
<div class="skills-container">
  <p class="skills-intro">${SKILLS_INTRO}</p>
  <div class="skills-head">$ ls ~/skills</div>
  ${categories}
</div>

<style>
.skills-container {
  --primary-color: #56b494;
  --bg-color: #1e1e1e;
  --text-color: #ffebcd;

  font-family: 'Geist Mono', 'Courier New', monospace;
  max-width: 900px;
  margin: 0;
  padding: 10px 0;
  line-height: 1.9;
  text-align: left;
}

.skills-intro {
  color: var(--text-color);
  line-height: 1.6;
  margin: 0 0 18px;
}

.skills-intro a {
  color: var(--primary-color);
  text-decoration: underline;
}

.skills-head {
  color: var(--primary-color);
  opacity: 0.7;
  margin-bottom: 14px;
}

.skill-row {
  display: flex;
  align-items: baseline;
  gap: 18px;
  padding: 4px 0;
}

.skill-cat {
  color: var(--primary-color);
  font-weight: 700;
  min-width: 110px;
  flex-shrink: 0;
}

.skill-cat::after {
  content: ':';
}

.skill-items {
  color: var(--text-color);
}

.skill-item {
  position: relative;
  cursor: default;
  transition: color 0.15s ease;
}

.skill-item:hover {
  color: var(--primary-color);
}

.skill-sep {
  color: rgba(86, 180, 148, 0.35);
  padding: 0 4px;
}

/* Tooltip */
.skill-item::after {
  content: attr(data-tooltip);
  position: absolute;
  bottom: 100%;
  left: 0;
  transform: translateY(-6px);
  opacity: 0;
  background: var(--bg-color);
  color: var(--primary-color);
  padding: 4px 10px;
  border-radius: 5px;
  font-size: 0.72em;
  white-space: nowrap;
  pointer-events: none;
  transition: all 0.2s ease;
  border: 1px solid rgba(86, 180, 148, 0.25);
  z-index: 10;
}

.skill-item:hover::after {
  opacity: 1;
  transform: translateY(0);
}

@container page (max-width: 600px) {
  .skill-row {
    flex-direction: column;
    gap: 0;
    padding: 6px 0;
  }

  .skill-cat {
    min-width: 0;
  }

  .skill-items {
    align-self: stretch; /* wrap instead of max-content width */
  }

  .skill-item::after {
    display: none; /* no tooltips on touch */
  }
}
</style>
`;
};

const skillsBar = generateSkillsHTML();

export default skillsBar;
