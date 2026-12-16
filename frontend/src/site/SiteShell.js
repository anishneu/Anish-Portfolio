import React, { Suspense, lazy, useMemo, useState, useEffect, useCallback, useRef } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import GitHubIcon from '@mui/icons-material/GitHub';
import LinkedInIcon from '@mui/icons-material/LinkedIn';
import EmailIcon from '@mui/icons-material/Email';
import PhoneIcon from '@mui/icons-material/Phone';
import PlaceIcon from '@mui/icons-material/Place';
import DownloadRounded from '@mui/icons-material/DownloadRounded';
import SportsEsportsRounded from '@mui/icons-material/SportsEsportsRounded';
import SendRounded from '@mui/icons-material/SendRounded';
import PersonOutlineRounded from '@mui/icons-material/PersonOutlineRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import CheckRounded from '@mui/icons-material/CheckRounded';
import MenuRounded from '@mui/icons-material/MenuRounded';
import LockOutlined from '@mui/icons-material/LockOutlined';
import OpenInNewRounded from '@mui/icons-material/OpenInNewRounded';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import CalendarMonthRounded from '@mui/icons-material/CalendarMonthRounded';
import HomeWorkRounded from '@mui/icons-material/HomeWorkRounded';
import DomainRounded from '@mui/icons-material/DomainRounded';
import ApartmentRounded from '@mui/icons-material/ApartmentRounded';
import profileImage from '../images/my_photo.webp';
import profileHudBorder from '../images/profile-hud-border.webp';
import { getProjectBlurb } from '../projectsData';
import { CONTACT_EMAIL_ENDPOINT } from '../config';
import SkyRushLauncher from '../Components/SkyRushLauncher';
import { getSkillIconSvg } from './skillIcons';
import { projectUsesSkill, projectsForSkill } from './skillMatch';
import { NAV_TABS } from '../profileData';
import { useContent } from '../content/ContentProvider';
import { enableOwnerMode, isOwnerMode } from '../admin/ownerMode';
import sidebarDoodlesUrl from './assets/sidebar-doodles.svg';
import './site.css';

const HOME_HERO_IMAGE = '/images/home-lofi-coder.webp?v=2';

/* 3D scenes load on demand; each has a flat fallback if WebGL is missing or fails. */
const SkillGraph = lazy(() => import('./three/SkillGraph'));
const FlightPath = lazy(() => import('./three/FlightPath'));
const OrbitHalo = lazy(() => import('./three/OrbitHalo'));

let webglSupport = null;
function hasWebGL() {
  if (webglSupport != null) return webglSupport;
  try {
    const canvas = document.createElement('canvas');
    webglSupport = Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    webglSupport = false;
  }
  return webglSupport;
}

class SceneBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function ThreeSlot({ fallback = null, children }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(hasWebGL()), []);
  if (!ready) return fallback;
  return (
    <SceneBoundary fallback={fallback}>
      <Suspense fallback={fallback}>{children}</Suspense>
    </SceneBoundary>
  );
}

/** Home "How I work" cards — drawn from how the featured projects were actually built. */
const PRINCIPLES = [
  {
    glyph: '{ }',
    title: 'Contracts before screens',
    detail: 'Agree on the API shape first. Typed models on both sides keep the UI and the service honest with each other.',
  },
  {
    glyph: '#',
    title: 'Access is a feature',
    detail: 'Roles get designed up front, not bolted on: five-tier RBAC in Talon Vault, JWT roles in Medicence.',
  },
  {
    glyph: '>_',
    title: 'Test the real path',
    detail: 'End-to-end flows over happy-path checks. Login, approvals, and admin all run through Cypress.',
  },
  {
    glyph: '↗',
    title: 'Ship somewhere real',
    detail: 'A live demo beats a screenshot. Commerce, recipe, and chat builds are deployed and clickable.',
  },
];

/** Home case study: which project, and which of its highlights tell the story. */
const CASE_STUDY_ID = 7;
const CASE_STUDY_ROWS = [
  { kicker: 'Scope', title: '66 REST APIs across 11 domains', highlight: 0 },
  { kicker: 'Access', title: 'Five-tier RBAC, 35+ permissions', highlight: 1 },
  { kicker: 'Lifecycle', title: 'Draft to Obsolete, fully audited', highlight: 3 },
  { kicker: 'Quality', title: '155 Cypress end-to-end tests', highlight: 4 },
];

function OwnerLockButton({ className, onOpen }) {
  return (
    <button type="button" className={className} aria-label="Owner unlock" title="Owner unlock" onClick={onOpen}>
      <LockOutlined fontSize="small" />
    </button>
  );
}

function SkillIcon({ name }) {
  const icon = getSkillIconSvg(name);
  if (!icon || icon.fallback || !icon.path) {
    return <span className="site-skill-icon site-skill-icon--fallback">{name.slice(0, 1)}</span>;
  }
  const viewBox = icon.viewBox || '0 0 24 24';
  const rawHex = String(icon.hex || 'E39774').replace('#', '');
  const r = parseInt(rawHex.slice(0, 2), 16);
  const g = parseInt(rawHex.slice(2, 4), 16);
  const b = parseInt(rawHex.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const fill = luminance < 0.28 ? '#e8dff7' : `#${rawHex}`;
  return (
    <svg
      className="site-skill-icon"
      role="img"
      viewBox={viewBox}
      aria-hidden="true"
    >
      <title>{icon.title}</title>
      <path d={icon.path} fill={fill} />
    </svg>
  );
}

function LanguageRing({ name, level }) {
  const ref = useRef(null);
  const [filled, setFilled] = useState(false);
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const offset = filled
    ? circumference - (level / 100) * circumference
    : circumference;

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const root = el.closest('.site-sidebar');
    const io = new IntersectionObserver(
      ([entry]) => {
        setFilled(entry.isIntersecting && entry.intersectionRatio >= 0.4);
      },
      { root: root || null, threshold: [0, 0.4, 0.7, 1] }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className={`site-lang-ring${filled ? ' is-filled' : ''}`} ref={ref}>
      <svg viewBox="0 0 72 72" aria-hidden="true">
        <circle className="site-lang-ring__track" cx="36" cy="36" r={radius} />
        <circle
          className="site-lang-ring__progress"
          cx="36"
          cy="36"
          r={radius}
          style={{
            strokeDasharray: circumference,
            strokeDashoffset: offset,
          }}
        />
      </svg>
      <span className="site-lang-ring__value">{level}%</span>
      <span className="site-lang-ring__label">{name}</span>
    </div>
  );
}

function SidebarDoodles() {
  // Enough tiles to cover tall sidebars; CSS mask fades them out cleanly at the end.
  const tiles = Array.from({ length: 8 }, (_, i) => i);
  return (
    <div className="site-sidebar__doodles" aria-hidden="true">
      {tiles.map((i) => (
        <img
          key={i}
          className="site-sidebar__doodle-tile"
          src={sidebarDoodlesUrl}
          alt=""
          width={280}
          height={460}
          draggable={false}
        />
      ))}
    </div>
  );
}

/**
 * Sidebar photo: the original round photo, HUD ring, glow and shine, plus
 * - Three.js: a ring of light motes orbiting the photo in 3D (they pass behind and in front of it),
 * - Framer Motion: entrance, pointer tilt, and a hover lift that also speeds up the orbit.
 */
function SidebarPortrait({ name, active }) {
  const reduceMotion = useReducedMotion();
  const hoverRef = useRef(false);
  const [hovered, setHovered] = useState(false);
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const spring = { stiffness: 170, damping: 18, mass: 0.6 };
  const rotateY = useSpring(useTransform(px, [0, 1], [-14, 14]), spring);
  const rotateX = useSpring(useTransform(py, [0, 1], [12, -12]), spring);

  const track = (event) => {
    if (reduceMotion) return;
    const box = event.currentTarget.getBoundingClientRect();
    px.set((event.clientX - box.left) / box.width);
    py.set((event.clientY - box.top) / box.height);
  };
  const setHover = (on) => {
    hoverRef.current = on;
    setHovered(on);
    if (!on) {
      px.set(0.5);
      py.set(0.5);
    }
  };

  return (
    <div className="site-sidebar__photo-stage">
      <motion.div
        className="site-sidebar__photo-wrap"
        onPointerMove={track}
        onPointerEnter={() => setHover(true)}
        onPointerLeave={() => setHover(false)}
        style={reduceMotion ? undefined : { rotateX, rotateY }}
        initial={reduceMotion ? false : { opacity: 0, scale: 0.86, rotate: -8 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      >
        <span className="site-sidebar__photo-glow" aria-hidden="true" />
        <motion.img
          className="site-sidebar__photo"
          src={profileImage}
          alt={name}
          animate={hovered && !reduceMotion ? { scale: 1.06, y: -2 } : { scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
        />
        <img
          className="site-sidebar__photo-hud"
          src={profileHudBorder}
          alt=""
          aria-hidden="true"
          draggable="false"
        />
        <span className="site-sidebar__photo-shine" aria-hidden="true" />
        {active ? (
          <ThreeSlot>
            <OrbitHalo className="site-sidebar__photo-orbit" hoverRef={hoverRef} />
          </ThreeSlot>
        ) : null}
      </motion.div>
    </div>
  );
}

function ProfileSidebar({ compact = false, showLock = false, onOpenLock, onOpenSkills }) {
  const { profile } = useContent();
  return (
    <aside className="site-sidebar" aria-label="Profile" aria-hidden={compact} inert={compact}>
      <div className="site-sidebar__stack">
        <SidebarDoodles />
        {showLock ? <OwnerLockButton className="site-lock" onOpen={onOpenLock} /> : null}
        <SidebarPortrait name={profile.name} active={!compact} />

        <div className="site-sidebar__identity">
          <h1 className="site-sidebar__name">{profile.name}</h1>
          <p className="site-sidebar__headline">{profile.headline}</p>
          <div className="site-status-pill" role="status">
            <span className="site-status-pill__dot" aria-hidden="true" />
            {profile.status}
          </div>
        </div>

        <div className="site-sidebar__residence">
          <span>Residence:</span>
          <strong>{profile.residence}</strong>
        </div>

        <div className="site-sidebar__tech">
          <div className="site-sidebar__tech-head">
            <h2 className="site-sidebar__block-title">Core stack</h2>
            {onOpenSkills ? (
              <button type="button" className="site-sidebar__more" onClick={onOpenSkills}>
                All skills <ArrowForwardRounded fontSize="inherit" />
              </button>
            ) : null}
          </div>
          <div className="site-tech-badges">
            {(profile.coreStack || []).map((label) => (
              <span className="site-tech-badge" key={label}>
                <SkillIcon name={label} />
                <em>{label}</em>
              </span>
            ))}
          </div>
        </div>

        {(profile.certifications || []).length ? (
          <div className="site-sidebar__certs">
            <h2 className="site-sidebar__block-title">Certifications</h2>
            <ul className="site-cert-list">
              {profile.certifications.map((cert) => {
                const inner = (
                  <>
                    <strong>{cert.title}</strong>
                    <span>
                      {cert.issuer}
                      {cert.issued ? ` · ${cert.issued}` : ''}
                    </span>
                  </>
                );
                return (
                  <li key={`${cert.title}-${cert.issuer}`}>
                    {cert.url ? (
                      <a href={cert.url} target="_blank" rel="noopener noreferrer">
                        {inner}
                      </a>
                    ) : (
                      <div>{inner}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}

        <div className="site-sidebar__languages">
          <h2 className="site-sidebar__block-title">Languages</h2>
          <div className="site-lang-rings" role="list">
            {profile.languages.map((lang) => (
              <div role="listitem" key={lang.name}>
                <LanguageRing name={lang.name} level={lang.level} />
              </div>
            ))}
          </div>
        </div>

        <div className="site-sidebar__socials">
          <a href={profile.links.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
            <LinkedInIcon fontSize="small" />
          </a>
          <a href={profile.links.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub">
            <GitHubIcon fontSize="small" />
          </a>
          <a href={`mailto:${profile.emails.primary}`} aria-label="Email">
            <EmailIcon fontSize="small" />
          </a>
        </div>
      </div>
    </aside>
  );
}

/** Counts a stat like "100+" up from zero the first time it scrolls into view. Non-numeric values render as-is. */
function CountUp({ value }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduceMotion = useReducedMotion();
  const match = /^(\d+)(.*)$/.exec(String(value));
  const target = match ? Number(match[1]) : null;
  const [shown, setShown] = useState(() => (target == null || reduceMotion ? target : 0));

  useEffect(() => {
    if (target == null || reduceMotion || !inView) return undefined;
    const controls = animate(0, target, {
      duration: Math.min(1.6, 0.6 + target / 120),
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setShown(Math.round(latest)),
    });
    return () => controls.stop();
  }, [inView, target, reduceMotion]);

  if (target == null) return <span ref={ref}>{value}</span>;
  return (
    <span ref={ref} aria-label={String(value)}>
      {reduceMotion ? target : shown}
      {match[2]}
    </span>
  );
}

/** Shared header for the Home sections below the hero: mono index, eyebrow, title, optional action. */
function HomeSection({ eyebrow, title, action, children, className = '' }) {
  return (
    <section className={`site-hsec ${className}`.trim()}>
      <header className="site-hsec__head">
        <div className="site-hsec__titles">
          <p className="site-hsec__eyebrow">{eyebrow}</p>
          <h3>{title}</h3>
        </div>
        {action ? (
          <button type="button" className="site-hsec__action" onClick={action.onClick}>
            {action.label} <ArrowForwardRounded fontSize="inherit" />
          </button>
        ) : null}
      </header>
      {children}
    </section>
  );
}

function PanelHead({ index, kicker, title, sub, action }) {
  return (
    <header className={`site-panel-head${action ? ' site-panel-head--with-action' : ''}`}>
      <p className="site-panel-head__kicker">
        <span className="site-panel-head__index">{index}</span>
        <span className="site-panel-head__slash" aria-hidden="true" />
        <span>{kicker}</span>
      </p>
      <div className="site-panel-head__row">
        <div className="site-panel-head__copy">
          <h2>{title}</h2>
          {sub ? <p className="site-panel-head__sub">{sub}</p> : null}
        </div>
        {action}
      </div>
    </header>
  );
}

function HomePanel({ onOpenTab }) {
  const { profile, projects, downloadResume } = useContent();
  const reduceMotion = useReducedMotion();
  const featuredProjects = pickFeaturedProjects(projects);
  const caseProject = projects.find((project) => String(project.id) === String(CASE_STUDY_ID));
  const caseRows = caseProject
    ? CASE_STUDY_ROWS.map((row) => ({ ...row, detail: caseProject.highlights?.[row.highlight] || '' })).filter(
        (row) => row.detail
      )
    : [];
  const nowBoard = [
    {
      kicker: 'Shipping',
      title: 'E-commerce platforms in production',
      detail: 'Wholesale and storefront builds already live — Spring Boot, React, JWT roles, and real checkout paths.',
    },
    {
      kicker: 'Exploring',
      title: 'Gen AI · agentic workflows',
      detail: 'Digging into LLMs, agents, and AI-assisted delivery — the next tools I want on the desk.',
    },
    {
      kicker: 'Status',
      title: profile.status,
      detail: 'Something new is on the way.',
    },
  ];

  return (
    <section className="site-home">
      <div className="site-home__hero">
        <div
          className="site-home__hero-media"
          aria-hidden="true"
          style={{ backgroundImage: `url(${HOME_HERO_IMAGE})` }}
        >
          <img
            src={HOME_HERO_IMAGE}
            alt=""
            fetchPriority="high"
            decoding="async"
          />
          <div className="site-home__hero-birds" aria-hidden="true">
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <span key={`bird-${n}`} className={`site-home__bird site-home__bird--${n}`}>
                <picture>
                  <source srcSet="/images/bird-flap.svg" type="image/svg+xml" />
                  <source srcSet="/images/bird-flap.webp" type="image/webp" />
                  <img src="/images/bird-flap.gif" alt="" draggable="false" />
                </picture>
              </span>
            ))}
          </div>
          <img
            className="site-home__hero-skyline"
            src="/images/home-hero-skyscraper-layer.png"
            alt=""
            aria-hidden="true"
            draggable="false"
          />
          <span className="site-home__hero-veil" />
          <span className="site-home__hero-scan" />
        </div>

        <p className="site-home__konnichiwa" lang="ja" aria-hidden="true">
          {Array.from('こんにちは、みんなさん').map((ch, index) => (
            <span key={`konnichiwa-${index}`} style={{ '--i': String(index) }}>
              {ch}
            </span>
          ))}
        </p>

        <div className="site-home__hero-copy">
          <p className="site-home__hero-tag">
            <span aria-hidden="true">&gt;</span> software engineer · boston
          </p>
          <h2 className="site-home__brand site-home__brand--statement">
            Software that holds up <em>after the demo.</em>
          </h2>
          <p className="site-home__pitch">
            Access rules, end-to-end tests and real deployments, designed in from day one, not
            patched on at the end.
          </p>
          <div className="site-home__banner-actions">
            <button type="button" className="site-btn site-btn--primary" onClick={downloadResume}>
              <DownloadRounded fontSize="small" /> Download resume
            </button>
            <button type="button" className="site-btn site-btn--ghost site-btn--on-dark" onClick={() => onOpenTab('about')}>
              About me
            </button>
          </div>
        </div>
      </div>

      <motion.div
        className="site-stats"
        initial="hidden"
        whileInView="shown"
        viewport={{ once: true, amount: 0.5 }}
        variants={{ hidden: {}, shown: { transition: { staggerChildren: reduceMotion ? 0 : 0.07 } } }}
      >
        {(profile.stats || []).map((stat) => (
          <motion.div
            className="site-stat"
            key={stat.label}
            variants={{
              hidden: reduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 },
              shown: { opacity: 1, y: 0, transition: { duration: 0.4 } },
            }}
          >
            <strong className="site-stat__value">
              <CountUp value={stat.value} />
            </strong>
            <span className="site-stat__label">{stat.label}</span>
          </motion.div>
        ))}
      </motion.div>

      <HomeSection eyebrow="How I work" title="Four habits behind every build">
        <ol className="site-protocol">
          {PRINCIPLES.map((item, index) => (
            <motion.li
              className="site-protocol__step"
              key={item.title}
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ delay: index * 0.08, duration: 0.42 }}
            >
              <span className="site-protocol__top" aria-hidden="true">
                <span className="site-protocol__num">{String(index + 1).padStart(2, '0')}</span>
                <span className="site-protocol__glyph">{item.glyph}</span>
              </span>
              <h4>{item.title}</h4>
              <p>{item.detail}</p>
            </motion.li>
          ))}
        </ol>
      </HomeSection>

      <HomeSection
        eyebrow="Featured work"
        title="Selected projects"
        action={{ label: 'All projects', onClick: () => onOpenTab('projects') }}
      >
        <div className="site-home__featured-grid" role="list">
          {featuredProjects.map((project, index) => {
            const subjects = projectCardSubjects(project);
            return (
              <motion.button
                type="button"
                className="site-home__card"
                role="listitem"
                key={project.id}
                onClick={() => onOpenTab('projects', project.id)}
                aria-label={`View ${project.title}`}
                initial={reduceMotion ? false : { opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{
                  delay: index * 0.08,
                  duration: 0.5,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <span className="site-home__card-beam" aria-hidden="true" />
                <div className="site-home__card-media">
                  <img
                    src={project.image}
                    alt=""
                    loading="lazy"
                    style={project.imagePosition ? { objectPosition: project.imagePosition } : undefined}
                  />
                  {project.comingSoon ? (
                    <span className="site-home__card-soon">Coming soon</span>
                  ) : null}
                </div>
                <div className="site-home__card-body">
                  <p className="site-home__card-meta">
                    {subjects.length ? `${project.year} · ${subjects.join(' · ')}` : project.year}
                  </p>
                  <h4>{project.title}</h4>
                  <p>{project.summary}</p>
                  <div className="site-tags">
                    {projectCardTags(project).map((tag) => (
                      <span className="site-tag" key={tag}>
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </HomeSection>

      {caseProject ? (
        <HomeSection
          eyebrow="Case study"
          title={`${caseProject.shortTitle || caseProject.title}, end to end`}
          action={{ label: 'Read the case', onClick: () => onOpenTab('projects', caseProject.id) }}
        >
          <motion.article
            className="site-case"
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="site-case__lead">
              <div className="site-case__media">
                <img
                  src={caseProject.image}
                  alt={`${caseProject.title} screenshot`}
                  loading="lazy"
                  style={caseProject.imagePosition ? { objectPosition: caseProject.imagePosition } : undefined}
                />
              </div>
              <p className="site-case__year">
                {caseProject.year} · {caseProject.role}
              </p>
              <p className="site-case__summary">{caseProject.summary}</p>
              {(caseProject.metrics || []).length ? (
                <dl className="site-case__metrics">
                  {caseProject.metrics.map((metric) => (
                    <div key={metric.label}>
                      <dt>{metric.label}</dt>
                      <dd>{metric.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </div>
            <ol className="site-case__rows">
              {caseRows.map((row) => (
                <li key={row.kicker}>
                  <p className="site-case__kicker">{row.kicker}</p>
                  <h4>{row.title}</h4>
                  <p>{row.detail}</p>
                </li>
              ))}
            </ol>
          </motion.article>
        </HomeSection>
      ) : null}

      <HomeSection
        eyebrow="Now"
        title="What I'm working on"
        action={{ label: 'Write to me', onClick: () => onOpenTab('contact') }}
      >
        <motion.div
          className="site-console"
          initial="hidden"
          whileInView="shown"
          viewport={{ once: true, amount: 0.4 }}
          variants={{ hidden: {}, shown: { transition: { staggerChildren: reduceMotion ? 0 : 0.18 } } }}
        >
          <div className="site-console__bar" aria-hidden="true">
            <span className="site-console__dots">
              <i />
              <i />
              <i />
            </span>
            <span>~/anish/now</span>
            <span className="site-console__live">live</span>
          </div>
          <ul className="site-console__lines">
            {nowBoard.map((item) => (
              <motion.li
                key={item.kicker}
                variants={{
                  hidden: reduceMotion ? { opacity: 1 } : { opacity: 0, x: -8 },
                  shown: { opacity: 1, x: 0, transition: { duration: 0.3 } },
                }}
              >
                <span className="site-console__key">{item.kicker.toLowerCase()}</span>
                <span className="site-console__value">
                  <strong>{item.title}</strong>
                  <span>{item.detail}</span>
                </span>
              </motion.li>
            ))}
            <motion.li
              className="site-console__prompt"
              aria-hidden="true"
              variants={{ hidden: { opacity: 0 }, shown: { opacity: 1 } }}
            >
              <span className="site-console__key">&gt;</span>
              <span className="site-console__caret" />
            </motion.li>
          </ul>
        </motion.div>
      </HomeSection>

      <footer className="site-home__copyright">
        <p>© {new Date().getFullYear()} Anish Kuila</p>
        <p className="site-home__reach">
          <a href={`mailto:${profile.emails.primary}`}>
            <EmailIcon fontSize="inherit" aria-hidden="true" />
            {profile.emails.primary}
          </a>
          {profile.phone ? (
            <a href={`tel:${profile.phone.replace(/[^\d+]/g, '')}`}>
              <PhoneIcon fontSize="inherit" aria-hidden="true" />
              {profile.phone}
            </a>
          ) : null}
        </p>
      </footer>
    </section>
  );
}

function AboutPanel() {
  const { profile, education } = useContent();
  return (
    <section>
      <PanelHead
        index="02"
        kicker="About"
        title="About me"
        sub="A bit about me, the work I do, and how I got here."
      />
      {profile.about.map((para) => (
        <p className="site-lead" key={para.slice(0, 24)}>
          {para}
        </p>
      ))}
      <dl className="site-about-facts">
        <div>
          <dt>Status</dt>
          <dd>
            <span className="site-status-pill site-status-pill--inline">
              <span className="site-status-pill__dot" aria-hidden="true" />
              {profile.status}
            </span>
          </dd>
        </div>
        <div>
          <dt>Citizenship</dt>
          <dd>{profile.citizenship}</dd>
        </div>
      </dl>
      <header className="site-panel-head site-panel-head--nested">
        <h3>Education</h3>
        <p className="site-panel-head__sub">Degrees and coursework.</p>
      </header>
      <ol className="site-edu-tree">
        {education.map((edu) => (
          <li className="site-edu-tree__branch" key={edu.school}>
            <article className="site-edu-tree__node">
              <div className="site-edu-tree__info">
                <p className="site-edu-tree__when">{edu.dates}</p>
                <h3>{edu.school}</h3>
                <h4>{edu.degree}</h4>
                <p className="site-edu-tree__place">{edu.location}</p>
              </div>
              <ul className="site-edu-tree__leaves">
                {(edu.courses || []).map((course) => (
                  <li key={course}>{course}</li>
                ))}
              </ul>
            </article>
          </li>
        ))}
      </ol>
    </section>
  );
}

function experienceMark(company = '') {
  const cleaned = company.replace(/[^A-Za-z0-9]/g, ' ').trim();
  if (!cleaned) return 'EX';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

function WorkModeIcon({ mode }) {
  if (/remote/i.test(mode || '')) return <HomeWorkRounded fontSize="inherit" />;
  if (/hybrid/i.test(mode || '')) return <DomainRounded fontSize="inherit" />;
  return <ApartmentRounded fontSize="inherit" />;
}

function ExperiencePanel() {
  const { experience, profile } = useContent();
  const reduceMotion = useReducedMotion();
  // the route runs oldest → newest, then one "next" stop; the page lists newest first
  const route = useMemo(() => [...experience].reverse(), [experience]);
  const futureIndex = route.length;
  const [selected, setSelected] = useState(Math.max(0, route.length - 1));
  const cardRefs = useRef([]);
  const pageIndex = selected < route.length ? route.length - 1 - selected : null;
  const current = selected < route.length ? route[selected] : null;

  const select = useCallback(
    (index) => setSelected(Math.max(0, Math.min(futureIndex, index))),
    [futureIndex]
  );
  const onStepperKey = (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      select(selected + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      select(selected - 1);
    }
  };
  const readMission = () => {
    if (pageIndex == null) return;
    cardRefs.current[pageIndex]?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <section className="site-experience">
      <PanelHead
        index="04"
        kicker="Experience"
        title="Work experience"
        sub="Field deployments — research, shipping, and what moved the needle."
      />
      <div className="site-flight">
        <ThreeSlot fallback={null}>
          <div className="site-flight__stage">
            <FlightPath
              className="site-exp-flight__canvas"
              roles={route}
              nextLabel={profile.status}
              focusIndex={selected}
              onPick={select}
            />
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                className="site-flight__caption"
                key={selected}
                initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
              >
                {current ? (
                  <>
                    <span>Mission {String(pageIndex + 1).padStart(2, '0')} · {current.dates}</span>
                    <strong>{current.title}</strong>
                    <em>{current.company}</em>
                  </>
                ) : (
                  <>
                    <span>Next stop</span>
                    <strong>{profile.status}</strong>
                    <em>Something new is on the way.</em>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </ThreeSlot>
        <div className="site-flight__controls">
          <button
            type="button"
            className="site-flight__arrow"
            onClick={() => select(selected - 1)}
            disabled={selected === 0}
            aria-label="Previous mission"
          >
            <ArrowForwardRounded fontSize="inherit" style={{ transform: 'rotate(180deg)' }} />
          </button>
          <div
            className="site-flight__steps"
            role="toolbar"
            aria-label="Missions, oldest to newest"
            onKeyDown={onStepperKey}
          >
            {route.map((job, index) => (
              <button
                type="button"
                key={`${job.company}-${job.dates}`}
                className={`site-flight__step${selected === index ? ' is-active' : ''}`}
                onClick={() => select(index)}
                aria-pressed={selected === index}
              >
                <em>{(/(\d{4})/.exec(job.dates || '') || [])[1] || String(index + 1).padStart(2, '0')}</em>
                <span>{job.company.replace(/\(.*?\)/g, '').trim()}</span>
                {selected === index ? (
                  <motion.i className="site-flight__step-bar" layoutId="site-flight-step" aria-hidden="true" />
                ) : null}
              </button>
            ))}
            <button
              type="button"
              className={`site-flight__step site-flight__step--next${selected === futureIndex ? ' is-active' : ''}`}
              onClick={() => select(futureIndex)}
              aria-pressed={selected === futureIndex}
            >
              <em>Next</em>
              <span>{profile.status}</span>
              {selected === futureIndex ? (
                <motion.i className="site-flight__step-bar" layoutId="site-flight-step" aria-hidden="true" />
              ) : null}
            </button>
          </div>
          <button
            type="button"
            className="site-flight__arrow"
            onClick={() => select(selected + 1)}
            disabled={selected === futureIndex}
            aria-label="Next mission"
          >
            <ArrowForwardRounded fontSize="inherit" />
          </button>
          <button type="button" className="site-flight__read" onClick={readMission} disabled={pageIndex == null}>
            Read mission <ArrowForwardRounded fontSize="inherit" style={{ transform: 'rotate(90deg)' }} />
          </button>
        </div>
      </div>
      <div className="site-exp-rail">
        {experience.map((job, index) => (
          <motion.article
            className={`site-exp-card${pageIndex === index ? ' is-selected' : ''}`}
            key={`${job.company}-${job.dates}`}
            ref={(node) => {
              cardRefs.current[index] = node;
            }}
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.45, delay: index * 0.06 }}
          >
            <div className="site-exp-card__spine" aria-hidden="true">
              <motion.span
                className="site-exp-card__line"
                initial={reduceMotion ? false : { scaleY: 0 }}
                whileInView={{ scaleY: 1 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.9, delay: 0.15 + index * 0.06, ease: [0.22, 1, 0.36, 1] }}
              />
              <span className="site-exp-card__node" />
            </div>
            <div className="site-exp-card__panel">
              <div className="site-exp-card__main">
                <p className="site-exp-card__index">Mission {String(index + 1).padStart(2, '0')}</p>

                <div className="site-exp-card__org-row">
                  {job.logo ? (
                    <span className="site-exp-card__logo">
                      <img src={job.logo} alt="" loading="lazy" decoding="async" />
                    </span>
                  ) : (
                    <span className="site-exp-card__mark" aria-hidden="true">
                      {experienceMark(job.company)}
                    </span>
                  )}
                  <div className="site-exp-card__org-copy">
                    <span className="site-exp-card__org">{job.company}</span>
                    {job.employmentType ? (
                      <span className="site-exp-card__type">{job.employmentType}</span>
                    ) : null}
                  </div>
                </div>

                <h3 className="site-exp-card__role">{job.title}</h3>

                {(job.bullets || []).length ? (
                  <ol className="site-exp-card__bullets">
                    {job.bullets.map((bullet, bulletIndex) => (
                      <li key={bullet}>
                        <em>{String(bulletIndex + 1).padStart(2, '0')}</em>
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ol>
                ) : null}
              </div>

              <aside className="site-exp-card__aside" aria-label="Role details">
                {job.dates ? (
                  <p className="site-exp-card__dates">
                    <CalendarMonthRounded fontSize="inherit" aria-hidden="true" />
                    <span>{job.dates}</span>
                  </p>
                ) : null}
                {job.location ? (
                  <span className="site-exp-card__place">
                    <PlaceIcon fontSize="inherit" aria-hidden="true" />
                    {job.location}
                  </span>
                ) : null}
                {job.workMode ? (
                  <span
                    className={`site-exp-card__mode${
                      /remote/i.test(job.workMode) ? ' site-exp-card__mode--remote' : ''
                    }`}
                  >
                    <WorkModeIcon mode={job.workMode} />
                    {job.workMode}
                  </span>
                ) : null}
              </aside>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}

const CATEGORY_LABELS = {
  'full-stack': 'Full-stack',
  games: 'Games',
  ml: 'AI / ML',
  design: 'Design',
  healthcare: 'Healthcare',
};

const MAP_CATEGORIES = Object.entries(CATEGORY_LABELS).map(([id, label]) => ({ id, label }));

/** Home + Featured filter order: Lugensa → PLM → Medicence → Face Detection */
const FEATURED_ORDER = [8, 7, 2, 4];

function pickFeaturedProjects(projects) {
  return FEATURED_ORDER.map((id) => projects.find((project) => String(project.id) === String(id))).filter(
    Boolean
  );
}

function projectCardTags(project) {
  const tags = project?.highlightTags?.length ? project.highlightTags : project?.tags || [];
  return tags.slice(0, 3);
}

function projectCardSubjects(project) {
  if (Array.isArray(project?.subjects) && project.subjects.length) {
    return project.subjects.slice(0, 3);
  }
  const category = CATEGORY_LABELS[project?.category] || project?.category;
  return category ? [category] : [];
}

function ProjectDetailModal({ project, onClose }) {
  useEffect(() => {
    if (!project) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="site-project-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={onClose}
    >
      <div
        className="site-project-modal__panel"
        onClick={(e) => e.stopPropagation()}
        style={{ '--project-hue': project.spectrum?.hue ?? 24 }}
      >
        <button
          type="button"
          className="site-project-modal__close"
          aria-label="Close project details"
          onClick={onClose}
        >
          <CloseRounded fontSize="small" />
        </button>
        <div className="site-project-modal__layout">
          <div className="site-project-modal__col site-project-modal__col--media">
            <div className="site-project-modal__visual">
              <img
                src={project.image}
                alt=""
                style={project.imagePosition ? { objectPosition: project.imagePosition } : undefined}
              />
            </div>
            <div className="site-project-modal__aside">
              <div className="site-project-modal__visual-meta site-project-modal__visual-meta--inline">
                <span>{CATEGORY_LABELS[project.category] || project.category}</span>
                {project.featured || FEATURED_ORDER.some((id) => String(id) === String(project.id)) ? (
                  <em>Featured</em>
                ) : null}
                {project.comingSoon ? <em className="is-soon">Coming soon</em> : null}
              </div>
              {project.metrics?.length ? (
                <div className="site-project-modal__metrics">
                  {project.metrics.map((metric) => (
                    <div key={`${project.id}-m-${metric.label}`}>
                      <strong>{metric.value}</strong>
                      <span>{metric.label}</span>
                    </div>
                  ))}
                </div>
              ) : null}
              {getProjectBlurb(project).length ? (
                <div className="site-project-modal__brief">
                  {getProjectBlurb(project).map((line) => (
                    <p key={line.slice(0, 40)}>{line}</p>
                  ))}
                </div>
              ) : null}
              <div className="site-project-modal__stack">
                <h4>Highlights</h4>
                <div className="site-tags">
                  {projectCardTags(project).map((tag) => (
                    <span className="site-tag" key={`hi-${tag}`}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="site-project-modal__dossier">
            <p className="site-project-modal__kicker">
              {project.year}
              {project.role ? ` · ${project.role}` : ''}
              {project.spectrum?.band ? ` · ${project.spectrum.band}` : ''}
            </p>
            <h3 id="project-modal-title">{project.title}</h3>
            <p className="site-project-modal__lead">{project.description || project.summary}</p>
            {project.highlights?.length ? (
              <div className="site-project-modal__block">
                <h4>What I shipped</h4>
                <ol>
                  {project.highlights.map((item, index) => (
                    <li key={item}>
                      <em>{String(index + 1).padStart(2, '0')}</em>
                      <span>{item}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
            <div className="site-project-modal__stack">
              <h4>Stack</h4>
              <div className="site-tags">
                {project.tags.map((tag) => (
                  <span className="site-tag" key={tag}>
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            {(project.liveUrl && project.liveUrl !== '#') ||
            (project.sourceUrl && project.sourceUrl !== '#') ? (
              <div className="site-project-modal__links">
                {project.liveUrl && project.liveUrl !== '#' ? (
                  project.liveUrl.startsWith('/') ? (
                    <RouterLink className="site-btn site-btn--ghost" to={project.liveUrl}>
                      Live / Play
                    </RouterLink>
                  ) : (
                    <a
                      className="site-btn site-btn--ghost"
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Live demo <OpenInNewRounded fontSize="inherit" />
                    </a>
                  )
                ) : null}
                {project.sourceUrl && project.sourceUrl !== '#' ? (
                  <a
                    className="site-btn site-btn--ghost"
                    href={project.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    GitHub <OpenInNewRounded fontSize="inherit" />
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

const PROJECT_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'featured', label: 'Featured' },
  { id: 'full-stack', label: 'Full-stack' },
  { id: 'games', label: 'Games' },
  { id: 'ml', label: 'AI / ML' },
  { id: 'design', label: 'Design' },
  { id: 'healthcare', label: 'Healthcare' },
];

/** Feeds the cursor position to CSS so project tiles can draw a soft spotlight under it. */
function trackSpotlight(event) {
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`);
  event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`);
}

function ProjectsPanel({ initialProjectId = null, initialSkill = null, onCloseProject }) {
  const { projects, skillGroups } = useContent();
  const reduceMotion = useReducedMotion();
  const [activeId, setActiveId] = useState(initialProjectId);
  const [filter, setFilter] = useState('all');
  const [skill, setSkill] = useState(initialSkill);
  const active = projects.find((project) => String(project.id) === String(activeId)) || null;

  useEffect(() => {
    if (initialProjectId == null || initialProjectId === '') return;
    setActiveId(initialProjectId);
  }, [initialProjectId]);

  const closeProject = useCallback(() => {
    setActiveId(null);
    onCloseProject?.();
  }, [onCloseProject]);

  const sortedProjects = useMemo(
    () =>
      [...projects].sort((a, b) => {
        const orderA = Number(a.order ?? Number.MAX_SAFE_INTEGER);
        const orderB = Number(b.order ?? Number.MAX_SAFE_INTEGER);
        if (orderA !== orderB) return orderA - orderB;
        const yearDelta = Number(b.year) - Number(a.year);
        if (yearDelta !== 0) return yearDelta;
        return String(a.title || '').localeCompare(String(b.title || ''));
      }),
    [projects]
  );

  const filteredProjects = useMemo(() => {
    if (skill) return projectsForSkill(sortedProjects, skill);
    if (filter === 'featured') return pickFeaturedProjects(projects);
    if (filter === 'all') return sortedProjects;
    return sortedProjects.filter((project) => project.category === filter);
  }, [filter, projects, sortedProjects, skill]);

  // Other skills that show up in the skill-filtered projects, most common first.
  const pairedSkills = useMemo(() => {
    if (!skill) return [];
    const seen = new Set();
    const rows = [];
    skillGroups.forEach((group) =>
      group.items.forEach((item) => {
        if (item === skill || seen.has(item)) return;
        seen.add(item);
        const count = filteredProjects.filter((project) => projectUsesSkill(project, item)).length;
        if (count) rows.push({ skill: item, count });
      })
    );
    return rows.sort((a, b) => b.count - a.count).slice(0, 8);
  }, [skill, skillGroups, filteredProjects]);

  const filterCounts = useMemo(() => {
    const counts = { all: projects.length, featured: pickFeaturedProjects(projects).length };
    projects.forEach((project) => {
      counts[project.category] = (counts[project.category] || 0) + 1;
    });
    return counts;
  }, [projects]);

  return (
    <section className="site-projects">
      <PanelHead
        index="05"
        kicker="Projects"
        title="Projects"
        sub="Selected builds across product, games, and research."
      />

      <div
        className={`site-project-filters${skill ? ' is-muted' : ''}`}
        role="tablist"
        aria-label="Filter projects"
      >
        {PROJECT_FILTERS.filter((item) => item.id === 'all' || item.id === 'featured' || filterCounts[item.id]).map(
          (item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              className={`site-project-filter${!skill && filter === item.id ? ' is-active' : ''}`}
              aria-selected={!skill && filter === item.id}
              onClick={() => {
                setSkill(null);
                setFilter(item.id);
              }}
            >
              {item.label}
            </button>
          )
        )}
      </div>

      <AnimatePresence initial={false}>
        {skill ? (
          <motion.section
            className="site-skillfilter"
            aria-label={`Filtered by ${skill}`}
            key="skill-filter"
            initial={reduceMotion ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="site-skillfilter__main">
              <span className="site-skillfilter__icon" aria-hidden="true">
                <SkillIcon name={skill} />
              </span>
              <div className="site-skillfilter__copy">
                <p className="site-skillfilter__eyebrow">Filtered by skill</p>
                <h3>
                  {skill}
                  <span>
                    {filteredProjects.length} of {projects.length} projects
                  </span>
                </h3>
                <span className="site-skillfilter__meter" aria-hidden="true">
                  <motion.span
                    initial={reduceMotion ? false : { scaleX: 0 }}
                    animate={{ scaleX: projects.length ? filteredProjects.length / projects.length : 0 }}
                    transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  />
                </span>
              </div>
              <button type="button" className="site-skillfilter__clear" onClick={() => setSkill(null)}>
                Clear <CloseRounded fontSize="inherit" />
              </button>
            </div>
            {pairedSkills.length ? (
              <div className="site-skillfilter__paired">
                <span className="site-skillfilter__label">Often paired with</span>
                <div className="site-skillfilter__chips">
                  {pairedSkills.map((row) => (
                    <button
                      type="button"
                      key={row.skill}
                      onClick={() => setSkill(row.skill)}
                      aria-label={`Filter by ${row.skill}`}
                    >
                      <SkillIcon name={row.skill} />
                      <span>{row.skill}</span>
                      <em>{row.count}</em>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </motion.section>
        ) : null}
      </AnimatePresence>

      {filteredProjects.length === 0 ? (
        <p className="site-project-empty">No projects in this filter yet.</p>
      ) : (
        <motion.div
          className="site-project-grid"
          key={skill ? `skill-${skill}` : `filter-${filter}`}
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          {filteredProjects.map((project) => (
            <button
              type="button"
              className="site-project-tile"
              key={project.id}
              onClick={() => setActiveId(project.id)}
              onPointerMove={trackSpotlight}
            >
              <div className="site-project-tile__media">
                <img
                  src={project.image}
                  alt=""
                  loading="lazy"
                  style={project.imagePosition ? { objectPosition: project.imagePosition } : undefined}
                />
                {project.comingSoon ? (
                  <span className="site-project-tile__soon">Coming soon</span>
                ) : null}
                <span className="site-project-tile__hover">
                  <span className="site-project-tile__hover-meta">
                    {project.year}
                    {FEATURED_ORDER.some((id) => String(id) === String(project.id)) ? ' · Featured' : ''}
                    {project.comingSoon ? ' · Coming soon' : ''}
                  </span>
                  <span className="site-project-tile__hover-cta">
                    View project <ArrowForwardRounded fontSize="inherit" />
                  </span>
                </span>
              </div>
              <h3>{project.title}</h3>
              <p>{CATEGORY_LABELS[project.category] || project.category}</p>
            </button>
          ))}
        </motion.div>
      )}

      <ProjectDetailModal project={active} onClose={closeProject} />
    </section>
  );
}

function SkillsPanel({ onOpenSkill, onOpenProject }) {
  const { skillGroups, projects } = useContent();
  const reduceMotion = useReducedMotion();
  const [activeGroup, setActiveGroup] = useState(skillGroups[0]?.title || '');
  const [hoverSkill, setHoverSkill] = useState(null);
  const [selectedSkill, setSelectedSkill] = useState(null);
  const [hoverCategory, setHoverCategory] = useState(null);
  const current = skillGroups.find((group) => group.title === activeGroup) || skillGroups[0];
  const usage = useMemo(() => {
    const map = new Map();
    skillGroups.forEach((group) =>
      group.items.forEach((item) => map.set(item, projectsForSkill(projects, item).length))
    );
    return map;
  }, [skillGroups, projects]);

  useEffect(() => {
    if (!skillGroups.some((group) => group.title === activeGroup)) {
      setActiveGroup(skillGroups[0]?.title || '');
    }
  }, [skillGroups, activeGroup]);

  useEffect(() => {
    setSelectedSkill(null);
    setHoverSkill(null);
  }, [activeGroup]);

  // The panel always traces something: hovered skill, else clicked skill, else the lane's most-used skill.
  const laneItems = current?.items || [];
  const defaultSkill = laneItems.reduce(
    (best, item) => ((usage.get(item) || 0) > (usage.get(best) || 0) ? item : best),
    laneItems[0]
  );
  const tracedSkill =
    (hoverSkill && laneItems.includes(hoverSkill) && hoverSkill) || selectedSkill || defaultSkill;
  const tracedProjects = useMemo(() => projectsForSkill(projects, tracedSkill), [projects, tracedSkill]);

  return (
    <section className="site-skills">
      <PanelHead
        index="03"
        kicker="Skills"
        title="Skills"
        sub="Pick a lane to inspect the stack. Skills used in projects open those projects."
      />

      <div className="site-skills__board">
        <div className="site-skills__rail" role="tablist" aria-label="Skill categories">
          {skillGroups.map((group, index) => (
            <button
              key={group.title}
              type="button"
              role="tab"
              className={`site-skills__rail-btn${activeGroup === group.title ? ' is-active' : ''}`}
              aria-selected={activeGroup === group.title}
              onClick={() => setActiveGroup(group.title)}
            >
              <em>{String(index + 1).padStart(2, '0')}</em>
              <span>{group.title}</span>
              <strong>{group.items.length}</strong>
            </button>
          ))}
        </div>

        <div className="site-skills__stage" role="tabpanel">
          <div className="site-skills__stage-head">
            <p className="site-home__eyebrow">Lane {String(skillGroups.findIndex((g) => g.title === current?.title) + 1).padStart(2, '0')}</p>
            <h3>{current?.title}</h3>
          </div>
          <motion.div
            className="site-skills__constellation"
            key={current?.title}
            initial="hidden"
            animate="shown"
            variants={{ hidden: {}, shown: { transition: { staggerChildren: reduceMotion ? 0 : 0.035 } } }}
          >
            {(current?.items || []).map((item) => {
              const count = usage.get(item) || 0;
              const body = (
                <>
                  <span className="site-skills__node-icon">
                    <SkillIcon name={item} />
                  </span>
                  <span>{item}</span>
                  {count ? <em className="site-skills__node-count">{count}</em> : null}
                </>
              );
              const motionProps = {
                variants: reduceMotion
                  ? { hidden: { opacity: 1 }, shown: { opacity: 1 } }
                  : {
                      hidden: { opacity: 0, y: 10, scale: 0.96 },
                      shown: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] } },
                    },
                onMouseEnter: () => setHoverSkill(item),
                onMouseLeave: () => setHoverSkill(null),
                onFocus: () => setHoverSkill(item),
                onBlur: () => setHoverSkill(null),
              };
              return count ? (
                <motion.button
                  type="button"
                  className="site-skills__node site-skills__node--link"
                  key={item}
                  onClick={() => onOpenSkill?.(item)}
                  aria-label={`${item}: view ${count} project${count === 1 ? '' : 's'}`}
                  {...motionProps}
                >
                  {body}
                </motion.button>
              ) : (
                <motion.div className="site-skills__node" key={item} {...motionProps}>
                  {body}
                </motion.div>
              );
            })}
          </motion.div>
          <div className="site-skillmap">
            <ThreeSlot>
              <div className="site-skillmap__stage">
                <SkillGraph
                  className="site-skillmap__canvas"
                  skills={laneItems}
                  projects={projects}
                  focusSkill={tracedSkill}
                  onHoverSkill={setHoverSkill}
                  onSelectSkill={setSelectedSkill}
                  categories={MAP_CATEGORIES}
                  focusCategory={hoverCategory}
                  onHoverCategory={setHoverCategory}
                />
                <p className="site-skillmap__key" aria-hidden="true">
                  <span>Skill map</span> lines lead to project areas
                </p>
              </div>
            </ThreeSlot>
            <aside className="site-skillmap__panel" aria-live="polite">
              <p className="site-skillmap__eyebrow">Traced skill</p>
              <h4>
                <span className="site-skillmap__icon">
                  <SkillIcon name={tracedSkill || ''} />
                </span>
                {tracedSkill}
              </h4>
              <p className="site-skillmap__count">
                {tracedProjects.length
                  ? `Used in ${tracedProjects.length} project${tracedProjects.length === 1 ? '' : 's'}`
                  : 'Not in a listed project yet'}
              </p>
              {tracedProjects.length ? (
                <ul className="site-skillmap__list">
                  {tracedProjects.map((project) => (
                    <li key={project.id}>
                      <button
                        type="button"
                        className={hoverCategory === project.category ? 'is-hot' : undefined}
                        onClick={() => onOpenProject?.(project.id)}
                        onMouseEnter={() => setHoverCategory(project.category)}
                        onMouseLeave={() => setHoverCategory(null)}
                        onFocus={() => setHoverCategory(project.category)}
                        onBlur={() => setHoverCategory(null)}
                      >
                        <span>{project.shortTitle || String(project.title).split(':')[0]}</span>
                        <em>
                          {project.year} · {(CATEGORY_LABELS[project.category] || project.category).replace(' / ', '/')}
                        </em>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="site-skillmap__empty">
                  None of the projects listed here use this one yet. Hover another skill or point to trace it.
                </p>
              )}
              {tracedProjects.length ? (
                <button type="button" className="site-skillmap__all" onClick={() => onOpenSkill?.(tracedSkill)}>
                  Filter projects by {tracedSkill} <ArrowForwardRounded fontSize="inherit" />
                </button>
              ) : null}
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}

function ContactPanel() {
  const { profile, downloadResume } = useContent();
  const [form, setForm] = useState({ fullName: '', email: '', message: '' });
  const [status, setStatus] = useState({ type: '', text: '' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!sent) return undefined;
    const id = window.setTimeout(() => setSent(false), 2600);
    return () => window.clearTimeout(id);
  }, [sent]);

  const onChange = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.email.trim() || !form.message.trim()) {
      setStatus({ type: 'err', text: 'Please fill in name, email, and message.' });
      return;
    }
    setSending(true);
    setStatus({ type: '', text: '' });
    try {
      const res = await fetch(CONTACT_EMAIL_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName: form.fullName.trim(),
          senderEmail: form.email.trim(),
          message: form.message.trim(),
        }),
      });
      if (!res.ok) throw new Error('send_failed');
      setForm({ fullName: '', email: '', message: '' });
      setSent(true);
      setStatus({ type: 'ok', text: 'Message sent. Thanks for reaching out!' });
    } catch {
      setStatus({
        type: 'err',
        text: `Could not send via API. Email ${profile.emails.primary} directly.`,
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="site-contact">
      <PanelHead
        index="06"
        kicker="Contact"
        title="Open a channel"
        sub="Always happy to connect — send a message or reach out directly."
        action={(
          <button type="button" className="site-btn site-btn--ghost" onClick={downloadResume}>
            <DownloadRounded fontSize="small" /> Resume
          </button>
        )}
      />

      <div className="site-channel">
        <aside className="site-channel__board">
          <div className="site-channel__radar" aria-hidden="true">
            <span />
            <span />
            <span />
            <i />
          </div>
          <p className="site-channel__live">
            <span className="site-channel__pulse" aria-hidden="true" />
            Line is open
          </p>
          <h3>Direct frequencies</h3>
          <p className="site-channel__note">
            Email is the quickest way to reach me. I usually reply within a day.
          </p>
          <ul className="site-channel__freqs">
            <li>
              <a href={`mailto:${profile.emails.primary}`}>
                <EmailIcon fontSize="small" />
                <span>
                  <strong>Primary</strong>
                  <em>{profile.emails.primary}</em>
                </span>
              </a>
            </li>
            <li>
              <div>
                <PhoneIcon fontSize="small" />
                <span>
                  <strong>Phone</strong>
                  <em>{profile.phone}</em>
                </span>
              </div>
            </li>
            <li>
              <div>
                <PlaceIcon fontSize="small" />
                <span>
                  <strong>Location</strong>
                  <em>{profile.location}</em>
                </span>
              </div>
            </li>
            <li>
              <a href={profile.links.linkedin} target="_blank" rel="noopener noreferrer">
                <LinkedInIcon fontSize="small" />
                <span>
                  <strong>LinkedIn</strong>
                  <em>Connect</em>
                </span>
              </a>
            </li>
            <li>
              <a href={profile.links.github} target="_blank" rel="noopener noreferrer">
                <GitHubIcon fontSize="small" />
                <span>
                  <strong>GitHub</strong>
                  <em>Code</em>
                </span>
              </a>
            </li>
          </ul>
        </aside>

        <div className="site-channel__compose">
          <div className="site-channel__compose-bar">
            <span>New transmission</span>
            <span>SMTP · Boston</span>
          </div>
          <form className="site-contact-form" onSubmit={onSubmit}>
            <div className="site-contact-form__row">
              <div className="site-field">
                <label htmlFor="fullName">
                  <PersonOutlineRounded fontSize="inherit" /> Full name
                </label>
                <input id="fullName" value={form.fullName} onChange={onChange('fullName')} autoComplete="name" />
              </div>
              <div className="site-field">
                <label htmlFor="email">
                  <EmailIcon fontSize="inherit" /> Email
                </label>
                <input id="email" type="email" value={form.email} onChange={onChange('email')} autoComplete="email" />
              </div>
            </div>
            <div className="site-field">
              <label htmlFor="message">
                <SendRounded fontSize="inherit" /> Message
              </label>
              <textarea id="message" rows={6} value={form.message} onChange={onChange('message')} />
            </div>
            <div className="site-contact-form__actions">
              <motion.button
                type="submit"
                className={`site-btn site-btn--primary site-send${sent ? ' is-sent' : ''}`}
                disabled={sending}
                layout={!reduceMotion}
                whileTap={reduceMotion ? undefined : { scale: 0.97 }}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={sent ? 'sent' : sending ? 'sending' : 'idle'}
                    className="site-send__label"
                    initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.18 }}
                  >
                    {sent ? <CheckRounded fontSize="small" /> : <SendRounded fontSize="small" />}
                    {sent ? 'Sent' : sending ? 'Sending…' : 'Transmit'}
                  </motion.span>
                </AnimatePresence>
              </motion.button>
            </div>
            <AnimatePresence>
              {status.text ? (
                <motion.p
                  key={status.text}
                  className={`site-toast site-toast--${status.type === 'ok' ? 'ok' : 'err'}`}
                  initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.25 }}
                >
                  {status.text}
                </motion.p>
              ) : null}
            </AnimatePresence>
          </form>
        </div>
      </div>
    </section>
  );
}

function randomBit() {
  return Math.random() > 0.5 ? '1' : '0';
}

function makeStream(width, height, depth) {
  const font = depth === 'near'
    ? 16 + Math.round(Math.random() * 6)
    : depth === 'mid'
      ? 11 + Math.round(Math.random() * 3)
      : 8 + Math.round(Math.random() * 2);
  const line = font * 1.18;
  const maxRows = Math.min(34, Math.ceil(height / line) + 3);
  const rows = Math.max(10, Math.floor(maxRows * (0.55 + Math.random() * 0.45)));
  return {
    x: Math.random() * width,
    y: Math.random() < 0.6 ? Math.random() * height * 0.1 : Math.random() * height * 0.5,
    font,
    line,
    depth,
    warm: Math.random() < 0.16,
    opacity: depth === 'near' ? 0.86 : depth === 'mid' ? 0.44 : 0.2,
    bits: Array.from({ length: rows }, randomBit),
    head: Math.floor(Math.random() * rows),
    pace: depth === 'near' ? 90 + Math.random() * 70 : 120 + Math.random() * 90,
    last: 0,
  };
}

function BinaryRain({ active }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let streams = [];
    let frame = 0;
    let running = true;
    let lastPaint = 0;

    const layout = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      canvas.width = Math.max(1, width);
      canvas.height = Math.max(1, height);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const density = width < 700 ? 0.75 : 1;
      streams = [
        ...Array.from({ length: Math.round(28 * density) }, () => makeStream(width, height, 'far')),
        ...Array.from({ length: Math.round(16 * density) }, () => makeStream(width, height, 'mid')),
        ...Array.from({ length: Math.round(8 * density) }, () => makeStream(width, height, 'near')),
      ];
    };

    const paint = (now) => {
      if (!running) return;
      if (now - lastPaint < 33) {
        frame = window.requestAnimationFrame(paint);
        return;
      }
      lastPaint = now;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      ctx.clearRect(0, 0, width, height);
      streams.forEach((stream) => {
        if (!reduce && now - stream.last >= stream.pace) {
          stream.last = now;
          stream.head = (stream.head + 1) % stream.bits.length;
          stream.bits[stream.head] = randomBit();
        }
        ctx.font = `600 ${stream.font}px "IBM Plex Mono", ui-monospace, monospace`;
        stream.bits.forEach((bit, index) => {
          const y = stream.y + index * stream.line;
          if (y < -stream.line || y > height) return;
          const fromHead = (index - stream.head + stream.bits.length) % stream.bits.length;
          const glow = fromHead === 0 ? 1 : Math.max(0.22, 1 - fromHead * 0.11);
          const alpha = stream.opacity * glow;
          if (fromHead === 0 && stream.depth === 'near') {
            ctx.fillStyle = stream.warm ? 'rgba(243, 214, 198, 0.95)' : 'rgba(244, 236, 255, 0.96)';
          } else if (stream.warm) {
            ctx.fillStyle = `rgba(227, 151, 116, ${alpha})`;
          } else {
            ctx.fillStyle = `rgba(183, 148, 246, ${alpha})`;
          }
          ctx.fillText(bit, stream.x, y);
        });
      });
      frame = window.requestAnimationFrame(paint);
    };

    layout();
    if (active) frame = window.requestAnimationFrame(paint);
    return () => {
      running = false;
      window.cancelAnimationFrame(frame);
    };
  }, [active]);

  return <canvas className="site-boot__rain" ref={canvasRef} aria-hidden="true" />;
}

const BOOT_GRID_CELLS = Array.from({ length: 96 }, (_, index) => {
  const col = index % 12;
  const row = Math.floor(index / 12);
  return {
    index,
    col,
    row,
    dx: (col - 5.5) / 5.5,
    dy: (row - 3.5) / 3.5,
  };
});

function BootGrid({ phase }) {
  return (
    <div className={`site-boot__grid is-${phase}`} aria-hidden="true">
      {BOOT_GRID_CELLS.map((cell) => (
        <span
          key={cell.index}
          className="site-boot__grid-cell"
          style={{
            '--i': cell.index,
            '--dx': cell.dx,
            '--dy': cell.dy,
            gridColumn: cell.col + 1,
            gridRow: cell.row + 1,
          }}
        />
      ))}
    </div>
  );
}

function BootSurface({ phase, letters, progress }) {
  const rainActive = phase === 'load';
  return (
    <div className="site-boot__surface">
      <BinaryRain active={rainActive} />
      <BootGrid phase={phase} />
      <div className="site-boot__frame" aria-hidden="true">
        <i /><i /><i /><i />
      </div>
      <div className="site-boot__inner">
        <h1 className="site-boot__name">
          {letters.map((ch, index) => (
            <span
              key={`${ch}-${index}`}
              className="site-boot__letter"
              style={{ '--i': index }}
            >
              {ch === ' ' ? '\u00A0' : ch}
            </span>
          ))}
        </h1>
        <p className="site-boot__tag">Software Engineer · Full-Stack & AI/ML</p>
        <div className="site-boot__meter" aria-hidden={phase === 'done'}>
          <div className="site-boot__track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
            <div className="site-boot__fill" style={{ width: `${progress}%` }} />
          </div>
          <span className="site-boot__percent">{progress}%</span>
        </div>
      </div>
    </div>
  );
}

function BootSplash({ onReveal, onDone }) {
  const { profile } = useContent();
  const [phase, setPhase] = useState('load'); // load -> split -> done
  const [progress, setProgress] = useState(0);
  const letters = profile.name.split('');
  const onRevealRef = useRef(onReveal);
  const onDoneRef = useRef(onDone);
  onRevealRef.current = onReveal;
  onDoneRef.current = onDone;

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setProgress(100);
      setPhase('done');
      onRevealRef.current?.();
      onDoneRef.current();
      return undefined;
    }

    const start = performance.now();
    const loadMs = 1700;
    let frame = 0;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / loadMs);
      const eased = 1 - (1 - t) ** 2;
      setProgress(Math.round(eased * 100));
      if (t < 1) {
        frame = window.requestAnimationFrame(tick);
      } else {
        setProgress(100);
      }
    };
    frame = window.requestAnimationFrame(tick);

    const timers = [
      // Start home animations as soon as the slice opens — don't wait for doors to finish.
      window.setTimeout(() => {
        setPhase('split');
        onRevealRef.current?.();
      }, 1780),
      // Unmount once the doors have cleared.
      window.setTimeout(() => {
        setPhase('done');
        onDoneRef.current();
      }, 1780 + 2250),
    ];

    return () => {
      window.cancelAnimationFrame(frame);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  return (
    <div
      className={`site-boot is-${phase}`}
      aria-live="polite"
      aria-busy={phase !== 'done'}
    >
      <div className="site-boot__door site-boot__door--top" aria-hidden="true">
        <BootSurface phase={phase} letters={letters} progress={progress} />
      </div>
      <div className="site-boot__door site-boot__door--bottom" aria-hidden="true">
        <BootSurface phase={phase} letters={letters} progress={progress} />
      </div>
    </div>
  );
}

function HiringTicker({ active, onDismiss, onTurnsDone }) {
  const { profile } = useContent();
  useEffect(() => {
    if (!active) return undefined;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce) return undefined;
    const id = window.setTimeout(onTurnsDone, 8000);
    return () => window.clearTimeout(id);
  }, [active, onTurnsDone]);

  if (!active) return null;
  const line = profile.ticker;
  const onSlideEnd = (event) => {
    if (event.target !== event.currentTarget) return;
    if (event.animationName !== 'site-ticker-slide') return;
    onTurnsDone();
  };

  return (
    <div className="site-ticker" role="status">
      <div className="site-ticker__viewport">
        <div
          className="site-ticker__rail"
          onAnimationEnd={onSlideEnd}
          style={{ '--ticker-time': `${Math.max(11, Math.round(line.length * 0.21))}s` }}
        >
          {line.split('✦').map((part, index) => (
            <React.Fragment key={part}>
              {index ? (
                <i className="site-ticker__spark" aria-hidden="true">
                  ✦
                </i>
              ) : null}
              <span className={index ? undefined : 'site-ticker__lead'}>{part.trim()}</span>
            </React.Fragment>
          ))}
        </div>
      </div>
      <button type="button" className="site-ticker__close" onClick={onDismiss} aria-label="Dismiss notice">
        <CloseRounded fontSize="inherit" />
      </button>
    </div>
  );
}

const SCRAMBLE_GLYPHS = '01<>/[]{}#%&*+=_ABCDEFHKMNPRSTXZ';

/** Primary nav tab: HUD bracket frame slides between tabs; label decodes on hover/focus. */
function NavTab({ item, index, active, onSelect, tabIndex, reduceMotion }) {
  const target = item.label.toUpperCase();
  const [display, setDisplay] = useState(target);
  const frameRef = useRef(0);

  useEffect(() => {
    setDisplay(target);
  }, [target]);

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  const scramble = () => {
    if (reduceMotion) return;
    cancelAnimationFrame(frameRef.current);
    const start = performance.now();
    const duration = 360;
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const settled = Math.floor(progress * target.length);
      let next = '';
      for (let i = 0; i < target.length; i += 1) {
        next += i < settled
          ? target[i]
          : SCRAMBLE_GLYPHS[Math.floor(Math.random() * SCRAMBLE_GLYPHS.length)];
      }
      setDisplay(next);
      if (progress < 1) frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
  };

  return (
    <button
      type="button"
      role="tab"
      className={`site-tab${active ? ' is-active' : ''}`}
      onClick={onSelect}
      onMouseEnter={scramble}
      onFocus={scramble}
      aria-label={item.label}
      aria-selected={active}
      aria-current={active ? 'page' : undefined}
      tabIndex={tabIndex}
    >
      {active ? (
        <motion.span
          layoutId="site-nav-active"
          className="site-tab__frame"
          transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 40 }}
          aria-hidden="true"
        >
          <i />
          <i />
          <i />
          <i />
        </motion.span>
      ) : null}
      <span className="site-tab__index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
      <span className="site-tab__label" aria-hidden="true">{display}</span>
    </button>
  );
}

/** Live Boston time readout for the nav. */
function NavClock() {
  const format = useMemo(
    () =>
      new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/New_York',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }),
    []
  );
  const [now, setNow] = useState(() => format.format(new Date()));

  useEffect(() => {
    const id = window.setInterval(() => setNow(format.format(new Date())), 15000);
    return () => window.clearInterval(id);
  }, [format]);

  const [hours, minutes] = now.split(':');
  return (
    <span className="site-nav-clock" title="Local time in Boston">
      <span className="site-nav-clock__dot" aria-hidden="true" />
      <span className="site-nav-clock__zone">BOS</span>
      <time>
        {hours}
        <span className="site-nav-clock__colon" aria-hidden="true">:</span>
        {minutes}
      </time>
    </span>
  );
}

/** Thin beam along the bottom of the nav that tracks how far the current page is scrolled. */
function NavProgress({ containerRef, useWindow }) {
  const panel = useScroll({ container: containerRef });
  const page = useScroll();
  const source = useWindow ? page.scrollYProgress : panel.scrollYProgress;
  const scaleX = useSpring(source, { stiffness: 220, damping: 32, restDelta: 0.001 });
  return <motion.span className="site-nav-progress" style={{ scaleX }} aria-hidden="true" />;
}

export default function SiteShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile } = useContent();
  const reduceMotion = useReducedMotion();
  const [booting, setBooting] = useState(true);
  const [pageReady, setPageReady] = useState(false);
  const [gameOpen, setGameOpen] = useState(false);
  const [tab, setTab] = useState(() => location.state?.openTab || 'home');
  const [openProjectId, setOpenProjectId] = useState(() => location.state?.openProjectId ?? null);
  const [openSkill, setOpenSkill] = useState(null);
  const [tickerOn, setTickerOn] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [ownerMode, setOwnerMode] = useState(() => isOwnerMode());
  const [isCompact, setIsCompact] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 980px)').matches : false
  );
  const tickerWaitRef = useRef(0);
  const panelScrollRef = useRef(null);
  const navDirection = useRef(1);
  const revealPage = useCallback(() => setPageReady(true), []);
  const finishBoot = useCallback(() => setBooting(false), []);

  const openOwnerGate = useCallback(() => {
    enableOwnerMode();
    setOwnerMode(true);
    navigate('/admin/otp');
  }, [navigate]);

  useEffect(() => {
    const img = new Image();
    img.src = HOME_HERO_IMAGE;
    img.decode?.().catch(() => {});
  }, []);

  useEffect(() => {
    if (isOwnerMode()) setOwnerMode(true);
    const onKey = (event) => {
      if (event.ctrlKey && event.altKey && event.code === 'KeyL') {
        event.preventDefault();
        openOwnerGate();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [location.search, openOwnerGate]);

  const hideTicker = useCallback(() => {
    setTickerOn(false);
    window.clearTimeout(tickerWaitRef.current);
    tickerWaitRef.current = window.setTimeout(() => setTickerOn(true), 90 * 1000);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 980px)');
    const sync = () => {
      setIsCompact(mq.matches);
      if (!mq.matches) setMenuOpen(false);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    const html = document.documentElement;
    const previousHtml = html.style.overflow;
    const previousBody = document.body.style.overflow;
    html.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      html.style.overflow = previousHtml;
      document.body.style.overflow = previousBody;
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const openTab = useCallback((id, projectId = null, skill = null) => {
    setTab((previous) => {
      const from = NAV_TABS.findIndex((item) => item.id === previous);
      const to = NAV_TABS.findIndex((item) => item.id === id);
      navDirection.current = to >= from ? 1 : -1;
      return id;
    });
    setMenuOpen(false);
    setOpenProjectId(id === 'projects' ? projectId : null);
    setOpenSkill(id === 'projects' ? skill : null);
  }, []);

  const openSkillProjects = useCallback((skill) => openTab('projects', null, skill), [openTab]);

  useEffect(() => {
    if (location.state?.openTab) {
      setTab(location.state.openTab);
      setOpenProjectId(
        location.state.openTab === 'projects' ? location.state.openProjectId ?? null : null
      );
      window.history.replaceState({}, '');
    }
    if (location.state?.openGame) {
      setGameOpen(true);
      window.history.replaceState({}, '');
    }
  }, [location.state]);

  useEffect(() => {
    if (!pageReady) return undefined;
    const firstId = window.setTimeout(() => setTickerOn(true), 80);
    return () => {
      window.clearTimeout(firstId);
      window.clearTimeout(tickerWaitRef.current);
    };
  }, [pageReady]);

  useEffect(() => {
    const node = panelScrollRef.current;
    if (!node) return;
    node.scrollTop = 0;
    const chrome = document.querySelector('.site-chrome');
    const chromeHeight = chrome?.offsetHeight || 0;
    const top = node.getBoundingClientRect().top + window.scrollY - chromeHeight;
    window.scrollTo({ top: Math.max(0, top) });
  }, [tab]);

  const clearOpenProject = useCallback(() => setOpenProjectId(null), []);

  const panel = useMemo(() => {
    switch (tab) {
      case 'about':
        return <AboutPanel />;
      case 'skills':
        return (
          <SkillsPanel onOpenSkill={openSkillProjects} onOpenProject={(id) => openTab('projects', id)} />
        );
      case 'experience':
        return <ExperiencePanel />;
      case 'education':
        return <AboutPanel />;
      case 'projects':
        return (
          <ProjectsPanel
            initialProjectId={openProjectId}
            initialSkill={openSkill}
            onCloseProject={clearOpenProject}
          />
        );
      case 'contact':
        return <ContactPanel />;
      default:
        return null;
    }
  }, [tab, openProjectId, openSkill, clearOpenProject, openSkillProjects, openTab]);

  return (
    <>
      {booting ? <BootSplash onReveal={revealPage} onDone={finishBoot} /> : null}
      <div className={`site-shell${pageReady ? ' is-ready' : ''}`}>
        <ProfileSidebar
          compact={isCompact}
          showLock={ownerMode}
          onOpenLock={openOwnerGate}
          onOpenSkills={() => openTab('skills')}
        />
        <div className="site-main">
          <div className="site-chrome">
          <header className="site-mobile-bar" aria-hidden={!isCompact}>
            <div className="site-mobile-bar__lead">
              {ownerMode ? <OwnerLockButton className="site-lock site-lock--bar" onOpen={openOwnerGate} /> : null}
              <button
                type="button"
                className="site-mobile-bar__brand"
                onClick={() => openTab('home')}
              >
                {profile.name}
              </button>
            </div>
            <button
              type="button"
              className="site-mobile-bar__menu"
              aria-label="Open menu"
              aria-expanded={menuOpen}
              aria-controls="site-mobile-menu"
              onClick={() => setMenuOpen(true)}
            >
              <MenuRounded />
            </button>
            {isCompact ? <NavProgress useWindow /> : null}
          </header>
          <nav className="site-tabs" aria-label="Primary" aria-hidden={isCompact}>
            <span className="site-tabs__grid" aria-hidden="true" />
            <div className="site-tabs__inner">
              <button
                type="button"
                className="site-nav-mark"
                onClick={() => openTab('home')}
                aria-label="Go to home"
                tabIndex={isCompact ? -1 : undefined}
              >
                <span className="site-nav-mark__glyph" aria-hidden="true">
                  <svg viewBox="0 0 40 40">
                    <path className="site-nav-mark__hex" d="M20 2.5 35.2 11.25v17.5L20 37.5 4.8 28.75v-17.5z" />
                    <path className="site-nav-mark__trace" d="M20 2.5 35.2 11.25v17.5L20 37.5 4.8 28.75v-17.5z" />
                  </svg>
                  <span>AK</span>
                </span>
                <span className="site-nav-mark__path" aria-hidden="true">
                  <span>~/anish/</span>
                  <strong>{tab}</strong>
                  <span className="site-nav-mark__caret" />
                </span>
              </button>
              <div className="site-tabs__track" role="tablist">
                {NAV_TABS.map((item, index) => (
                  <NavTab
                    key={item.id}
                    item={item}
                    index={index}
                    active={tab === item.id}
                    onSelect={() => openTab(item.id)}
                    tabIndex={isCompact ? -1 : undefined}
                    reduceMotion={reduceMotion}
                  />
                ))}
              </div>
              <div className="site-tabs__aside">
                <NavClock />
                <button
                  type="button"
                  className="site-game-btn"
                  aria-label="Play Sky Rush"
                  title="Play Sky Rush"
                  onClick={() => setGameOpen(true)}
                  tabIndex={isCompact ? -1 : undefined}
                >
                  <SportsEsportsRounded fontSize="small" />
                  <span>Play</span>
                </button>
              </div>
            </div>
            {!isCompact ? <NavProgress containerRef={panelScrollRef} /> : null}
          </nav>
          <HiringTicker active={tickerOn} onDismiss={hideTicker} onTurnsDone={hideTicker} />
          </div>
          <div className="site-panel" ref={panelScrollRef}>
            <img
              className="site-home-hero-cache"
              src={HOME_HERO_IMAGE}
              alt=""
              fetchPriority="high"
              decoding="async"
              aria-hidden="true"
            />
            <div
              className={`site-panel__inner${tab === 'home' ? '' : ' is-parked'}`}
              aria-hidden={tab !== 'home'}
              inert={tab !== 'home'}
            >
              <HomePanel onOpenTab={openTab} />
            </div>
            {tab !== 'home' ? (
              <motion.div
                className="site-panel__inner"
                key={tab === 'projects' ? `projects-${openProjectId ?? 'list'}-${openSkill ?? 'all'}` : tab}
                initial={reduceMotion ? false : { opacity: 0, x: navDirection.current * 28 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
              >
                {panel}
              </motion.div>
            ) : null}
          </div>
        </div>
      </div>
      {menuOpen ? (
        <div className="site-mobile-drawer" role="dialog" aria-modal="true" aria-labelledby="site-mobile-menu-title">
          <button
            type="button"
            className="site-mobile-drawer__scrim"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          />
          <div className="site-mobile-drawer__panel" id="site-mobile-menu">
            <div className="site-mobile-drawer__head">
              <p id="site-mobile-menu-title">Menu</p>
              <button
                type="button"
                className="site-mobile-drawer__close"
                aria-label="Close menu"
                onClick={() => setMenuOpen(false)}
              >
                <CloseRounded />
              </button>
            </div>
            <nav className="site-mobile-drawer__nav" aria-label="Pages">
              {NAV_TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`site-mobile-drawer__link${tab === item.id ? ' is-active' : ''}`}
                  onClick={() => openTab(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </nav>
            <button
              type="button"
              className="site-btn site-btn--primary site-mobile-drawer__play"
              onClick={() => {
                setMenuOpen(false);
                setGameOpen(true);
              }}
            >
              <SportsEsportsRounded fontSize="small" /> Play Sky Rush
            </button>
            <div className="site-mobile-drawer__socials">
              <a href={profile.links.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
                <LinkedInIcon fontSize="small" />
              </a>
              <a href={profile.links.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub">
                <GitHubIcon fontSize="small" />
              </a>
              <a href={`mailto:${profile.emails.primary}`} aria-label="Email">
                <EmailIcon fontSize="small" />
              </a>
            </div>
          </div>
        </div>
      ) : null}
      <SkyRushLauncher hideFab open={gameOpen} onOpenChange={setGameOpen} />
    </>
  );
}
