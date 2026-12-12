/**
 * A psychology note (SRS 12).
 *
 * Not an essay and not a blog post. Each note is a small piece of reasoning
 * that runs question -> observation -> hypothesis -> where it breaks. The
 * page renders those stages as visible structure, because the structure is
 * the interesting part.
 */
export interface PsychologyNote {
  readonly id: number;
  readonly slug: string;

  /** The note is titled by its question. */
  readonly question: string;

  /** What he noticed that prompted the question. */
  readonly observation: string;

  /** His current best guess. Explicitly a guess. */
  readonly hypothesis: string;

  /** Concrete instances, kept short. */
  readonly examples: readonly string[];

  /**
   * Where the hypothesis fails or what would disprove it. Required, not
   * optional - a note without this is just an opinion.
   */
  readonly openQuestion: string;

  /** Reading that informed the note, if any. */
  readonly references: readonly string[];

  /** How settled he is on it. Drives the visual weight of the note. */
  readonly confidence: NoteConfidence;

  readonly recordedOn: string;
}

export type NoteConfidence = 'Loose hunch' | 'Working theory' | 'Fairly sure';
