import React, { useState, useEffect } from 'react';
import projectsBase from '../data/projects.json';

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

// The four small projects sit on one equal-height row at the bottom of the main grid
const BOTTOM_ROW_TITLES = ['MiniLMs', "What's in a LinkedIn Name?", 'NoGreeting', 'Scorpius'];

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

const MobileProjectsCarousel = () => {
  const [current, setCurrent] = useState(0);
  const total = carouselProjects.length;
  const goLeft = () => setCurrent((prev) => (prev === 0 ? total - 1 : prev - 1));
  const goRight = () => setCurrent((prev) => (prev === total - 1 ? 0 : prev + 1));
  const project = carouselProjects[current];  // Faux webpage image logic for mobile
  const fauxWebImage =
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
                                            null;
  return (
    <div className="mobile-projects-carousel" style={{ maxWidth: 420, margin: '0 auto', padding: '16px 0' }}>
      <div
        className="mobile-project-card"
        style={{
          background: 'linear-gradient(135deg, rgba(30,30,30,0.95) 60%, rgba(90,187,154,0.10) 100%)',
          borderRadius: 18,
          marginBottom: 24,
          boxShadow: '0 8px 32px 0 rgba(31,38,135,0.18)',
          padding: '24px 12px',
          color: '#ffebcd',
          fontFamily: "'Geist Mono', monospace",
          border: '1.5px solid rgba(90,187,154,0.13)',
          ...(project.archived ? { filter: 'grayscale(0.8)', opacity: 0.8 } : {}),
          position: 'relative',
          minHeight: 420,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        {/* Faux webpage, preview, or gif */}
        <div style={{ width: '100%', marginBottom: 16, borderRadius: 12, overflow: 'hidden', background: '#181818', height: project.previewAspect ? 'auto' : 200, aspectRatio: project.previewAspect || undefined, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {fauxWebImage ? (
            <div style={{ width: '100%', height: project.previewAspect ? 'auto' : '100%', overflowY: project.previewAspect ? 'visible' : 'auto', background: '#fff', borderRadius: 6 }}>
              <img
                src={fauxWebImage}
                alt={project.title + ' faux webpage'}
                style={{ width: '100%', minHeight: project.previewAspect ? 0 : '100%', objectFit: 'cover', display: 'block' }}
              />
            </div>
          ) : project.title === 'FLM (Fly Language Model)' ? (
            <iframe
              src={project.embed}
              title="FLM (Fly Language Model) preview"
              loading="lazy"
              sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
              style={{ width: '100%', height: '100%', border: 'none', borderRadius: 12, background: '#181818' }}
            />
          ) : (project.previewImg || (project.title === 'Backdooms' && 'https://cdn.jsdelivr.net/gh/kuberwastaken/backdooms/public/Gameplay-GIF.gif')) ? (
            <div style={{ width: '100%', height: project.previewAspect ? 'auto' : '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: project.title === 'HN-Digest' ? '#000' : project.title === 'Autonomous Counterexample Discovery with Agentic Loops' ? '#fff' : 'transparent' }}>
              <img
                src={project.previewImg?.startsWith('/images/') ? JSDELIVR_BASE + project.previewImg.replace('/images/', '') : (project.previewImg || (project.title === 'Backdooms' ? 'https://cdn.jsdelivr.net/gh/kuberwastaken/backdooms/public/Gameplay-GIF.gif' : ''))}
                alt={project.title + ' preview'}
                style={{ width: '100%', height: project.previewAspect ? 'auto' : '100%', objectFit: (project.title === 'HN-Digest' || project.title === 'Autonomous Counterexample Discovery with Agentic Loops') ? 'contain' : 'cover', objectPosition: project.title === 'Megaphone' ? 'top' : 'center', display: 'block', borderRadius: 12 }}
              />
            </div>
          ) : null}
        </div>
        {/* Title */}
        <div style={{ fontWeight: 700, fontSize: '1.18em', color: '#5abb9a', marginBottom: 10, textAlign: 'center' }}>{project.title}</div>
        {/* Description */}
        <div
          style={{ fontSize: '1em', marginBottom: 16, textAlign: 'center', lineHeight: 1.5 }}
          dangerouslySetInnerHTML={{ __html: formatDescriptionToHtml(project.description) }}
        />
        {/* Badges */}
        <div style={{ display: 'flex', flexDirection: 'row', justifyContent: 'center', gap: 10, marginBottom: 8 }}>
          {badgeLinks(project)}
        </div>
        {/* Navigation buttons */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 32, marginTop: 10 }}>
          <button onClick={goLeft} style={{ background: '#111', color: '#5abb9a', border: '1.5px solid #333', borderRadius: 6, fontFamily: "'Geist Mono', monospace", fontSize: 22, width: 44, height: 44, cursor: 'pointer', boxShadow: '0 1px 4px #0002' }}>&lt;</button>
          <button onClick={goRight} style={{ background: '#111', color: '#5abb9a', border: '1.5px solid #333', borderRadius: 6, fontFamily: "'Geist Mono', monospace", fontSize: 22, width: 44, height: 44, cursor: 'pointer', boxShadow: '0 1px 4px #0002' }}>&gt;</button>
        </div>
        {/* Card index indicator */}
        <div style={{ marginTop: 8, fontSize: '0.92em', color: '#5abb9a', textAlign: 'center' }}>{current + 1} / {total}</div>
      </div>
      <style>{`
        @media (max-width: 700px) {
          .mobile-projects-carousel { display: block; }
          .project-masonry-card, .projects-grid { display: none !important; }
        }
        @media (min-width: 701px) {
          .mobile-projects-carousel { display: none !important; }
        }
      `}</style>
    </div>
  );
};

const ProjectsMasonry = () => {
  const [columns, setColumns] = useState(3);

  useEffect(() => {
    const updateColumns = () => {
      if (window.innerWidth <= 900) setColumns(1);
      else if (window.innerWidth <= 1300) setColumns(2);
      else setColumns(3);
    };

    updateColumns();
    window.addEventListener('resize', updateColumns);
    return () => window.removeEventListener('resize', updateColumns);
  }, []);

  const toColumns = (list) => {
    const cols = Array.from({ length: columns }, () => []);
    list.forEach((project, i) => {
      cols[i % columns].push(project);
    });
    return cols;
  };

  const renderProjectCard = (project) => (
              <div
                key={project.title}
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
    <>
      {renderGrid(toColumns(projects.filter(pr => !BOTTOM_ROW_TITLES.includes(pr.title))), '')}
      <div
        className="bottom-row-grid"
        style={{
          display: 'flex',
          gap: '32px',
          maxWidth: 1300,
          margin: '0 auto',
          padding: '0 0 8px',
          alignItems: 'stretch',
        }}
      >
        {BOTTOM_ROW_TITLES.map(t => projects.find(pr => pr.title === t)).filter(Boolean).map(pr => (
          <div key={pr.title} style={{ flex: 1, minWidth: 0, display: 'flex' }}>
            {renderProjectCard(pr)}
          </div>
        ))}
      </div>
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
        @media (max-width: 900px) {
          .project-iframe-container, .project-iframe {
            display: none !important;
          }
        }
        @media (max-width: 700px) {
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
        .bottom-row-grid .project-masonry-card {
          align-self: stretch !important;
          width: 100%;
        }
        @media (max-width: 1300px) {
          .bottom-row-grid { flex-wrap: wrap; }
          .bottom-row-grid > div { flex: 1 1 44%; }
        }
        @media (max-width: 900px) {
          .bottom-row-grid > div { flex: 1 1 100%; }
        }
        @media (max-width: 700px) {
          .archive-heading { display: none; }
          .bottom-row-grid { display: none !important; }
        }
      `}</style>
      <MobileProjectsCarousel />
    </>
  );
};

export default ProjectsMasonry;