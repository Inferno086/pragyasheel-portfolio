/**
 * The person. One Profile exists for the whole site; in the future backend
 * this maps to a single row that the admin edits (SRS 27).
 */
export interface Profile {
  readonly id: number;
  readonly name: string;

  /** Where he is, in plain words. */
  readonly location: string;

  /**
   * The hero sentence. Deliberately specific rather than a job title -
   * it should be a line that could not describe anyone else.
   */
  readonly headline: string;

  /** Two or three sentences under the headline. */
  readonly introduction: string;

  /** Longer narrative used on the About page. Each string is a paragraph. */
  readonly story: readonly string[];

  /** Path to the main portrait, relative to the site root. */
  readonly portraitImage: string;
  readonly portraitAlt: string;

  readonly email: string;
  readonly socials: readonly SocialLink[];

  /**
   * Self-described traits. These come from a whiteboard he wrote himself,
   * which is why they are blunt single words rather than marketing copy.
   */
  readonly traits: readonly string[];
}

export interface SocialLink {
  readonly id: number;
  readonly label: string;
  readonly url: string;

  /** Shown next to the link, e.g. the handle or a short note. */
  readonly detail: string;
}
