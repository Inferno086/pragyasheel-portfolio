import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';

/**
 * ============================================================================
 * THE BELT SPINE
 * ============================================================================
 * The one loud idea on an otherwise quiet site.
 *
 * A 2px rule down the left edge that fills as the page is read, passing
 * through the karate belt order: white, yellow, orange, green, blue, brown,
 * black. It is a reading-progress indicator and the site's central visual
 * metaphor at the same time - progression through repetition (SRS 18).
 *
 * It is decorative, so it is hidden from assistive technology entirely.
 *
 * Performance note: scroll events fire far more often than the screen
 * repaints. Rather than doing work on every event, each one just requests a
 * single animation frame, so at most one calculation happens per frame.
 * ============================================================================
 */
@Component({
  selector: 'app-belt-spine',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="spine" aria-hidden="true">
      <div class="spine__fill" [style.transform]="'scaleY(' + progress() + ')'"></div>
    </div>
  `,
  styles: `
    .spine {
      position: fixed;
      inset-block: 0;
      inset-inline-start: 0;
      width: var(--spine-w);
      background: var(--washi-edge);
      z-index: 60;
      pointer-events: none;
    }

    .spine__fill {
      width: 100%;
      height: 100%;
      transform-origin: top;
      transform: scaleY(0);
      background: linear-gradient(
        to bottom,
        var(--belt-1) 0%,
        var(--belt-2) 16%,
        var(--belt-3) 32%,
        var(--belt-4) 48%,
        var(--belt-5) 64%,
        var(--belt-6) 82%,
        var(--belt-7) 100%
      );
      /* Short, so the fill tracks the scroll rather than lagging behind it. */
      transition: transform 90ms linear;
    }

    @media (prefers-reduced-motion: reduce) {
      .spine__fill { transition: none; }
    }
  `,
})
export class BeltSpine implements OnInit, OnDestroy {
  /** Fraction of the page scrolled, 0 to 1. */
  readonly progress = signal(0);

  private frameId = 0;

  private readonly onScroll = (): void => {
    if (this.frameId) return;

    this.frameId = requestAnimationFrame(() => {
      this.frameId = 0;
      this.measure();
    });
  };

  ngOnInit(): void {
    window.addEventListener('scroll', this.onScroll, { passive: true });
    window.addEventListener('resize', this.onScroll, { passive: true });
    this.measure();
  }

  ngOnDestroy(): void {
    window.removeEventListener('scroll', this.onScroll);
    window.removeEventListener('resize', this.onScroll);
    if (this.frameId) cancelAnimationFrame(this.frameId);
  }

  private measure(): void {
    const doc = document.documentElement;
    const scrollable = doc.scrollHeight - window.innerHeight;

    // A page shorter than the viewport has nothing to progress through.
    if (scrollable <= 0) {
      this.progress.set(0);
      return;
    }

    const ratio = window.scrollY / scrollable;
    this.progress.set(Math.min(1, Math.max(0, ratio)));
  }
}
