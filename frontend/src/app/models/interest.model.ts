/**
 * Something he cares about outside work (SRS 13).
 *
 * Anime and Japanese culture sit here alongside food, riding and reading -
 * deliberately not given their own page, so the site never tips into looking
 * like a fan page (SRS 47).
 */
export interface Interest {
  readonly id: number;
  readonly name: string;
  readonly kind: InterestKind;

  /** Why this one, specifically. One or two sentences. */
  readonly note: string;

  /**
   * Named things within the interest - series, films, dishes, roads.
   * Rendered as a quiet list rather than cover art.
   */
  readonly picks: readonly string[];
}

export type InterestKind =
  | 'Anime'
  | 'Film'
  | 'Reading'
  | 'Food'
  | 'Riding'
  | 'Practice';
