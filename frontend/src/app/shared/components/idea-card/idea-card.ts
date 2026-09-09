import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { BusinessIdea } from '../../../models';

/**
 * A business idea in list form.
 *
 * Leads with the problem rather than the product name, because that is the
 * order the pitch itself is argued in (SRS 11). The stage badge is the one
 * piece of chrome here, and it earns its place: "Running" means he has
 * actually sold something, which is the difference between this and a
 * notebook full of ideas.
 */
@Component({
  selector: 'app-idea-card',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card idea">
      <p class="idea__stage" [class.idea__stage--running]="idea().stage === 'Running'">
        {{ idea().stage }}
      </p>

      <h3 class="card__title">{{ idea().title }}</h3>

      <p class="idea__problem">{{ idea().problem }}</p>

      <p class="idea__foot">
        <a routerLink="/business" class="rule-link">See the pitch</a>
      </p>
    </article>
  `,
  styles: `
    .idea { height: 100%; }

    .idea__stage {
      font-family: var(--font-sans);
      font-size: var(--t-micro);
      font-weight: 500;
      color: var(--sumi-faint);
    }

    /* The only idea he has actually sold gets the seal. */
    .idea__stage--running { color: var(--accent); }

    .idea__problem {
      font-size: var(--t-small);
      line-height: 1.66;
      color: var(--sumi-soft);
      /* Long problem statements are trimmed rather than allowed to unbalance
         the row; the full text lives on the business page. */
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 5;
      line-clamp: 5;
      overflow: hidden;
    }

    .idea__foot {
      margin-block-start: auto;
      padding-block-start: var(--s-5);
    }
  `,
})
export class IdeaCard {
  readonly idea = input.required<BusinessIdea>();
}
