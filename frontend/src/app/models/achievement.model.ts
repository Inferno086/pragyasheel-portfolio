/**
 * A single milestone on the timeline (SRS 8).
 *
 * Achievements from every part of his life share one shape so the timeline
 * can interleave a black belt, a degree and a first paying customer in one
 * continuous line - which is the whole point of the page.
 */
export interface Achievement {
  readonly id: number;
  readonly title: string;

  /** Displayed as written, e.g. '2019' or 'March 2024'. */
  readonly period: string;

  /**
   * Used only for ordering. Kept separate from `period` so the display text
   * stays human while sorting stays reliable.
   */
  readonly sortYear: number;

  readonly category: AchievementCategory;
  readonly description: string;

  /** Optional short note giving the milestone weight or context. */
  readonly note?: string;

  /** Marks the few entries that should stand out on the timeline. */
  readonly pivotal: boolean;
}

export type AchievementCategory =
  | 'Education'
  | 'Karate'
  | 'Sport'
  | 'Work'
  | 'Business'
  | 'Speaking'
  | 'Award';
