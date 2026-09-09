import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';

import { ContentService } from '../../services/content.service';
import { sectionFor } from '../../data/site.data';
import { PageIntro } from '../../shared/components/page-intro/page-intro';
import { SectionMark } from '../../shared/components/section-mark/section-mark';

/**
 * About: the narrative version of him.
 *
 * Deliberately not a prose copy of the resume (SRS 15). This page carries the
 * story; /resume carries the facts.
 */
@Component({
  selector: 'app-about',
  imports: [RouterLink, PageIntro, SectionMark],
  templateUrl: './about.html',
  styleUrl: './about.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class About {
  private readonly content = inject(ContentService);

  readonly profile = toSignal(this.content.getProfile(), { requireSync: true });
  readonly karate = toSignal(this.content.getKarateProfile(), { requireSync: true });

  readonly mark = sectionFor('/about');
  readonly personalMark = sectionFor('/personal');
}
