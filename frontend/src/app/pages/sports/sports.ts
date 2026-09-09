import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';

import { ContentService } from '../../services/content.service';
import { sectionFor } from '../../data/site.data';
import { PageIntro } from '../../shared/components/page-intro/page-intro';
import { SectionMark } from '../../shared/components/section-mark/section-mark';
import { RevealDirective } from '../../shared/directives/reveal.directive';

/**
 * Karate (SRS 9).
 *
 * The page leans on progression and repetition rather than on martial-arts
 * imagery. The belt ladder is the centrepiece; the Japanese terms are included
 * because they name ideas English needs a sentence for, and each is paired
 * with where it shows up outside the dojo.
 */
@Component({
  selector: 'app-sports',
  imports: [PageIntro, SectionMark, RevealDirective],
  templateUrl: './sports.html',
  styleUrl: './sports.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Sports {
  private readonly content = inject(ContentService);

  readonly karate = toSignal(this.content.getKarateProfile(), { requireSync: true });
  readonly mark = sectionFor('/sports');
}
