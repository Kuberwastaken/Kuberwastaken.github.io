import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import projectsBase from '../data/projects.json';
import { pageWidth, onPageResize } from '../utils/page-width';

// Convert simple markdown links and newlines in descriptions to safe HTML
const formatDescriptionToHtml = (raw) => {
  if (!raw || typeof raw !== 'string') return '';
  // Escape HTML
  const escaped = raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
  // Convert [text](url)
  const withLinks = escaped.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_m, text, url) => {
    return `<a href="${url}" target="_blank" rel="noopener noreferrer" style="color: #5abb9a; text-decoration: underline;">${text}</a>`;
  });
  // Convert newlines to <br/>
  return withLinks.replace(/\n/g, '<br/>');
};



// Enforce explicit horizontal-first order on desktop and same order on mobile
const JSDELIVR_BASE = 'https://cdn.jsdelivr.net/gh/Kuberwastaken/Kuberwastaken.github.io/public/images/';

// hidden: true entries stay in llms.txt / profile.json / the index static
// fallback (all generated from projects.json) but are not rendered on the site
const projects = projectsBase.filter(p => !p.hidden && !p.archived);
const archivedProjects = projectsBase.filter(p => !p.hidden && p.archived);
const carouselProjects = [...projects, ...archivedProjects];

// The four small projects go last in the main grid, tiled like every other card
const LAST_TITLES = ['MiniLMs', "What's in a LinkedIn Name?", 'NoGreeting', 'Scorpius'];

const badgeLinks = (project) => {
  const badges = [];

  // Built-in badges first (keep behavior/appearance unchanged)
  if (project.website) {
    badges.push({
      href: project.website,
      alt: 'Website',
      src: 'https://cdn.simpleicons.org/googlechrome/ffebcd',
    });
  }
  if (project.github) {
    badges.push({
      href: project.github,
      alt: 'GitHub',
      src: 'https://cdn.simpleicons.org/github/ffebcd',
    });
  }

  const iconForExtra = (href) =>
    /(?:^|\.)x\.com$|(?:^|\.)twitter\.com$/i.test(new URL(href).hostname)
      ? { alt: 'X post', src: 'https://cdn.simpleicons.org/x/ffebcd' }
      : { alt: 'Post', src: '/globe.svg' };

  // Normalize `extra` into an array of link objects; X/Twitter links get the X icon.
  const normalizeExtra = (extra) => {
    if (!extra) return [];
    const arr = Array.isArray(extra) ? extra : [extra];
    return arr
      .map((item) => {
        if (!item) return null;
        if (typeof item === 'string') {
          return { href: item, ...iconForExtra(item) };
        }
        if (typeof item === 'object') {
          const href = item.href || item.url;
          if (!href) return null;
          const fallback = iconForExtra(href);
          return {
            href,
            alt: item.alt || fallback.alt,
            src: item.src || fallback.src,
          };
        }
        return null;
      })
      .filter(Boolean);
  };

  // Append extras at the end so they are always last
  badges.push(...normalizeExtra(project.extra));

  return badges.map((badge, i) => (
    <a
      key={badge.href + i}
      href={badge.href}
      target="_blank"
      rel="noopener noreferrer"
      style={{ marginRight: 10, marginBottom: 6, display: 'inline-block' }}
    >
      <img
        src={badge.src}
        alt={badge.alt}
        style={{ height: 32, borderRadius: 6, boxShadow: '0 1px 4px #0002' }}
      />
    </a>
  ));
};

const mobileImageFor = (project) => (
  project.mobilePreviewImg ? project.mobilePreviewImg :
    project.title === 'Claurst' ? JSDELIVR_BASE + 'kuberwastaken-claurst-site.jpg' :
      project.title === 'Reference' ? JSDELIVR_BASE + 'kuberwastaken-reference.png' :
        project.title === 'ClawX' ? JSDELIVR_BASE + 'kuberwastaken-clawx.png' :
          project.title === 'Litmus' ? JSDELIVR_BASE + 'kuberwastaken-litmus.png' :
            project.title === 'PicoGPT' ? JSDELIVR_BASE + 'kuberwastaken-picogpt.png' :
              project.title === 'Silverilla' ? JSDELIVR_BASE + 'kuberwastaken-silverilla.png' :
                project.title === 'DOOMme' ? JSDELIVR_BASE + 'kuberwastaken-doomme.gif' :
                  project.title === 'GitHub View Counter' ? JSDELIVR_BASE + 'kuberwastaken-counter.png' :
                    project.title === 'ThisWebsiteIsNotOnline' ? JSDELIVR_BASE + 'kuberwastaken-twino.png' :
                      project.title === 'ORCUS' ? JSDELIVR_BASE + 'kuberwastaken-orcus.png' :
                        project.title === 'Free Deep Research' ? JSDELIVR_BASE + 'kuberwastaken-freedeepresearch.png' :
                          project.title === 'Books Re-imagined' ? JSDELIVR_BASE + 'kuberwastaken-booksreimagined.png' :
                            project.title === 'PolyThink' ? JSDELIVR_BASE + 'kuberwastaken-polythink.png' :
                              project.title === 'MiniLMs' ? JSDELIVR_BASE + 'kuberwastaken-minilms.png' :
                                project.title === 'TREAT' ? JSDELIVR_BASE + 'kuberwastaken-treat.png' :
                                  project.title === 'Engram' ? JSDELIVR_BASE + 'kuberwastaken-engram.png' :
                                    project.title === 'LifeMap' ? JSDELIVR_BASE + 'kuberwastaken-lifemap.jpg' :
                                      project.title === 'SecondYou' ? JSDELIVR_BASE + 'kuberwastaken-secondyou.png' :
                                        project.title === 'PrayGo' ? JSDELIVR_BASE + 'kuberwastaken-praygo.png' :
                                          project.title === 'CottagOS' ? JSDELIVR_BASE + 'kuberwastaken-cottagos.png' :
                                            project.title === 'MEOW' ? JSDELIVR_BASE + 'kuberwastaken-meow.png' :
                                              project.title === 'Strongy' ? JSDELIVR_BASE + 'kuberwastaken-strongy.png' :
                                                project.title === 'Sweeta' ? JSDELIVR_BASE + 'kuberwastaken-sweeta.png' :
                                                  project.title === 'Spica' ? JSDELIVR_BASE + 'kuberwastaken-spica.png' :
                                                  null
);

// Mobile: one browsable index, rows expand in place (no carousel)
const MobileProjectsCarousel = () => {
  const [openTitle, setOpenTitle] = useState(null);

  const renderRow = (project) => {
    const open = openTitle === project.title;
    const img = mobileImageFor(project);
    return (
      <div key={project.title} className={'mpl-row' + (project.archived ? ' mpl-archived' : '')}>
        <button
          className="mpl-head"
          onClick={() => setOpenTitle(open ? null : project.title)}
          aria-expanded={open}
        >
          <span className="mpl-title">{project.title}</span>
          <span className="mpl-caret">{open ? '-' : '+'}</span>
        </button>
        {open && (
          <div className="mpl-body">
            {img && (
              <div className="mpl-imgwrap">
                <img src={img} alt={project.title + ' preview'} loading="lazy" />
              </div>
            )}
            <div
              className="mpl-desc"
              dangerouslySetInnerHTML={{ __html: formatDescriptionToHtml(project.description) }}
            />
            <div className="mpl-badges">{badgeLinks(project)}</div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="mobile-projects-list">
      {projects.map(renderRow)}
      {archivedProjects.length > 0 && (
        <>
          <div className="mpl-archive-label">archive</div>
          {archivedProjects.map(renderRow)}
        </>
      )}
      <style>{`
        @container page (max-width: 700px) {
          .mobile-projects-list { display: block; }
          .project-masonry-card, .projects-grid { display: none !important; }
        }
        @container page (min-width: 701px) {
          .mobile-projects-list { display: none !important; }
        }
        .mobile-projects-list {
          font-family: 'Geist Mono', monospace;
          max-width: 480px;
          margin: 0 auto;
          padding: 8px 0 16px;
          color: #ffebcd;
        }
        .mpl-row {
          border-bottom: 1px solid rgba(90,187,154,0.16);
        }
        .mpl-head {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 12px;
          width: 100%;
          padding: 13px 4px;
          background: none;
          border: none;
          cursor: pointer;
          text-align: left;
          font-family: inherit;
        }
        .mpl-title {
          color: #5abb9a;
          font-weight: 700;
          font-size: 1.02em;
          line-height: 1.35;
        }
        .mpl-caret {
          color: rgba(90,187,154,0.55);
          font-size: 1.05em;
          flex-shrink: 0;
        }
        .mpl-body {
          padding: 2px 4px 16px;
        }
        .mpl-imgwrap {
          border-radius: 10px;
          overflow: hidden;
          background: #181818;
          margin-bottom: 12px;
        }
        .mpl-imgwrap img {
          width: 100%;
          display: block;
          max-height: 240px;
          object-fit: cover;
        }
        .mpl-desc {
          font-size: 0.95em;
          line-height: 1.55;
          margin-bottom: 12px;
        }
        .mpl-badges {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .mpl-badges a { margin: 0 !important; }
        .mpl-badges img { height: 26px; border-radius: 5px; }
        .mpl-archive-label {
          color: rgba(90,187,154,0.65);
          font-size: 0.88em;
          font-weight: 700;
          letter-spacing: 0.08em;
          padding: 18px 4px 6px;
        }
        .mpl-archived {
          filter: grayscale(0.8);
          opacity: 0.78;
        }
      `}</style>
    </div>
  );
};

const ProjectsMasonry = () => {
  const [columns, setColumns] = useState(3);
  // Measured card heights (by title), so each card goes into the shortest column
  const heightsRef = useRef({});
  const rootRef = useRef(null);
  const [, setMeasuredRound] = useState(0);

  useEffect(() => {
    // Columns follow the page's width (smaller than the window when tiled)
    const updateColumns = () => {
      const w = pageWidth();
      if (w <= 900) setColumns(1);
      else if (w <= 1300) setColumns(2);
      else setColumns(3);
    };

    updateColumns();
    return onPageResize(updateColumns);
  }, []);

  // Masonry: each card goes into the currently shortest column (measured heights
  // once rendered; a rough estimate on the first pass), keeping list order.
  const estimateHeight = (project) => 300 + Math.ceil(String(project.description || '').length / 34) * 19;
  const toColumns = (list) => {
    const cols = Array.from({ length: columns }, () => []);
    const heights = Array(columns).fill(0);
    list.forEach((project) => {
      const i = heights.indexOf(Math.min(...heights));
      cols[i].push(project);
      heights[i] += (heightsRef.current[project.title] || estimateHeight(project)) + 32;
    });
    return cols;
  };

  // After layout, measure the cards; if any height changed, lay out again once
  useLayoutEffect(() => {
    if (!rootRef.current) return;
    let changed = false;
    rootRef.current.querySelectorAll('.project-masonry-card[data-title]').forEach((el) => {
      const t = el.getAttribute('data-title');
      const h = el.offsetHeight;
      if (h && Math.abs((heightsRef.current[t] || 0) - h) > 4) { heightsRef.current[t] = h; changed = true; }
    });
    if (changed) setMeasuredRound((n) => n + 1);
  });

  const renderProjectCard = (project) => (
              <div
                key={project.title}
                data-title={project.title}
                className="project-masonry-card"
                style={{
                  display: 'inline-block',
                  width: '100%',
                  background: 'linear-gradient(135deg, rgba(30,30,30,0.95) 60%, rgba(90,187,154,0.10) 100%)',
                  borderRadius: 18,
                  // marginBottom removed, handled by gap
                  boxShadow: '0 8px 32px 0 rgba(31,38,135,0.18)',
                  padding: '24px 20px',
                  color: '#ffebcd',
                  fontFamily: "'Geist Mono', monospace",
                  position: 'relative',
                  border: '1.5px solid rgba(90,187,154,0.13)',
                  transition: 'transform 0.18s, box-shadow 0.18s',
                  alignSelf: 'start',
                }}
                onMouseOver={e => {
                  e.currentTarget.style.transform = 'scale(1.025)';
                  e.currentTarget.style.boxShadow = '0 12px 36px 0 rgba(90,187,154,0.18)';
                }}
                onMouseOut={e => {
                  e.currentTarget.style.transform = 'scale(1)';
                  e.currentTarget.style.boxShadow = '0 8px 32px 0 rgba(31,38,135,0.18)';
                }}
              >
                <div style={{ position: 'relative', zIndex: 1 }}>
                  {project.title === 'Backdooms' ? (
                    <div
                      style={{
                        marginBottom: 16,
                        borderRadius: 12,
                        overflow: 'hidden',
                        border: '1.5px solid rgba(90,187,154,0.18)',
                        boxShadow: '0 2px 16px 0 rgba(90,187,154,0.10)',
                        background: '#181818',
                        height: 225,
                        maxWidth: '100%',
                        display: 'block',
                      }}
                      className="project-iframe-container"
                    >
                      <img
                        src="https://cdn.jsdelivr.net/gh/kuberwastaken/backdooms/public/Gameplay-GIF.gif"
                        alt="Backdooms gameplay preview"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                        }}
                      />
                    </div>
                  ) : project.previewImg ? (
                    <div
                      style={{
                        marginBottom: 16,
                        borderRadius: 12,
                        overflow: 'hidden',
                        border: '1.5px solid rgba(90,187,154,0.18)',
                        boxShadow: '0 2px 16px 0 rgba(90,187,154,0.10)',
                        background: project.title === 'HN-Digest' ? '#000' : project.title === 'Autonomous Counterexample Discovery with Agentic Loops' ? '#fff' : '#181818',
                        height: project.previewAspect ? 'auto' : (project.title === 'HN-Digest' ? 140 : 225),
                        aspectRatio: project.previewAspect || undefined,
                        maxWidth: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      className="project-iframe-container"
                    >
                      <img
                        src={project.previewImg?.startsWith('/images/') ? JSDELIVR_BASE + project.previewImg.replace('/images/', '') : project.previewImg}
                        alt={project.title + ' preview'}
                        style={{
                          width: '100%',
                          height: project.previewAspect ? 'auto' : '100%',
                          objectFit: (project.title === 'HN-Digest' || project.title === 'Autonomous Counterexample Discovery with Agentic Loops') ? 'contain' : 'cover',
                          objectPosition: project.title === 'Megaphone' ? 'top' : 'center',
                          display: 'block',
                        }}
                      />
                    </div>
                  ) : (['Reference', 'Silverilla', 'DOOMme', 'GitHub View Counter', 'ThisWebsiteIsNotOnline', 'ORCUS', 'Free Deep Research', 'Books Re-imagined', 'MEOW', 'CottagOS', 'SecondYou', 'PrayGo', 'PicoGPT', 'TREAT', 'Sweeta', 'Strongy'].includes(project.title)) ? (
                    <div
                      style={{
                        marginBottom: 16,
                        borderRadius: 12,
                        overflow: 'hidden',
                        border: '1.5px solid rgba(90,187,154,0.18)',
                        boxShadow: '0 2px 16px 0 rgba(90,187,154,0.10)',
                        background: '#181818',
                        height: 225,
                        maxWidth: '100%',
                        display: 'block',
                        position: 'relative',
                      }}
                      className="project-fauxwebpage-container"
                    >
                      <div style={{ height: '100%', width: '100%', overflowY: 'auto', overflowX: 'hidden', background: '#fff' }}>                  <img src={
                        project.title === 'Reference' ? JSDELIVR_BASE + 'kuberwastaken-reference.png' :
                          project.title === 'Silverilla' ? JSDELIVR_BASE + 'kuberwastaken-silverilla.png' :
                          project.title === 'DOOMme' ? JSDELIVR_BASE + 'kuberwastaken-doomme.gif' :
                            project.title === 'DOOMme' ? JSDELIVR_BASE + 'kuberwastaken-doomme.gif' :
                              project.title === 'PicoGPT' ? JSDELIVR_BASE + 'kuberwastaken-picogpt.png' :
                                project.title === 'GitHub View Counter' ? JSDELIVR_BASE + 'kuberwastaken-counter.png' :
                                  project.title === 'ThisWebsiteIsNotOnline' ? JSDELIVR_BASE + 'kuberwastaken-twino.png' :
                                    project.title === 'ORCUS' ? JSDELIVR_BASE + 'kuberwastaken-orcus.png' :
                                      project.title === 'Free Deep Research' ? JSDELIVR_BASE + 'kuberwastaken-freedeepresearch.png' :
                                        project.title === 'Engram' ? JSDELIVR_BASE + 'kuberwastaken-engram.png' :
                                          project.title === 'CottagOS' ? JSDELIVR_BASE + 'kuberwastaken-cottagos.png' :
                                            project.title === 'MEOW' ? JSDELIVR_BASE + 'kuberwastaken-meow.png' :
                                              project.title === 'SecondYou' ? JSDELIVR_BASE + 'kuberwastaken-secondyou.png' :
                                                project.title === 'PrayGo' ? JSDELIVR_BASE + 'kuberwastaken-praygo.png' :
                                                  project.title === 'TREAT' ? JSDELIVR_BASE + 'kuberwastaken-treat.png' :
                                                    project.title === 'Strongy' ? JSDELIVR_BASE + 'kuberwastaken-strongy.png' :
                                                      project.title === 'Sweeta' ? JSDELIVR_BASE + 'kuberwastaken-sweeta.png' :
                                                        project.title === 'Spica' ? JSDELIVR_BASE + 'kuberwastaken-spica.png' :
                                                        JSDELIVR_BASE + 'kuberwastaken-booksreimagined.png'
                      }
                        alt={project.title + ' faux webpage'}
                        style={{ width: '100%', minHeight: '100%', objectFit: 'cover', display: 'block' }}
                      />
                      </div>
                    </div>
                  ) : project.website && project.showIframe !== false ? (
                    <div
                      style={{
                        marginBottom: 16,
                        borderRadius: 12,
                        overflow: 'hidden',
                        border: '1.5px solid rgba(90,187,154,0.18)',
                        boxShadow: '0 2px 16px 0 rgba(90,187,154,0.10)',
                        background: '#181818',
                        height: 225,
                        maxWidth: '100%',
                        display: 'block',
                      }}
                      className="project-iframe-container"
                    >                <iframe
                      src={project.embed || project.website}
                      title={project.title + ' preview'}
                      style={{
                        width: (project.title === 'ClawX' || project.title === 'PolyThink') ? '250%' : project.embed ? '100%' : project.title === 'Claurst' ? '117.65%' : '200%',
                        height: (project.title === 'ClawX' || project.title === 'PolyThink') ? 562 : project.embed ? 225 : project.title === 'Claurst' ? 265 : 450,
                        border: 'none',
                        borderRadius: 0,
                        background: '#181818',
                        display: 'block',
                        transform: (project.title === 'ClawX' || project.title === 'PolyThink') ? 'scale(0.4)' : project.embed ? 'none' : project.title === 'Claurst' ? 'scale(0.85)' : 'scale(0.5)',
                        transformOrigin: '0 0',
                      }}
                      loading="lazy"
                      sandbox={project.embed ? "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox" : "allow-scripts allow-same-origin allow-popups"}
                      allowFullScreen={false}
                      allow={project.title === 'CottagOS' ? "autoplay 'none'; microphone 'none'; camera 'none'; speaker 'none'" : undefined}
                      className="project-iframe"
                    >
                        Your browser does not support iframes or this site does not allow embedding.
                      </iframe>
                    </div>
                  ) : null}
                  <div style={{ fontWeight: 700, fontSize: '1.25em', marginBottom: 8, color: '#5abb9a' }}>{project.title}</div>
                  <div
                    style={{ fontSize: '1em', marginBottom: 16 }}
                    dangerouslySetInnerHTML={{ __html: formatDescriptionToHtml(project.description) }}
                  />
                  <div className="project-badges" style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap' }}>
                    {badgeLinks(project)}
                  </div>
                </div>
              </div>
  );

  const renderGrid = (columnProjects, extraClass) => (
      <div
        className={'projects-grid' + extraClass}
        style={{
          display: 'flex',
          gap: '32px',
          maxWidth: 1300,
          margin: '0 auto',
          padding: '40px 0',
          alignItems: 'start',
        }}
      >
        {columnProjects.map((col, colIndex) => (
          <div key={colIndex} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '32px', minWidth: 0 }}>
            {col.map((project) => renderProjectCard(project))}
          </div>
        ))}
      </div>
  );

  return (
    <div ref={rootRef} style={{ display: 'contents' }}>
      {renderGrid(toColumns([
        ...projects.filter(pr => !LAST_TITLES.includes(pr.title)),
        ...LAST_TITLES.map(t => projects.find(pr => pr.title === t)).filter(Boolean),
      ]), '')}
      {archivedProjects.length > 0 && (
        <>
          <div
            className="archive-heading"
            style={{
              maxWidth: 1300,
              margin: '0 auto',
              padding: '8px 0 0',
              color: '#5abb9a',
              fontFamily: "'Geist Mono', monospace",
              fontSize: '1.35em',
              fontWeight: 700,
              opacity: 0.85,
            }}
          >
            archive
          </div>
          {renderGrid(toColumns(archivedProjects), ' archive-grid')}
        </>
      )}
      <style>{`
        .project-masonry-card {
          position: relative;
          overflow: hidden;
          z-index: 1;
        }
        .project-masonry-card::before {
          content: '';
          position: absolute;
          inset: 0;
          z-index: 0;
          background: linear-gradient(120deg, rgba(90,187,154,0.08) 0%, rgba(90,187,154,0.18) 100%);
          opacity: 0;
          transition: opacity 0.4s, filter 0.4s;
          filter: blur(0px);
          pointer-events: none;
        }
        .project-masonry-card:hover::before {
          opacity: 1;
          filter: blur(6px) brightness(1.2) saturate(1.3);
          animation: projectCardBgAnim 1.2s linear infinite alternate;
        }
        .project-masonry-card:hover {
          box-shadow: 0 0 32px 0 #5abb9a55, 0 12px 36px 0 rgba(90,187,154,0.18);
          border-color: #5abb9a;
        }
        @keyframes projectCardBgAnim {
          0% { background-position: 0% 0%; }
          100% { background-position: 100% 100%; }
        }
        @container page (max-width: 900px) {
          .project-iframe-container, .project-iframe {
            display: none !important;
          }
        }
        @container page (max-width: 700px) {
          .project-masonry-card {
            padding: 14px 4vw !important;
            margin-bottom: 18px !important;
            font-size: 0.98em !important;
            border-radius: 12px !important;
          }
          .project-masonry-card img {
            height: 120px !important;
            min-height: 80px !important;
            object-fit: cover !important;
          }
          .project-masonry-card .project-iframe-container {
            display: none !important;
          }
          /* .projects-grid overrides managed by flex */
          .project-badges {
            flex-direction: column !important;
            align-items: flex-start !important;
            gap: 6px !important;
          }
          .project-masonry-card .project-badges img {
            height: 26px !important;
            width: 26px !important;
          }
          .project-masonry-card div[style*='fontWeight: 700'] {
            font-size: 1.08em !important;
          }
          .project-masonry-card div[style*='fontSize: 1em'] {
            font-size: 0.97em !important;
          }
        }
      `}</style>
      <style>{`
        .archive-grid .project-masonry-card {
          filter: grayscale(0.8);
          opacity: 0.78;
          transition: transform 0.18s, box-shadow 0.18s, filter 0.25s, opacity 0.25s !important;
        }
        .archive-grid .project-masonry-card:hover {
          filter: none;
          opacity: 1;
        }
        @container page (max-width: 700px) {
          .archive-heading { display: none; }
        }
      `}</style>
      <MobileProjectsCarousel />
    </div>
  );
};

export default ProjectsMasonry;