import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';

import { App } from './app';
import { routes } from './app.routes';

describe('App shell', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideZonelessChangeDetection(), provideRouter(routes)],
    }).compileComponents();
  });

  it('creates the application', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders the persistent chrome: navigation, main region and footer', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    const dom = fixture.nativeElement as HTMLElement;

    expect(dom.querySelector('app-site-nav')).toBeTruthy();
    expect(dom.querySelector('main#main')).toBeTruthy();
    expect(dom.querySelector('app-site-footer')).toBeTruthy();
  });

  it('offers a skip link as the first focusable element', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    const skip = (fixture.nativeElement as HTMLElement).querySelector('.skip-link');

    expect(skip).toBeTruthy();
    expect(skip?.getAttribute('href')).toBe('#main');
  });
});
