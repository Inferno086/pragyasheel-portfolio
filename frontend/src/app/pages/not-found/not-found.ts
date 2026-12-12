import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SITE_SECTIONS } from '../../data/site.data';

/**
 * 404.
 *
 * An empty screen is an invitation to act, so this one offers the whole site
 * map rather than apologising. Marked with 空 - emptiness - which is the one
 * place on the site where the joke and the meaning line up exactly.
 */
@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="band lost">
      <div class="shell">
        <p class="lost__glyph" aria-hidden="true">空</p>

        <h1 class="t-1 lost__title">There is nothing at this address.</h1>

        <p class="t-lead lost__body">
          Either the page moved or the link was wrong. Everything that does
          exist is listed below.
        </p>

        <ul class="lost__list">
          @for (section of sections; track section.route) {
            <li>
              <a [routerLink]="section.route" class="lost__link">
                <span class="lost__mark" aria-hidden="true">{{ section.glyph }}</span>
                {{ section.navLabel }}
              </a>
            </li>
          }
        </ul>

        <p class="lost__home">
          <a routerLink="/" class="rule-link">Back to the beginning</a>
        </p>
      </div>
    </section>
  `,
  styles: `
    .lost { padding-block: clamp(4rem, 10vw, 9rem); }

    .lost__glyph {
      font-family: var(--font-jp);
      font-size: clamp(3.5rem, 9vw, 6rem);
      line-height: 1;
      color: var(--washi-edge);
    }

    .lost__title {
      max-width: 18ch;
      margin-block: var(--s-6) var(--s-5);
    }

    .lost__body { max-width: 44ch; }

    .lost__list {
      display: flex;
      flex-wrap: wrap;
      gap: var(--s-3);
      margin-block-start: var(--s-8);
    }

    .lost__link {
      display: inline-flex;
      align-items: baseline;
      gap: var(--s-3);
      padding: var(--s-3) var(--s-5);
      border: var(--rule);
      font-family: var(--font-sans);
      font-size: var(--t-small);
      text-decoration: none;
      color: var(--sumi-soft);
      transition: border-color var(--dur) var(--ease), color var(--dur) var(--ease);
    }
    .lost__link:hover { border-color: var(--sumi); color: var(--sumi); }

    .lost__mark {
      font-family: var(--font-jp);
      color: var(--accent);
    }

    .lost__home { margin-block-start: var(--s-8); }
  `,
})
export class NotFound {
  readonly sections = SITE_SECTIONS;
}
