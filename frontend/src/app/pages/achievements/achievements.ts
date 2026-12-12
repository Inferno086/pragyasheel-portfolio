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
import { AchievementCategory } from '../../models';
import { PageIntro } from '../../shared/components/page-intro/page-intro';
import { RevealDirective } from '../../shared/directives/reveal.directive';

/** The filter control includes an 'All' option alongside the real categories. */
type Filter = AchievementCategory | 'All';

/**
 * The timeline (SRS 8).
 *
 * One continuous line from the first day at the dojo to now, with every part
 * of his life on the same axis. Filtering is done with signals: `filter` holds
 * the current choice, `visible` is a computed signal that recalculates itself
 * whenever that choice changes, and the template re-renders automatically.
 */
@Component({
  selector: 'app-achievements',
  imports: [PageIntro, RevealDirective],
  templateUrl: './achievements.html',
  styleUrl: './achievements.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Achievements {
  private readonly content = inject(ContentService);

  readonly mark = sectionFor('/achievements');

  readonly achievements = toSignal(this.content.getAchievements(), {
    requireSync: true,
  });

  readonly filter = signal<Filter>('All');

  /** 'All' plus each category that actually has entries, in timeline order. */
  readonly filters = computed<readonly Filter[]>(() => {
    const used = new Set(this.achievements().map((a) => a.category));
    return ['All', ...used];
  });

  readonly visible = computed(() => {
    const current = this.filter();
    if (current === 'All') return this.achievements();
    return this.achievements().filter((a) => a.category === current);
  });

  readonly spanLabel = computed(() => {
    const all = this.achievements();
    if (all.length === 0) return '';
    return `${all[0].sortYear} to ${all[all.length - 1].sortYear}`;
  });

  select(filter: Filter): void {
    this.filter.set(filter);
  }
}
