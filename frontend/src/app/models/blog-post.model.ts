/**
 * A journal entry (SRS 10).
 *
 * The field list intentionally mirrors the future `blog_post` table so the
 * migration to the API is a change of data source, not of shape.
 */
export interface BlogPost {
  readonly id: number;
  readonly title: string;

  /** URL-safe identifier, e.g. 'the-attar-on-the-footpath'. */
  readonly slug: string;

  readonly excerpt: string;

  /** Full body. Each string is one paragraph; kept simple on purpose. */
  readonly content: readonly string[];

  readonly coverImage?: string;
  readonly coverAlt?: string;

  /** ISO date, e.g. '2026-08-14'. Formatted for display in the template. */
  readonly publishedOn: string;

  readonly category: BlogCategory;
  readonly tags: readonly string[];
  readonly readingMinutes: number;

  /** At most one post should be featured at a time. */
  readonly featured: boolean;
}

export type BlogCategory =
  | 'Journal'
  | 'Travel'
  | 'Training'
  | 'Reading'
  | 'Work';
