import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SITE_SECTIONS } from '../../../data/site.data';
import { PROFILE } from '../../../data/profile.data';

/**
 * Site footer. Carries the complete section list, so every route is reachable
 * from the bottom of any page without opening the index.
 */
@Component({
  selector: 'app-site-footer',
  imports: [RouterLink],
  templateUrl: './site-footer.html',
  styleUrl: './site-footer.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteFooter {
  readonly sections = SITE_SECTIONS;
  readonly profile = PROFILE;
  readonly year = new Date().getFullYear();
}
