import { ChangeDetectionStrategy, Component } from '@angular/core';

import { SCENE, VIEW_H, VIEW_W } from './scene';

/**
 * What you see through the window on the landing page: a wood on a morning
 * early enough that the dew is still on it.
 *
 * The component itself is almost nothing. All the geometry is generated once
 * in `scene.ts` and all the motion lives in the stylesheet; this exists only
 * to hand one to the other. Because `SCENE` is a module constant and change
 * detection is OnPush, the whole thing renders once and is never diffed
 * again.
 *
 * It is drawn rather than photographed for three reasons: a photograph of a
 * forest cannot move in the wind, it cannot be recoloured to sit inside this
 * site's palette, and it would cost more to download than the entire rest of
 * the page.
 */
@Component({
  selector: 'app-forest-window',
  templateUrl: './forest-window.html',
  styleUrl: './forest-window.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForestWindow {
  protected readonly scene = SCENE;

  protected readonly w = VIEW_W;
  protected readonly h = VIEW_H;
  protected readonly viewBox = `0 0 ${VIEW_W} ${VIEW_H}`;
}
