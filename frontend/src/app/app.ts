import { Component, inject, signal } from '@angular/core';
import {
  ActivatedRoute,
  NavigationEnd,
  Router,
  RouterOutlet,
} from '@angular/router';
import { filter, map } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { BeltSpine } from './shared/components/belt-spine/belt-spine';
import { SiteNav } from './shared/components/site-nav/site-nav';
import { SiteFooter } from './shared/components/site-footer/site-footer';
import { SeoService } from './services/seo.service';

/**
 * The application shell.
 *
 * Holds the things that appear on every page: the belt spine, the navigation,
 * the outlet the router renders pages into, and the footer. The forest
 * homepage is the exception: it is shown alone, without any of them.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, BeltSpine, SiteNav, SiteFooter],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly seo = inject(SeoService);

  /** True on the homepage, where the forest walk fills the whole screen. */
  readonly onForest = signal(true);

  constructor() {
    /**
     * After every completed navigation, walk down to the route that actually
     * rendered and copy its description into the page metadata.
     *
     * `takeUntilDestroyed` unsubscribes when this component is destroyed,
     * which prevents the subscription outliving the app.
     */
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        map((event) => {
          this.onForest.set(event.urlAfterRedirects.split(/[?#]/)[0] === '/');
          let route = this.activatedRoute;
          while (route.firstChild) route = route.firstChild;
          return route.snapshot;
        }),
        takeUntilDestroyed(),
      )
      .subscribe((snapshot) => {
        const title = (snapshot.title as string | undefined) ?? 'Pragyasheel';
        const description = (snapshot.data['description'] as string) ?? '';
        this.seo.update(title, description);
      });
  }
}
