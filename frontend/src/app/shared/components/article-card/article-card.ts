import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import { BlogPost } from '../../../models';

/**
 * A journal entry in list form.
 *
 * `DatePipe` formats the ISO date stored in the data ('2026-08-14') into
 * something readable ('14 August 2026') at render time. Storing the machine
 * format and formatting in the template keeps the data sortable and the
 * display localisable.
 */
@Component({
  selector: 'app-article-card',
  imports: [DatePipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card">
      <p class="t-meta">
        <time [attr.datetime]="post().publishedOn">
          {{ post().publishedOn | date: 'd MMMM yyyy' }}
        </time>
        <span class="card__sep" aria-hidden="true"></span>
        {{ post().category }}
      </p>

      <h3 class="card__title">{{ post().title }}</h3>

      <p class="card__body">{{ post().excerpt }}</p>

      <p class="card__foot">
        <a routerLink="/blog" class="rule-link">Read in the journal</a>
        <span class="t-meta">{{ post().readingMinutes }} min</span>
      </p>
    </article>
  `,
  styles: `
    .card { height: 100%; }

    .card__sep {
      display: inline-block;
      width: 1.25rem;
      height: 1px;
      background: currentColor;
      opacity: 0.4;
      margin-inline: 0.5rem;
      translate: 0 -0.28em;
    }

    .card__foot {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: var(--s-4);
      margin-block-start: auto;
      padding-block-start: var(--s-5);
    }
  `,
})
export class ArticleCard {
  readonly post = input.required<BlogPost>();
}
