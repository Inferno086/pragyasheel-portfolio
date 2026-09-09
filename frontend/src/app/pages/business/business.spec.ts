import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';

import { Business } from './business';

describe('Business', () => {
  let fixture: ComponentFixture<Business>;
  let component: Business;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Business],
      providers: [provideZonelessChangeDetection(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Business);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('opens on the featured idea', () => {
    expect(component.selected().featured).toBe(true);
  });

  it('switches the open pitch when another idea is chosen', async () => {
    const ideas = component.ideas();
    const other = ideas.findIndex((idea) => !idea.featured);

    component.select(other);
    await fixture.whenStable();

    expect(component.selected().id).toBe(ideas[other].id);
  });

  it('builds the argument in pitch order, problem first', () => {
    const steps = component.steps();

    expect(steps[0].label).toBe('The problem');
    expect(steps.at(-1)?.label).toBe('Where it ends up');
    expect(steps.every((step) => step.value.length > 0)).toBe(true);
  });

  it('renders the risks for the open idea', async () => {
    await fixture.whenStable();
    const items = (fixture.nativeElement as HTMLElement).querySelectorAll('.risks__item');

    expect(items.length).toBe(component.selected().risks.length);
  });
});
