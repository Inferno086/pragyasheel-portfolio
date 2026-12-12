import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';

import { ContentService } from '../../services/content.service';
import { sectionFor } from '../../data/site.data';
import { SectionMark } from '../../shared/components/section-mark/section-mark';
import { ArticleCard } from '../../shared/components/article-card/article-card';
import { IdeaCard } from '../../shared/components/idea-card/idea-card';
import { RevealDirective } from '../../shared/directives/reveal.directive';
import { ForestWindow } from './forest-window/forest-window';
import { ForestWorldComponent } from './forest-world/forest-world';

/**
 * The homepage.
 *
 * Laid out as a kata: a fixed sequence of movements that answers, in order,
 * who he is, what he has done, what he trains at, what he writes, what he
 * would build, what he wonders about, and what he loves (SRS 45).
 *
 * Every section shows just enough to create a reason to open the full page.
 *
 * `toSignal` converts the Observable from the service into a signal the
 * template can read directly, so there is no manual subscribe and no
 * unsubscribe to forget. When these Observables become real HTTP calls, this
 * code does not change.
 */
@Component({
  selector: 'app-home',
  imports: [
    RouterLink,
    SectionMark,
    ArticleCard,
    IdeaCard,
    RevealDirective,
    ForestWindow,
    ForestWorldComponent,
  ],
  templateUrl: './home.html',
  styleUrl: './home.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  private readonly content = inject(ContentService);

  /**
   * Whether this visitor gets the 3D walk. It needs WebGL 2, and it is
   * skipped for anyone who has asked their system for reduced motion: they
   * get the still forest window and the same content, without the camera
   * moving under them.
   */
  readonly worldEnabled = canWalk();

  readonly profile = toSignal(this.content.getProfile(), { requireSync: true });
  readonly karate = toSignal(this.content.getKarateProfile(), { requireSync: true });
  readonly featuredPost = toSignal(this.content.getFeaturedPost(), { requireSync: true });
  readonly recentPosts = toSignal(this.content.getRecentPosts(2), { requireSync: true });
  readonly ideas = toSignal(this.content.getBusinessIdeas(), { requireSync: true });
  readonly notes = toSignal(this.content.getPsychologyNotes(), { requireSync: true });
  readonly interests = toSignal(this.content.getInterests(), { requireSync: true });

  private readonly achievements = toSignal(this.content.getAchievements(), {
    requireSync: true,
  });

  /** Only the turning points reach the homepage; the rest live on the timeline. */
  readonly pivotalMoments = computed(() =>
    this.achievements().filter((achievement) => achievement.pivotal),
  );

  /** One note, shown with its full structure so the format explains itself. */
  readonly leadNote = computed(() => this.notes()[0]);

  /** The three interests with the most to say. */
  readonly interestPreview = computed(() => this.interests().slice(0, 3));

  /** Section marks, read from the same list that drives navigation. */
  readonly marks = {
    about: sectionFor('/about'),
    timeline: sectionFor('/achievements'),
    karate: sectionFor('/sports'),
    journal: sectionFor('/blog'),
    ideas: sectionFor('/business'),
    notes: sectionFor('/psychology'),
    personal: sectionFor('/personal'),
    contact: sectionFor('/contact'),
  };
}

function canWalk(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}
