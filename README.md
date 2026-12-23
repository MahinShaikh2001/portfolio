# Mahin — Intelligence in Motion

Interactive portfolio for **Mohamad Mahin Shaikh**, Applied AI Engineer (Ahmedabad, India; open to
remote roles). The site presents five case studies, four additional ML contributions, ten archive-backed projects and components, two further project overviews, an evidence-linked skills
graph, browser-based AI/ML lab experiments, an architecture explorer, articles, and the conversational
"Ask Mahin" assistant. The assistant uses a Next.js server endpoint and Groq when configured, with local retrieval as a fallback.

## Stack

| Area | Choice |
| --- | --- |
| Framework | Next.js 16.5 (App Router, Turbopack, Cache Components, Partial Prefetching), React 19.3 |
| Language | TypeScript 5 (strict) |
| Styling | Tailwind CSS 4.3, ink-and-cobalt light and dark themes, locally bundled Manrope and JetBrains Mono |
| Motion | Live Canvas signal mesh, request checkpoint animation, scroll-driven reading progress and reduced-motion support |
| Runtime demo | Client-side trace of intent parsing, schema validation, authorization and execution against synthetic invoice data |
| Data viz | d3-force (laid out on the server), hand-written SVG |
| Content | Typed TS modules (`src/content/`) + MDX articles via `@next/mdx` |
| Tests | Vitest (unit), Playwright (e2e, responsive), axe-core (accessibility) |

## Getting started

Requirements: Node.js 20.9+ (developed on Node 24), npm.

Install dependencies on the first setup or when `package-lock.json` changes. Stop any running portfolio servers before reinstalling dependencies. On Windows, a running server can lock the Next.js compiler file and interrupt the install.

```powershell
npm.cmd ci --legacy-peer-deps
```

For everyday development in PowerShell:

```powershell
npm.cmd run dev -- --hostname 127.0.0.1 --port 3000
```

Open `http://127.0.0.1:3000`. If npm reports that `next` is unrecognized, stop the portfolio servers with Ctrl+C and rerun the install command. On macOS and Linux, use `npm` in place of `npm.cmd`.

To build and serve a production preview, stop any previous preview with Ctrl+C, then run:

```powershell
npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw "The portfolio build failed." }
npm.cmd start -- --hostname 127.0.0.1 --port 3228
```

Open `http://127.0.0.1:3228` for that build.
The build uses the fonts in `src/app/fonts/`, including their licenses.

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (Next + React Compiler hook rules) |
| `npm test` | Vitest unit tests (`tests/unit`) |
| `npm run test:e2e` | Playwright: functional, lab, axe (dark + light), responsive. Builds must exist; it starts `next start` on :3200 |
| `npm run lighthouse -- http://localhost:3200 / /skills` | Lighthouse 13.7 (mobile + desktop) against a running `next start` |

Playwright uses the locally installed Google Chrome (`channel: "chrome"`). To test a running dev
server instead: `BASE_URL=http://localhost:3000 npx playwright test`.

## Configuration

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | **Yes, for production** | Absolute origin (e.g. `https://example.com`) used for canonical URLs, Open Graph, JSON-LD, `sitemap.xml` and `robots.txt`. Defaults to `http://localhost:3000`. |
| `GROQ_API_KEY` | For AI answers | Server-only Groq API credential. Store in `.env.local` for development or the hosting provider's secret environment settings. |
| `GROQ_MODEL` | Optional | Defaults to `openai/gpt-oss-120b`; the assistant can fall back to `openai/gpt-oss-20b`. |

Restart the development server after adding the key. In Vercel, set the same variable for the deployment environment and redeploy. Never prefix the key with `NEXT_PUBLIC_` or commit it. Missing credentials, provider failures and rate limits produce clearly labeled local portfolio answers.

## Project structure

```
src/
  app/                 routes (home, about, experience, projects/[slug], skills, lab/[slug],
                       architecture, articles/[slug], education, contact, resume, privacy),
                       sitemap.ts, robots.ts, manifest.ts, OG/Twitter images
  components/
    home/              opening artwork, selected work, and an interactive request trace
    visuals/           project demos and ML plots
    lab/               ExperimentHost + 18 experiments (code-split, client-only)
    site/              header, footer, command palette, terminal, Ask Mahin, modal, JSON-LD
    arch/ projects/ skills/ ui/
  content/             profile, experience, projects, skills, lab, articles (+ MDX), knowledge base
  lib/                 retrieval (BM25/TF-IDF), ask, terminal parser, prefs, overlays, seo,
                       skill-graph, lab/* and ml/* (pure, unit-tested logic)
tests/unit             Vitest
tests/e2e              Playwright: site, lab, a11y, responsive
scripts/               screenshot + probe tooling for visual QA and performance
public/                redacted résumé PDF, résumé preview and shared visual assets
```

## Editing content

All copy lives in `src/content/`. Rules (see `CLAUDE.md` and `.claude/skills/add-project`):
every metric has a source note, skills link to the projects that evidence them, lab experiments
declare whether they are `computed`, `simulated` or `precomputed`, and draft articles are marked
and `noindex`. Ask Mahin indexes the same content, so answers update automatically.

## Privacy and confidentiality

- The downloadable résumé is the current owner-supplied PDF at
  `public/resume/Mohamad-Mahin-Shaikh-Resume.pdf`, with matching rendered previews. Other source
  documents are kept outside the app in `../private/source/` and are not under version control.
- Ask Mahin declines personal questions. AI requests send the question, recent conversation and public professional references to Groq; the portfolio does not persist chat history.
- Lab demos run entirely in the browser on synthetic data and connect to nothing.
  The voice experiment uses the browser's Web Speech API only when the visitor presses record;
  some browsers send that audio to their vendor's speech service, which the experiment states.
- No analytics, cookies or trackers. Theme/motion preferences live in `localStorage`.

Run the `privacy-check` skill (or follow `.claude/skills/privacy-check/SKILL.md`) before any release.

## Deployment

The portfolio uses Next.js static pages, Partial Prerendering shells and a server-side AI endpoint.
Use a Next.js-capable host to enable Ask Mahin.

**Vercel (simplest)**
1. Push the repo to a private GitHub repository.
2. Import it in Vercel; framework preset "Next.js"; no build settings to change.
3. Set `NEXT_PUBLIC_SITE_URL` to the final domain and `GROQ_API_KEY` for AI assistant answers in Production, then deploy.
4. Add the custom domain; check `/sitemap.xml`, `/robots.txt` and a link preview.

**Any Node host**
```bash
npm ci && NEXT_PUBLIC_SITE_URL=https://your-domain npm run build
PORT=3000 npm start          # behind a reverse proxy with HTTPS
```

Security headers (nosniff, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy`) are set
in `next.config.ts`. If the host adds a Content-Security-Policy, account for the inline theme
bootstrap script and style attributes used by the visual components.

## Further documentation

- `docs/VERIFICATION.md` — requirement-by-requirement verification report with measured results
- `docs/TOOLING.md` — tools, versions, licences and what was unavailable
- `docs/RESEARCH.md` — research findings that shaped implementation decisions
- `CLAUDE.md`, `.claude/skills/`, `.claude/agents/` — rules and helpers for AI-assisted maintenance
