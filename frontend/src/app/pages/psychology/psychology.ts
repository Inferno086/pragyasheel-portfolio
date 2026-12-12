import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';

import { ContentService } from '../../services/content.service';
import { sectionFor } from '../../data/site.data';
import { PageIntro } from '../../shared/components/page-intro/page-intro';

/**
 * Psychology notes (SRS 12).
 *
 * The structure is the content. Each note lays out its question, what
 * prompted it, the current guess, and where that guess falls apart - and the
 * layout keeps those four things visibly separate, because collapsing them
 * into an essay is what turns a note into an opinion.
 */
@Component({
  selector: 'app-psychology',
  imports: [PageIntro],
  templateUrl: './psychology.html',
  styleUrl: './psychology.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Psychology {
  private readonly content = inject(ContentService);

  readonly notes = toSignal(this.content.getPsychologyNotes(), { requireSync: true });
  readonly mark = sectionFor('/psychology');
}
