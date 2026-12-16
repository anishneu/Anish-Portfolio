# Anish Kuila — Personal Portfolio

[![Live site](https://img.shields.io/badge/Live%20site-anishkuila.netlify.app-b794f6?style=for-the-badge&logo=netlify&logoColor=white)](https://anishkuila.netlify.app)

**🚀 Live version: [anishkuila.netlify.app](https://anishkuila.netlify.app)**

Personal portfolio for Anish Kuila, a software engineer working across full-stack and AI/ML. It's a single-page React app with live content, a few lightweight Three.js scenes, a working contact pipeline and a playable Unity game.

The frontend is one `SiteShell` that renders every tab (Home, About, Skills, Experience, Projects, Contact) from structured data instead of hard-coded markup. Content comes from the Express API at render time and falls back to `profileData.js` / `projectsData.js` if the API is down. Motion is Framer Motion throughout (nav, page transitions, counters, filters), and three small Three.js scenes built with `@react-three/fiber` add depth where they carry meaning:

- **Sidebar photo:** a ring of light orbiting the profile photo in 3D, with a pointer tilt.
- **Skills:** a map linking each skill to the project areas it was used in, with a panel listing the actual projects.
- **Experience:** a flight path through each role in order, steered by a mission stepper.

Every scene renders only while it is on screen, pauses in background tabs, respects "reduce motion", and falls back to plain HTML when WebGL is unavailable.

The backend is a small Express service: contact-form email through Resend with an SMTP fallback, public `/content` and `/resume` reads, and a TOTP + JWT owner desk for editing content without redeploying. It also serves a full Unity WebGL build (Agent Berk: Sky Rush) so visitors can play the game rather than read about it.

**Stack:** React 19 · Framer Motion · Three.js (@react-three/fiber) · Node.js / Express · Resend · Unity WebGL

**Author:** Anish Kuila


## Table of contents
- [What it does](#what-it-does)
- [Architecture](#architecture)
- [Features](#features)
- [Install](#install)
- [Quickstart](#quickstart)
- [Project structure](#project-structure)
- [API reference](#api-reference)
- [Unity WebGL integration](#unity-webgl-integration)
- [Contact](#contact)
- [Limitations](#limitations)

## What it does

```
Visitor ──▶ [SiteShell] ──▶ Home / About / Skills / Experience / Projects / Contact (tabbed nav)
                  │
                  ├──▶ GET /content   (live About, Skills, Experience, Projects, resume)
                  ├──▶ profileData.js / projectsData.js  (fallback if the API is down)
                  ├──▶ skillIcons.js + skillMatch.js   (skill badges, skill → project matching)
                  ├──▶ site/three/     (OrbitHalo, SkillGraph, FlightPath — lazy-loaded)
                  └──▶ SkyRushLauncher ──▶ embedded Unity WebGL build
                  │
                  ▼
        [Express API] ──▶ /email (Resend / SMTP)
                       ──▶ /content + /resume (public reads)
                       ──▶ /admin (TOTP + JWT CMS writes)
```

The public site loads About, Skills, Experience, Projects, and the resume from the Express API at render time (`GET /content`, `GET /resume`). If the API is down, it falls back to `profileData.js` / `projectsData.js`. Owner edits go through a hidden TOTP-gated admin desk and persist without a frontend redeploy (MongoDB when `MONGODB_URI` is set; otherwise files under `backend/data/`).

## Architecture

| Layer | Technology |
|---|---|
| Frontend | React 19, React Router, MUI icons, Framer Motion, three + @react-three/fiber |
| Site shell | `site/SiteShell.js` + `site/site.css` — tabbed nav, every panel, structured content rendering |
| 3D scenes | `site/three/` — `SceneCanvas` (shared visibility-aware canvas), `OrbitHalo`, `SkillGraph`, `FlightPath` |
| Backend | Express 5, CORS-restricted, dotenv + file-based secrets loader |
| Email | Resend API with SMTP fallback (Nodemailer) |
| Build tooling | Custom image optimization + favicon generation scripts run at build time |
| Hosting | Netlify (frontend), Render (backend) |

## Features

- Responsive dark UI with a cybernetic nav: animated active tab, live Boston clock, scroll-progress beam
- Home: hero, animated stats, "How I work", featured projects, a Talon Vault case study and a "Now" console
- Skills: 76 skill badges (`skillIconData.json` + `skillIcons.js`) grouped into lanes, plus a skill → project map
- Projects: 13 projects with category filters and a skill filter (count, "often paired with" skills)
- Experience: role cards plus a 3D flight path with a mission stepper (arrows, keyboard, clickable waypoints)
- Integrated Unity WebGL game (fully playable in-browser)
- Working contact form backed by a real email API (Resend + SMTP fallback)
- Owner-only CMS (Ctrl+Alt+L or `?owner=1`) with TOTP unlock, CRUD for site copy, and resume upload

## Install

Requires Node 18+.

```bash
git clone https://github.com/anishneu/Anish-Portfolio.git
cd Anish-Portfolio

# Backend
cd backend
npm install
cp .env.example .env   # RESEND_API_KEY or SMTP creds, CORS_ORIGINS

# Frontend
cd ../frontend
npm install
```

## Quickstart

```bash
# Backend
cd backend && npm start        # serves /health, /email, /content, /resume, /admin

# Frontend
cd frontend && npm start       # CRA dev server
```

Production build runs image optimization and favicon generation automatically as part of `npm run build`.

## Project structure

```
Anish-Portfolio/
├── backend/
│   └── src/
│       ├── server.js          Boot + secrets + listen
│       ├── createApp.js       Express app, CORS, routing
│       ├── loadSecrets.js      File-based secrets loader (prod-safe)
│       ├── auth/               TOTP + JWT session
│       ├── store/              Mongo or file content store
│       └── routes/             email, content, resume, admin
└── frontend/
    ├── public/games/sky_rush/  Unity WebGL build (Build, StreamingAssets, TemplateData)
    ├── src/
    │   ├── site/                 SiteShell.js, site.css, skillIcons.js, skillIconData.json, skillMatch.js
    │   │   └── three/              SceneCanvas, OrbitHalo, SkillGraph, FlightPath, palette
    │   ├── content/                ContentProvider (live API content + local fallback)
    │   ├── hooks/                  useRasterImageSrc
    │   ├── Components/             ProjectDetail, SkyRushLauncher, SkyRushPlayPage
    │   ├── profileData.js          Profile, experience, education, skill groups, nav tabs
    │   └── projectsData.js         13 showcased projects
    └── scripts/                 Image optimization, favicon generation
```

## API reference

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Liveness + email credential status |
| GET | `/email/status` | Which email provider is active/configured |
| POST | `/email/send` | Send a contact-form message (`fullName`, `senderEmail`, `message`) |
| GET | `/content` | Live profile, skills, experience, projects, resume metadata |
| GET | `/resume` | Latest uploaded resume PDF (404 if none) |
| POST | `/admin/otp` | Verify a 6-digit TOTP; issues a 15-minute JWT (rate-limited) |
| GET | `/admin/session` | Check the admin JWT/cookie |
| PUT | `/admin/:section` | Owner write for `about`, `skills`, `experience`, `projects` |
| POST/DELETE | `/admin/resume` | Replace or remove the uploaded resume |

Owner setup: `cd backend && npm run totp:setup`, add `TOTP_SECRET` and `JWT_SECRET` to `backend/.env` and Render secret files, then scan the otpauth URL in Google Authenticator. The lock control is hidden until `?owner=1` or Ctrl+Alt+L. All writes are checked server-side; the TOTP secret never ships to the frontend.

## Unity WebGL integration

The portfolio embeds a full Unity WebGL build (Agent Berk: Sky Rush) directly inside a React component, launched from the project showcase rather than linked out to an external page.

To add another Unity build:
1. Build the Unity project with the WebGL target.
2. Copy the generated build output into `frontend/public/games/<name>/`.
3. Point a launcher component (see `SkyRushLauncher.js`) at the build's `index.html`.

## Contact

- 💼 LinkedIn: [linkedin.com/in/anish-kuila](https://www.linkedin.com/in/anish-kuila/)
- 💻 GitHub: [github.com/anishneu](https://github.com/anishneu)
- 📧 Email: anishkuila006@gmail.com

## Limitations

- Frontend tests are unused (CRA default). Backend CMS auth/content is covered by `backend` `npm test`.
- CI builds the frontend and syntax-checks / tests the backend on `main` and `develop`.
- No rate limiting on `/email/send` — a known gap flagged for hardening.
- Without `MONGODB_URI`, admin edits live in `backend/data/` and reset when Render's disk is replaced.
- Engagement metrics (e.g., hero-section interaction rates) aren't currently instrumented; any such numbers would need real analytics wired up first.

---

### Author

**Anish Kuila** — Software Engineer · M.S. Software Engineering Systems, Northeastern University.
Full-stack developer building end-to-end products across web, cloud, and game development.
