import { BeltColour } from './site-section.model';

/**
 * The karate page's data (SRS 9).
 *
 * Karate is treated as its own domain rather than a category of achievement,
 * because the site uses the belt progression as a visual system throughout.
 */
export interface KarateProfile {
  readonly style: string;
  readonly currentRank: string;
  readonly yearsTraining: number;
  readonly dojo: string;

  /** Opening paragraphs for the page. */
  readonly opening: readonly string[];

  /** What the practice actually taught him, in his own framing. */
  readonly lessons: readonly KarateLesson[];

  readonly milestones: readonly KarateMilestone[];

  readonly gallery: readonly KaratePhoto[];
}

export interface KarateMilestone {
  readonly id: number;
  readonly belt: BeltColour;
  readonly rank: string;
  readonly period: string;
  readonly description: string;
}

export interface KarateLesson {
  readonly id: number;

  /** The Japanese term, where one genuinely applies. */
  readonly term: string;
  readonly reading: string;
  readonly meaning: string;

  /** How it shows up outside the dojo. */
  readonly application: string;
}

export interface KaratePhoto {
  readonly src: string;
  readonly alt: string;
  readonly caption: string;
}
