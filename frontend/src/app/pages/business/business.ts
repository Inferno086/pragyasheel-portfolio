import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';

import { ContentService } from '../../services/content.service';
import { sectionFor } from '../../data/site.data';
import { PageIntro } from '../../shared/components/page-intro/page-intro';

/** One labelled step of the argument, rendered in order. */
interface PitchStep {
  readonly label: string;
  readonly value: string;
}

/**
 * Business ideas, presented as pitches (SRS 11).
 *
 * The page works like a pitch session: choose an idea, then read the whole
 * argument in the order a founder actually makes it. Selection is held in a
 * signal rather than in the URL, because individual pitch routes belong to a
 * later phase (SRS 44).
 */
@Component({
  selector: 'app-business',
  imports: [PageIntro],
  templateUrl: './business.html',
  styleUrl: './business.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Business {
  private readonly content = inject(ContentService);

  readonly ideas = toSignal(this.content.getBusinessIdeas(), { requireSync: true });
  readonly mark = sectionFor('/business');

  /** Which idea is open. Starts on the featured one. */
  readonly selectedIndex = signal(0);

  readonly selected = computed(() => this.ideas()[this.selectedIndex()]);

  /**
   * The argument in order. Building the list here keeps the template to one
   * loop instead of eleven near-identical blocks, and means reordering the
   * pitch is a change in this array alone.
   */
  readonly steps = computed<readonly PitchStep[]>(() => {
    const idea = this.selected();
    if (!idea) return [];

    return [
      { label: 'The problem', value: idea.problem },
      { label: 'Who has it', value: idea.customer },
      { label: 'What he would build', value: idea.solution },
      { label: 'Why it matters', value: idea.whyItMatters },
      { label: 'Why now', value: idea.whyNow },
      { label: 'The market', value: idea.market },
      { label: 'How it makes money', value: idea.businessModel },
      { label: 'Who else is doing it', value: idea.competition },
      { label: 'Why him', value: idea.advantage },
      { label: 'How it grows', value: idea.growthStrategy },
      { label: 'Where it ends up', value: idea.vision },
    ];
  });

  constructor() {
    const featured = this.ideas().findIndex((idea) => idea.featured);
    if (featured > 0) {
      this.selectedIndex.set(featured);
    }
  }

  select(index: number): void {
    this.selectedIndex.set(index);
  }
}
