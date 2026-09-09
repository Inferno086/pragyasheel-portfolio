import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { SectionMark } from '../section-mark/section-mark';

/**
 * The opening block of every inner page: section mark, title, and a standfirst.
 *
 * Having one component own this is what stops the nine pages from drifting
 * into nine slightly different headers (SRS 49).
 *
 * `<ng-content>` projects whatever the parent puts inside the tag, so a page
 * can append buttons or figures below the standfirst without this component
 * needing to know about them.
 */
@Component({
  selector: 'app-page-intro',
  imports: [SectionMark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="band band--tight intro">
      <div class="shell">
        <app-section-mark [glyph]="glyph()" [gloss]="gloss()" />

        <h1 class="t-hero intro__title">{{ title() }}</h1>

        @if (standfirst()) {
          <p class="t-lead intro__standfirst">{{ standfirst() }}</p>
        }

        <ng-content />
      </div>
    </header>
  `,
  styles: `
    .intro {
      padding-block-start: clamp(2.5rem, 5vw, 4.5rem);
    }

    .intro__title {
      max-width: 18ch;
      margin-block-start: var(--s-4);
    }

    .intro__standfirst {
      max-width: 52ch;
      margin-block-start: var(--s-5);
    }
  `,
})
export class PageIntro {
  readonly glyph = input.required<string>();
  readonly gloss = input.required<string>();
  readonly title = input.required<string>();
  readonly standfirst = input<string>('');
}
