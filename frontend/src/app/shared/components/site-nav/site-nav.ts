import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  OnDestroy,
  signal,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { PRIMARY_NAV, SITE_SECTIONS } from '../../../data/site.data';

/**
 * The persistent top bar, plus the index overlay behind it.
 *
 * There are nine sections and a top bar has room for about five, so the bar
 * carries the five most-visited routes and an "Index" control that opens the
 * complete map (SRS 17). The same overlay serves as the mobile menu, which
 * means there is one navigation surface to maintain rather than two.
 */
@Component({
  selector: 'app-site-nav',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './site-nav.html',
  styleUrl: './site-nav.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteNav implements OnDestroy {
  /** The five links shown directly in the bar. */
  readonly primaryNav = PRIMARY_NAV;

  /** All nine, listed in the overlay. */
  readonly allSections = SITE_SECTIONS;

  readonly indexOpen = signal(false);

  toggleIndex(): void {
    this.indexOpen.update((open) => !open);
    this.lockScroll(this.indexOpen());
  }

  closeIndex(): void {
    if (!this.indexOpen()) return;
    this.indexOpen.set(false);
    this.lockScroll(false);
  }

  /**
   * Escape closes the overlay. Bound at the document level because focus may
   * be anywhere inside it when the key is pressed.
   */
  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeIndex();
  }

  ngOnDestroy(): void {
    // Never leave the page unscrollable if this is torn down while open.
    this.lockScroll(false);
  }

  /**
   * Stops the page behind the overlay from scrolling. Without this, scrolling
   * inside the overlay drags the page underneath it on touch devices.
   */
  private lockScroll(locked: boolean): void {
    document.body.style.overflow = locked ? 'hidden' : '';
  }
}
