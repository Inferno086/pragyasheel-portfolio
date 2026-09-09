import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';

import { ContentService } from '../../services/content.service';
import { sectionFor } from '../../data/site.data';
import { PageIntro } from '../../shared/components/page-intro/page-intro';

/**
 * The journal (SRS 10).
 *
 * Entries are shown in full rather than as cards linking to detail pages.
 * Individual article routes are listed as a future feature (SRS 44), and a
 * grid of cards whose links go nowhere would be worse than no cards at all.
 * When those routes arrive, this page becomes the list and the content moves.
 */
@Component({
  selector: 'app-blog',
  imports: [DatePipe, PageIntro],
  templateUrl: './blog.html',
  styleUrl: './blog.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Blog {
  private readonly content = inject(ContentService);

  readonly posts = toSignal(this.content.getBlogPosts(), { requireSync: true });
  readonly mark = sectionFor('/blog');
}
