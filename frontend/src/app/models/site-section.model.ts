/**
 * A section of the site.
 *
 * The homepage is structured as a kata - a fixed sequence of movements - and
 * this type describes one movement. Each section owns a kanji "mark" that
 * names it, which is the site's structural device in place of a generic
 * label above every heading.
 */
export interface SiteSection {
  /** Route this section links to, e.g. '/sports'. */
  readonly route: string;

  /** Short label used in navigation. */
  readonly navLabel: string;

  /** The kanji that marks the section, e.g. '帯'. */
  readonly glyph: string;

  /**
   * Plain-English gloss of the glyph, shown beside it. Written in sentence
   * case so it reads as a caption rather than a shouted label.
   */
  readonly gloss: string;

  /** One line describing the section, used on the homepage. */
  readonly summary: string;

  /** True for the handful of routes that appear in the top navigation. */
  readonly inPrimaryNav: boolean;
}

/**
 * Belt colours, used by the scroll spine and the karate page.
 * Ordered from beginner to black, which is the order they are awarded.
 */
export type BeltColour =
  | 'white'
  | 'yellow'
  | 'orange'
  | 'green'
  | 'blue'
  | 'brown'
  | 'black';
