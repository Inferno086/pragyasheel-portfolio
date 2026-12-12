import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { RevealDirective } from '../../directives/reveal.directive';

/**
 * The site's section heading device: a kanji, its plain-English gloss, and a
 * rule that runs out to the edge of the column.
 *
 * This deliberately replaces the tracked-out capitals that usually sit above
 * a heading. The glyph names the section; the gloss makes it readable to
 * someone who does not read Japanese.
 *
 * `input()` is the modern way to declare a component input. Marking one
 * `.required` means the compiler rejects any usage that omits it.
 */
@Component({
  selector: 'app-section-mark',
  imports: [RevealDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="mark">
      <!--
        aria-hidden because a screen reader announcing a lone kanji adds
        nothing; the gloss beside it carries the meaning.
      -->
      <span class="mark__glyph" aria-hidden="true">{{ glyph() }}</span>
      <span class="mark__name">{{ gloss() }}</span>
      <!-- Draws itself across the column when the section scrolls in, the
           way a brush stroke lands. Timing lives in the .draw rule. -->
      <span class="mark__rule draw" appReveal aria-hidden="true"></span>
    </p>
  `,
  styles: `
    :host {
      display: block;
    }

    /* The rule is its own reveal target, so it must not also fade. */
    .mark__rule.reveal { opacity: 1; translate: none; }
  `,
})
export class SectionMark {
  /** The kanji, e.g. '帯'. */
  readonly glyph = input.required<string>();

  /** What it means, in sentence case, e.g. 'the belt'. */
  readonly gloss = input.required<string>();
}
