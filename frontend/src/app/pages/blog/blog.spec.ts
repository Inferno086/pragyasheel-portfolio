import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';

import { Blog } from './blog';

describe('Blog', () => {
  let fixture: ComponentFixture<Blog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Blog],
      providers: [provideZonelessChangeDetection(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Blog);
    await fixture.whenStable();
  });

  it('renders one article per entry', () => {
    const articles = (fixture.nativeElement as HTMLElement).querySelectorAll('.post');

    expect(articles.length).toBe(fixture.componentInstance.posts().length);
  });

  it('gives each entry a machine-readable date', () => {
    const times = (fixture.nativeElement as HTMLElement).querySelectorAll('time[datetime]');

    expect(times.length).toBeGreaterThan(0);
    for (const time of times) {
      expect(time.getAttribute('datetime')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
