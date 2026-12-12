# Pragyasheel — personal portfolio

A personal portfolio site for Pragyasheel: psychology, karate, attar, anime and
writing. The home page is a walk through a photoreal Japanese forest monastery
built with Three.js, and each stop on the walk opens a section of the site.

> **Live:** https://inferno086.github.io/pragyasheel-portfolio/ (GitHub Pages, updated on every push to `main`).

## Repository layout

```
.
├── frontend/                  Angular 22 single-page app (the whole site)
│   ├── src/app/pages/         One folder per route (home, about, sports, blog, …)
│   ├── src/app/data/          Site content as typed data files
│   ├── src/app/models/        TypeScript interfaces for that content
│   ├── src/app/shared/        Reusable components and directives
│   ├── src/app/services/      Content and SEO services
│   ├── public/img/            Photos of Pragyasheel
│   └── public/world/          3D forest assets (Poly Haven, CC0)
└── .github/workflows/         CI (build + test) and the GitHub Pages deploy
```

The site is entirely static: all content lives in `frontend/src/app/data/` as
TypeScript files, and the build is plain files served by GitHub Pages.

## Getting started

Requires Node.js 22 or newer.

```bash
cd frontend
npm ci              # install exact dependency versions
npm start           # dev server at http://localhost:4200
npm test -- --no-watch
npm run build       # production build in frontend/dist/portfolio/browser
```

## Branches

- `main` is the default branch and always holds the latest working code.
- Do new work on a short-lived branch (for example `feature/forest-sound`) and
  open a pull request into `main`. CI builds and tests every pull request.

## Credits

3D models, textures and the sky photo in `frontend/public/world/` come from
[Poly Haven](https://polyhaven.com) under the CC0 licence.
