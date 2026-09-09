import { SiteSection } from '../models';

/**
 * The kata.
 *
 * A kata is a fixed sequence of movements, practised in order until it is
 * known without thinking. The site is laid out as one: these sections appear
 * in this order on the homepage, and each carries a kanji that names it.
 *
 * Only five sections sit in the top navigation. The rest are reachable from
 * the index overlay and the footer, which keeps the bar uncrowded (SRS 17)
 * while the homepage stays the real map (SRS 5).
 */
export const SITE_SECTIONS: readonly SiteSection[] = [
  {
    route: '/about',
    navLabel: 'About',
    glyph: '人',
    gloss: 'the person',
    summary:
      'Where he grew up, what he trains for, and the argument he keeps having with himself about what to build.',
    inPrimaryNav: true,
  },
  {
    route: '/achievements',
    navLabel: 'Timeline',
    glyph: '道',
    gloss: 'the path',
    summary:
      'Every milestone on one line: belts, degrees, first customers. Read top to bottom, it is a single story.',
    inPrimaryNav: false,
  },
  {
    route: '/sports',
    navLabel: 'Karate',
    glyph: '帯',
    gloss: 'the belt',
    summary:
      'Fifteen years of the same movements, and what that does to a person who also wants to start companies.',
    inPrimaryNav: true,
  },
  {
    route: '/blog',
    navLabel: 'Journal',
    glyph: '記',
    gloss: 'the record',
    summary:
      'Months written down as they happened. Roads, meals, training, and the occasional bad decision.',
    inPrimaryNav: true,
  },
  {
    route: '/business',
    navLabel: 'Ideas',
    glyph: '策',
    gloss: 'the plan',
    summary:
      'Ideas argued the way they would be argued in a room: problem first, risks stated, vision last.',
    inPrimaryNav: true,
  },
  {
    route: '/psychology',
    navLabel: 'Notes',
    glyph: '観',
    gloss: 'observation',
    summary:
      'Questions about why people behave the way they do, with the hypothesis and the hole in it written side by side.',
    inPrimaryNav: true,
  },
  {
    route: '/personal',
    navLabel: 'Personal',
    glyph: '好',
    gloss: 'what he likes',
    summary:
      'Anime, film, food, and long night rides. The part of the site with the least to prove.',
    inPrimaryNav: false,
  },
  {
    route: '/resume',
    navLabel: 'Resume',
    glyph: '履',
    gloss: 'the record of service',
    summary:
      'The same person, stated in the order a recruiter expects to find it.',
    inPrimaryNav: false,
  },
  {
    route: '/contact',
    navLabel: 'Contact',
    glyph: '縁',
    gloss: 'connection',
    summary:
      'He answers. Especially if you disagree with something on this site.',
    inPrimaryNav: false,
  },
];

/** The five that appear in the top bar. */
export const PRIMARY_NAV: readonly SiteSection[] = SITE_SECTIONS.filter(
  (section) => section.inPrimaryNav,
);

/**
 * Looks up a section by its route, so a page can render its own kanji mark
 * without repeating the glyph and gloss in the template.
 *
 * Throws rather than returning undefined: a missing route here is a typo in
 * our own code, and failing loudly at startup beats a silently blank heading.
 */
export function sectionFor(route: string): SiteSection {
  const section = SITE_SECTIONS.find((candidate) => candidate.route === route);

  if (!section) {
    throw new Error(`No site section registered for route "${route}".`);
  }

  return section;
}
