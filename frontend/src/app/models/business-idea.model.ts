/**
 * A business idea, structured as a pitch rather than an article (SRS 11).
 *
 * The field order follows the order a founder actually argues a case:
 * the problem first, the vision last. Templates can therefore render the
 * whole pitch by walking these fields in order.
 */
export interface BusinessIdea {
  readonly id: number;
  readonly title: string;
  readonly slug: string;

  /** One line, the way it would be said out loud in a room. */
  readonly summary: string;

  readonly stage: IdeaStage;

  /** Only ideas that exist outside a notebook have a photograph. */
  readonly coverImage?: string;
  readonly coverAlt?: string;

  readonly problem: string;
  readonly customer: string;
  readonly solution: string;
  readonly whyItMatters: string;
  readonly whyNow: string;
  readonly market: string;
  readonly businessModel: string;
  readonly competition: string;
  readonly advantage: string;
  readonly growthStrategy: string;
  readonly risks: readonly string[];
  readonly vision: string;

  /**
   * Numbers he is willing to put on the board. Kept as free-form label/value
   * pairs because early ideas rarely have the same metrics.
   */
  readonly figures: readonly IdeaFigure[];

  readonly featured: boolean;
}

/**
 * How real the idea is. 'Running' is reserved for things he has actually
 * sold - which matters, because one of them is.
 */
export type IdeaStage = 'Notebook' | 'Tested' | 'Running';

export interface IdeaFigure {
  readonly label: string;
  readonly value: string;
}
