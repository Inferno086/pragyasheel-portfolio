import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';

import { Home } from './home';
import { PROFILE } from '../../data/profile.data';

describe('Home', () => {
  let fixture: ComponentFixture<Home>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideZonelessChangeDetection(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Home);
    await fixture.whenStable();
  });

  it('creates', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('leads with the profile headline as the only h1', () => {
    const headings = (fixture.nativeElement as HTMLElement).querySelectorAll('h1');

    expect(headings.length).toBe(1);
    expect(headings[0].textContent).toContain(PROFILE.headline);
  });

  it('shows only the pivotal milestones, not the whole timeline', () => {
    const moments = fixture.componentInstance.pivotalMoments();

    expect(moments.length).toBeGreaterThan(0);
    expect(moments.every((moment) => moment.pivotal)).toBe(true);
  });

  it('links to every major section so the homepage works as the site map', () => {
    const dom = fixture.nativeElement as HTMLElement;
    const hrefs = [...dom.querySelectorAll('a[href]')].map((a) =>
      a.getAttribute('href'),
    );

    for (const route of ['/about', '/achievements', '/sports', '/blog', '/business', '/psychology', '/personal', '/resume', '/contact']) {
      expect(hrefs).toContain(route);
    }
  });
});
