# Pragyasheel — frontend

Angular 22 frontend for the Pragyasheel portfolio. See the [root README](../README.md) for an overview.
Frontend-only for now, with mock data. No backend, by design.

## Running it

```bash
npm install
npm start          # http://localhost:4200
npm test -- --no-watch
npm run build      # output in dist/portfolio/browser
```

---

## Where things live

```
src/
  styles.css              The design system. Colours, type, spacing, shared
                          layout classes. Start here before changing anything
                          visual.
  index.html              Fonts and the social-sharing metadata.

  app/
    models/               TypeScript interfaces. What a BlogPost *is*.
    data/                 The actual content, as typed constants.
    services/             The seam between the UI and its data.
    shared/components/    Reusable pieces: nav, footer, cards, section mark.
    shared/directives/    reveal.directive.ts
    pages/                One folder per route.
```

**The rule that matters:** a page never imports a file from `data/`. It asks
`ContentService`. That is the whole reason the Spring Boot migration will be
cheap — read the comment at the top of `services/content.service.ts`.

---

## Editing the content

All the writing is in `src/app/data/`. Change a string there and the site
updates; no template needs touching.

Anything marked `[confirm]` is a guess that needs checking with Pragyasheel
before this goes public — real dates, the dojo, the university course, the
email address.

To add a journal entry, append an object to `BLOG_POSTS` in `blogs.data.ts`.
TypeScript will tell you if you miss a required field.

---

## The design system

Four ideas hold the visual language together.

**A Japanese monastery, taken literally.** Every colour is a surface you could
put a hand on: `--washi` is light through paper rather than sunlight,
`--washi-deep` is tatami straw, `--washi-edge` is raked gravel, `--sumi` is a
green-black ink, `--kuro` is the hall with the lamps out. `border-radius` is
`0` everywhere on purpose.

**Two accents, and the light picks which.** In daylight bands the accent is
`--moss`, the garden outside. In dark bands it becomes `--kin-lit`, altar gold
seen in shadow. Both are read through `var(--accent)`, and `.band--ink`
redefines that token — so a component never has to know which band it is
sitting in. If you add a colour, add it as a material, not as a hex value in a
component.

**The shoji lattice.** Tatami and ink bands carry a faint two-axis grid, masked
so it fades diagonally: light falling through a screen and running out before
it crosses the room. It is tuned to the edge of perception. If you can see it
as a grid rather than feel it as light, it is too strong.

**The section mark.** Every section is named by a kanji plus a plain-English
gloss (`<app-section-mark glyph="帯" gloss="the belt" />`) instead of the
all-caps label that usually sits above a heading. The kanji are loaded as a
19-glyph subset of Noto Serif JP, so they cost a few hundred bytes rather than
a full CJK font. **If you use a new kanji, add it to the `text=` parameter on
the second font link in `index.html`, or it will render as a blank box.**

**The belt spine.** The 2px rule down the left edge that fills as you scroll,
passing through the karate belt colours. It is the reading-progress indicator
and the site's central metaphor at once. Lives in
`shared/components/belt-spine/`.

### Motion

All of it lives in section 12 of `styles.css`, and all of it is switched off by
one `prefers-reduced-motion` block at the end of that section.

| Effect | Where |
|---|---|
| Hero blocks rise in sequence on load | `.rise` + `--rise-step` |
| The seal is pressed, then breathes | `.seal--live` — the only loop on the site |
| Section-mark rules draw across | `.draw` |
| Lists arrive staggered | `[appReveal]="$index"` → `--reveal-step` |
| Belt bars grow to their width | `.step__bar.draw` |
| Cards absorb a wash on hover | `.card::after` |
| Pages cross-fade | `withViewTransitions()` in `app.config.ts` |

Nothing loops except the seal's breath. Adding a second looping animation would
break that, so don't.

### Two traps to avoid

`.shell` centres itself with `margin-inline: auto`. Putting a `max-width` on
the *same element* therefore centres your text instead of keeping it on the
left axis. Put the measure on an inner element.

Vertical rhythm belongs to `.band` and nothing else. Adding section margins in
page CSS is how stylesheets start fighting each other.

---

## Accessibility

Treated as a requirement, not a pass at the end: semantic landmarks, one `h1`
per page, a skip link, visible focus rings, `aria-pressed` on the timeline
filters, `aria-invalid` and linked error messages on the contact form, and
`prefers-reduced-motion` respected globally.

If you add motion, guard it the way `reveal.directive.ts` does.

---

## What is deliberately not built yet

Per SRS §44 and §54, these are later phases and were left out on purpose:

- Individual routes for articles, pitches and notes. This is why the journal
  shows entries in full and the business page uses a tab panel — a grid of
  cards whose links go nowhere is worse than no cards.
- Any backend, auth, comments, or admin UI.
- A real contact endpoint. The form composes a `mailto:` link instead, so it
  is honest about what it does.

## Deploying

`.github/workflows/deploy.yml` at the repository root builds and publishes to
GitHub Pages on every push to `main`. Set **Settings → Pages → Source** to
**GitHub Actions** once, and read the comment at the top of that file if your
repository root is not the folder containing `Code/`.
