import { ChangeDetectionStrategy, Component } from '@angular/core';

import { ForestWorldComponent } from './forest-world/forest-world';

/**
 * The homepage: the forest walk, and nothing else. Every page of the site is
 * a stop on the path, so the walk is the way in.
 */
@Component({
  selector: 'app-home',
  imports: [ForestWorldComponent],
  templateUrl: './home.html',
  styleUrl: './home.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  /** The walk needs WebGL 2. */
  readonly worldEnabled = canWalk();
}

function canWalk(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}
