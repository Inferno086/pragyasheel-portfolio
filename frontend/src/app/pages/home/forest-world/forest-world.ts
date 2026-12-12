import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  NgZone,
  afterNextRender,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { sectionFor } from '../../../data/site.data';
import { SiteSection } from '../../../models';
import { ForestWorld, ScreenAnchor, StopAnchor } from './world';

/** One stop on the walk: where it stands, and what its label says. */
interface Stop extends StopAnchor {
  section: SiteSection;
  /** One line, written for the moment you reach it. */
  line: string;
}

/**
 * The walk.
 *
 * A tall section with the 3D forest pinned inside it: scrolling down the
 * section walks the camera up the path. Each page of the site is a stop on
 * the way, marked by a carved stone; as you approach one, its label rises
 * beside the stone and links into the full page.
 *
 * The 3D engine lives in world.ts and is loaded lazily (this component sits
 * inside a @defer block), so visitors who never see the walk never download
 * Three.js.
 */
@Component({
  selector: 'app-forest-world',
  imports: [RouterLink],
  templateUrl: './forest-world.html',
  styleUrl: './forest-world.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForestWorldComponent {
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);

  private readonly host = viewChild.required<ElementRef<HTMLElement>>('walk');
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly intro = viewChild.required<ElementRef<HTMLElement>>('intro');
  private readonly labels = viewChildren<ElementRef<HTMLElement>>('label');

  readonly loaded = signal(0);
  readonly ready = signal(false);

  readonly stops: readonly Stop[] = [
    {
      id: 'timeline', z: -16, side: 1, glyph: '道', section: sectionFor('/achievements'),
      line: 'Every milestone, cut into stone along the way.',
    },
    {
      id: 'karate', z: -25.5, side: -1, glyph: '帯', section: sectionFor('/sports'),
      line: 'Fifteen years of the same movements. A black belt at the end of it.',
    },
    {
      id: 'journal', z: -35, side: 1, glyph: '記', section: sectionFor('/blog'),
      line: 'Months written down as they happened.',
    },
    {
      id: 'ideas', z: -44.5, side: -1, glyph: '策', section: sectionFor('/business'),
      line: 'Ideas argued the way they would be argued in a room.',
    },
    {
      id: 'notes', z: -54, side: 1, glyph: '観', section: sectionFor('/psychology'),
      line: 'Why people do what they do, with the hole in each theory left showing.',
    },
    {
      id: 'personal', z: -63.5, side: -1, glyph: '好', section: sectionFor('/personal'),
      line: 'Anime, film, food and long night rides.',
    },
    {
      id: 'about', z: -73, side: 1, glyph: '人', section: sectionFor('/about'),
      line: 'The person at the top of the path.',
    },
  ];

  constructor() {
    // Browser-only work happens after the first render, outside Angular's
    // change detection: the forest redraws 60 times a second and nothing in
    // it needs Angular to re-check the page.
    afterNextRender(() => this.zone.runOutsideAngular(() => this.boot()));
  }

  /** Jump past the walk to the ordinary page below it. */
  skip(): void {
    const el = this.host().nativeElement;
    window.scrollTo({ top: el.offsetTop + el.offsetHeight, behavior: 'smooth' });
  }

  private boot(): void {
    const lite =
      matchMedia('(pointer: coarse)').matches ||
      window.innerWidth < 820 ||
      (navigator.hardwareConcurrency ?? 8) <= 4;

    const world = new ForestWorld(this.canvas().nativeElement, {
      stops: this.stops,
      lite,
      onProgress: (value) => this.zone.run(() => this.loaded.set(Math.round(value * 100))),
      onFrame: (anchors) => this.place(anchors),
    });

    const onScroll = () => world.setProgress(this.scrollProgress());
    const onResize = () => {
      world.resize();
      onScroll();
    };
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      world.setPointer(
        (event.clientX / window.innerWidth) * 2 - 1,
        -((event.clientY / window.innerHeight) * 2 - 1),
      );
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onPointer, { passive: true });

    // Only draw while the walk is actually on screen.
    const visibility = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && this.ready()) world.start();
      else world.stop();
    });
    visibility.observe(this.host().nativeElement);

    onScroll();
    world.ready().then(() => {
      world.renderOnce();
      this.zone.run(() => this.ready.set(true));
      world.start();
    });

    this.destroyRef.onDestroy(() => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointer);
      visibility.disconnect();
      world.dispose();
    });
  }

  /** 0 when the walk's top reaches the top of the screen, 1 at its end. */
  private scrollProgress(): number {
    const rect = this.host().nativeElement.getBoundingClientRect();
    const travel = rect.height - window.innerHeight;
    return travel > 0 ? Math.min(1, Math.max(0, -rect.top / travel)) : 0;
  }

  /**
   * Positions each stop's label beside its stone. Written straight to the
   * DOM each frame because going through Angular here would cost a change
   * detection pass sixty times a second for no benefit.
   */
  private place(anchors: ScreenAnchor[]): void {
    const labels = this.labels();
    anchors.forEach((anchor, i) => {
      const el = labels[i]?.nativeElement;
      if (!el) return;
      const p = anchor.presence;
      el.style.opacity = p.toFixed(3);
      el.style.transform = `translate3d(${anchor.x.toFixed(1)}px, ${(anchor.y + (1 - p) * 18).toFixed(1)}px, 0)`;
      el.style.visibility = p > 0.01 ? 'visible' : 'hidden';
      el.classList.toggle('is-live', p > 0.6);
    });

    // The opening title fades as the walk begins.
    const start = this.scrollProgress();
    const intro = this.intro().nativeElement;
    intro.style.opacity = String(Math.max(0, 1 - start * 14));
    intro.style.visibility = start > 0.08 ? 'hidden' : 'visible';
  }
}
