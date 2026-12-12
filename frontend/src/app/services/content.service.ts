import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';

import {
  Achievement,
  BlogPost,
  BusinessIdea,
  Interest,
  KarateProfile,
  Profile,
  PsychologyNote,
  Resume,
} from '../models';

import { PROFILE } from '../data/profile.data';
import { ACHIEVEMENTS } from '../data/achievements.data';
import { BLOG_POSTS } from '../data/blogs.data';
import { BUSINESS_IDEAS } from '../data/business-ideas.data';
import { PSYCHOLOGY_NOTES } from '../data/psychology.data';
import { INTERESTS } from '../data/interests.data';
import { KARATE } from '../data/karate.data';
import { RESUME } from '../data/resume.data';

/**
 * ============================================================================
 * THE SEAM BETWEEN THE UI AND ITS DATA
 * ============================================================================
 *
 * Every page asks this service for content. No page imports a data file
 * directly. That single rule is what makes the future backend migration
 * cheap (SRS 26).
 *
 * Today each method wraps a local array in `of(...)`, which turns a plain
 * value into an Observable - a stream that emits once and completes. That
 * matters because `HttpClient` also returns Observables. So when the Spring
 * Boot API exists, the change is one line per method:
 *
 *     // now
 *     getBlogPosts(): Observable<readonly BlogPost[]> {
 *       return of(BLOG_POSTS);
 *     }
 *
 *     // later
 *     getBlogPosts(): Observable<readonly BlogPost[]> {
 *       return this.http.get<BlogPost[]>('/api/blog');
 *     }
 *
 * The components, templates and CSS do not change at all, because they were
 * already subscribing to a stream rather than reading an array.
 *
 * `providedIn: 'root'` registers one shared instance for the whole app, so
 * any component can inject it without the module ever listing it.
 * ============================================================================
 */
@Injectable({ providedIn: 'root' })
export class ContentService {
  // --- Profile ------------------------------------------------------------

  getProfile(): Observable<Profile> {
    return of(PROFILE);
  }

  // --- Achievements -------------------------------------------------------

  /** Oldest first, which is the order the timeline reads in. */
  getAchievements(): Observable<readonly Achievement[]> {
    const ordered = [...ACHIEVEMENTS].sort((a, b) => a.sortYear - b.sortYear);
    return of(ordered);
  }

  // --- Blog ---------------------------------------------------------------

  /** Newest first. */
  getBlogPosts(): Observable<readonly BlogPost[]> {
    return of(this.byNewest(BLOG_POSTS));
  }

  /**
   * The one post given prominence on the blog and homepage. Falls back to the
   * newest post so the layout never renders an empty featured slot.
   */
  getFeaturedPost(): Observable<BlogPost | undefined> {
    const featured = BLOG_POSTS.find((post) => post.featured);
    return of(featured ?? this.byNewest(BLOG_POSTS)[0]);
  }

  /** Everything except the featured post, newest first. */
  getRecentPosts(limit?: number): Observable<readonly BlogPost[]> {
    const featuredId = BLOG_POSTS.find((post) => post.featured)?.id;
    const rest = this.byNewest(BLOG_POSTS).filter((post) => post.id !== featuredId);
    return of(limit ? rest.slice(0, limit) : rest);
  }

  getBlogPost(slug: string): Observable<BlogPost | undefined> {
    return of(BLOG_POSTS.find((post) => post.slug === slug));
  }

  // --- Business ideas -----------------------------------------------------

  getBusinessIdeas(): Observable<readonly BusinessIdea[]> {
    return of(BUSINESS_IDEAS);
  }

  getBusinessIdea(slug: string): Observable<BusinessIdea | undefined> {
    return of(BUSINESS_IDEAS.find((idea) => idea.slug === slug));
  }

  // --- Psychology ---------------------------------------------------------

  getPsychologyNotes(): Observable<readonly PsychologyNote[]> {
    return of(PSYCHOLOGY_NOTES);
  }

  getPsychologyNote(slug: string): Observable<PsychologyNote | undefined> {
    return of(PSYCHOLOGY_NOTES.find((note) => note.slug === slug));
  }

  // --- Karate -------------------------------------------------------------

  getKarateProfile(): Observable<KarateProfile> {
    return of(KARATE);
  }

  // --- Interests ----------------------------------------------------------

  getInterests(): Observable<readonly Interest[]> {
    return of(INTERESTS);
  }

  // --- Resume -------------------------------------------------------------

  getResume(): Observable<Resume> {
    return of(RESUME);
  }

  // --- Helpers ------------------------------------------------------------

  /**
   * Sorts a copy, never the original. The data arrays are shared module-level
   * constants, so sorting one in place would reorder it for every other caller.
   */
  private byNewest(posts: readonly BlogPost[]): BlogPost[] {
    return [...posts].sort(
      (a, b) => Date.parse(b.publishedOn) - Date.parse(a.publishedOn),
    );
  }
}
