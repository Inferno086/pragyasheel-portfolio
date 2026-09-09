import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';

import { Sports } from './sports';

describe('Sports', () => {
  let fixture: ComponentFixture<Sports>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Sports],
      providers: [provideZonelessChangeDetection(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Sports);
    await fixture.whenStable();
  });

  it('renders the belt ladder in grading order, ending at black', () => {
    const belts = fixture.componentInstance.karate().milestones.map((m) => m.belt);

    expect(belts[0]).toBe('white');
    expect(belts.at(-1)).toBe('black');
  });

  it('renders one step per milestone', () => {
    const steps = (fixture.nativeElement as HTMLElement).querySelectorAll('.step');

    expect(steps.length).toBe(fixture.componentInstance.karate().milestones.length);
  });

  it('pairs every Japanese term with a practical application', () => {
    for (const lesson of fixture.componentInstance.karate().lessons) {
      expect(lesson.application.length).toBeGreaterThan(0);
    }
  });
});
