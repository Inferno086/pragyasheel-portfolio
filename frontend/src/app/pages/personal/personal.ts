import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';

import { ContentService } from '../../services/content.service';
import { sectionFor } from '../../data/site.data';
import { Interest, InterestKind } from '../../models';
import { PageIntro } from '../../shared/components/page-intro/page-intro';

/** Interests collected under the heading they belong to. */
interface InterestGroup {
  readonly kind: InterestKind;
  readonly items: readonly Interest[];
}

/**
 * Personal (SRS 13).
 *
 * Anime sits in the same list as food and riding rather than above it. That
 * single layout decision is what keeps the site from reading as a fan page
 * (SRS 47) - the influence stays in the typography and the section marks, not
 * in cover art.
 */
@Component({
  selector: 'app-personal',
  imports: [PageIntro],
  templateUrl: './personal.html',
  styleUrl: './personal.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Personal {
  private readonly content = inject(ContentService);

  readonly interests = toSignal(this.content.getInterests(), { requireSync: true });
  readonly mark = sectionFor('/personal');

  /**
   * Groups the flat list by kind, preserving the order the kinds first appear
   * in the data rather than sorting them alphabetically.
   */
  readonly groups = computed<readonly InterestGroup[]>(() => {
    const byKind = new Map<InterestKind, Interest[]>();

    for (const interest of this.interests()) {
      const existing = byKind.get(interest.kind);
      if (existing) {
        existing.push(interest);
      } else {
        byKind.set(interest.kind, [interest]);
      }
    }

    return [...byKind].map(([kind, items]) => ({ kind, items }));
  });
}
