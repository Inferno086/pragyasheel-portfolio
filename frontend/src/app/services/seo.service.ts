import { Injectable, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';

/**
 * Keeps the page description and social-sharing tags in step with the route
 * (SRS 38).
 *
 * The page *title* is handled by the router itself: each route in
 * app.routes.ts declares a `title`, and Angular's built-in TitleStrategy
 * applies it. This service covers the tags the router does not manage.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly meta = inject(Meta);

  update(title: string, description: string): void {
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
  }
}
