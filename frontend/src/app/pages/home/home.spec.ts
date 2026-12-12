import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';

import { Home } from './home';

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

  // The test browser has no WebGL 2, so this is the no-forest path.
  it('without WebGL 2, shows only the name and a short note', () => {
    const dom = fixture.nativeElement as HTMLElement;

    expect(fixture.componentInstance.worldEnabled).toBe(false);
    expect(dom.querySelectorAll('h1').length).toBe(1);
    expect(dom.querySelector('h1')?.textContent).toContain('Pragyasheel');
    expect(dom.querySelectorAll('section').length).toBe(1);
  });
});
