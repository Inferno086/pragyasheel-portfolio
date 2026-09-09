import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { ContentService } from './content.service';

/**
 * These tests describe the service's contract rather than its current data, so
 * they keep passing when the placeholder content is replaced with real
 * content - and keep passing again when the source becomes an HTTP call.
 */
describe('ContentService', () => {
  let service: ContentService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ContentService);
  });

  it('returns a profile with a name and an email', async () => {
    const profile = await firstValueFrom(service.getProfile());

    expect(profile.name).toBeTruthy();
    expect(profile.email).toContain('@');
  });

  it('orders achievements oldest first', async () => {
    const achievements = await firstValueFrom(service.getAchievements());
    const years = achievements.map((a) => a.sortYear);

    expect(years).toEqual([...years].sort((a, b) => a - b));
  });

  it('does not mutate the underlying data when sorting', async () => {
    const first = await firstValueFrom(service.getAchievements());
    const second = await firstValueFrom(service.getAchievements());

    expect(first.map((a) => a.id)).toEqual(second.map((a) => a.id));
  });

  it('orders blog posts newest first', async () => {
    const posts = await firstValueFrom(service.getBlogPosts());
    const dates = posts.map((p) => Date.parse(p.publishedOn));

    expect(dates).toEqual([...dates].sort((a, b) => b - a));
  });

  it('always resolves a featured post, even if none is flagged', async () => {
    const featured = await firstValueFrom(service.getFeaturedPost());

    expect(featured).toBeDefined();
  });

  it('excludes the featured post from the recent list', async () => {
    const featured = await firstValueFrom(service.getFeaturedPost());
    const recent = await firstValueFrom(service.getRecentPosts());

    expect(recent.some((post) => post.id === featured?.id)).toBe(false);
  });

  it('limits the recent list when asked', async () => {
    const recent = await firstValueFrom(service.getRecentPosts(1));

    expect(recent.length).toBeLessThanOrEqual(1);
  });

  it('looks a blog post up by slug', async () => {
    const posts = await firstValueFrom(service.getBlogPosts());
    const found = await firstValueFrom(service.getBlogPost(posts[0].slug));

    expect(found?.id).toBe(posts[0].id);
  });

  it('returns undefined for a slug that does not exist', async () => {
    const found = await firstValueFrom(service.getBlogPost('no-such-post'));

    expect(found).toBeUndefined();
  });

  it('gives every business idea a stated risk', async () => {
    const ideas = await firstValueFrom(service.getBusinessIdeas());

    expect(ideas.length).toBeGreaterThan(0);
    for (const idea of ideas) {
      expect(idea.risks.length).toBeGreaterThan(0);
    }
  });

  it('gives every psychology note an open question', async () => {
    const notes = await firstValueFrom(service.getPsychologyNotes());

    expect(notes.length).toBeGreaterThan(0);
    for (const note of notes) {
      expect(note.openQuestion.length).toBeGreaterThan(0);
    }
  });
});
