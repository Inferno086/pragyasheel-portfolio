import {
  Directive,
  ElementRef,
  OnDestroy,
  OnInit,
  inject,
  input,
} from '@angular/core';

/**
 * Fades an element in the first time it scrolls into view.
 *
 * Used sparingly and on purpose. Applying this to every section is the thing
 * that makes a page feel machine-generated, so it is reserved for the few
 * places where the eye should be led (SRS 19).
 *
 * A directive is a class that attaches behaviour to an existing element,
 * rather than rendering markup of its own. Usage:
 *
 *     <section appReveal>...</section>
 *
 * IntersectionObserver is a browser API that reports when an element enters
 * the viewport, without the cost of listening to every scroll event.
 */
@Directive({
  selector: '[appReveal]',
  host: { class: 'reveal' },
})
export class RevealDirective implements OnInit, OnDestroy {
  private readonly host = inject(ElementRef<HTMLElement>);
  private observer?: IntersectionObserver;

  /**
   * Position of this element within a list, used to stagger a group so the
   * items arrive one after another instead of together.
   *
   *     <li [appReveal]="$index">
   *
   * Written to a CSS custom property rather than to an inline delay, so the
   * timing itself stays in the stylesheet where the rest of the motion lives.
   */
  readonly appReveal = input<number | ''>('');

  ngOnInit(): void {
    const element = this.host.nativeElement as HTMLElement;

    const step = this.appReveal();
    if (typeof step === 'number' && step > 0) {
      // Capped so a long list does not leave the last item waiting seconds.
      element.style.setProperty('--reveal-step', String(Math.min(step, 8)));
    }

    // Anyone who has asked their system to reduce motion sees the content
    // immediately, with no observer created at all.
    //
    // Both APIs are feature-detected rather than assumed. Test environments
    // and non-browser renderers provide a `window` without `matchMedia`, and
    // calling it blindly throws during the first render.
    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || typeof IntersectionObserver !== 'function') {
      element.classList.add('is-visible');
      return;
    }

    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            // One-way transition: once revealed, stop watching.
            this.observer?.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
    );

    this.observer.observe(element);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
