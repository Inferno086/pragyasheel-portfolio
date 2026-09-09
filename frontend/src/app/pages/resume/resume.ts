import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';

import { ContentService } from '../../services/content.service';
import { sectionFor } from '../../data/site.data';
import { PageIntro } from '../../shared/components/page-intro/page-intro';

/**
 * The resume (SRS 14).
 *
 * The facts, in the order a recruiter expects them. Everything narrative lives
 * on /about instead, so neither page repeats the other.
 *
 * The PDF download only appears once `pdfUrl` is set in resume.data.ts. A
 * download button that leads nowhere is worse than no button.
 */
@Component({
  selector: 'app-resume',
  imports: [PageIntro],
  templateUrl: './resume.html',
  styleUrl: './resume.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Resume {
  private readonly content = inject(ContentService);

  readonly resume = toSignal(this.content.getResume(), { requireSync: true });
  readonly profile = toSignal(this.content.getProfile(), { requireSync: true });
  readonly mark = sectionFor('/resume');

  readonly hasPdf = computed(() => this.resume().pdfUrl.length > 0);
}
