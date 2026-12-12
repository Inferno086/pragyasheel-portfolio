import { Routes } from '@angular/router';

/**
 * Every page is loaded lazily with `loadComponent`, so a visitor landing on
 * the homepage downloads the homepage and nothing else. Each page becomes its
 * own JavaScript chunk, which keeps the initial load small as the site grows
 * (SRS 37).
 *
 * `title` is picked up by Angular's built-in title strategy and applied to the
 * browser tab automatically. `data.description` is read by the shell and
 * written into the meta description tag (SRS 38).
 */
export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home/home').then((m) => m.Home),
    title: 'Pragyasheel — discipline, ideas, and the road between them',
    data: {
      description:
        'Karate, business ideas argued like pitches, notes on why people behave the way they do, and a journal kept mostly from the road.',
    },
  },
  {
    path: 'about',
    loadComponent: () => import('./pages/about/about').then((m) => m.About),
    title: 'About — Pragyasheel',
    data: {
      description:
        'Where he grew up, what he trains for, and the argument he keeps having with himself about what to build.',
    },
  },
  {
    path: 'achievements',
    loadComponent: () =>
      import('./pages/achievements/achievements').then((m) => m.Achievements),
    title: 'Timeline — Pragyasheel',
    data: {
      description:
        'Belts, degrees and first customers on one continuous line, read oldest to newest.',
    },
  },
  {
    path: 'sports',
    loadComponent: () => import('./pages/sports/sports').then((m) => m.Sports),
    title: 'Karate — Pragyasheel',
    data: {
      description:
        'Fifteen years of the same movements, and what that does to a person who also wants to start companies.',
    },
  },
  {
    path: 'blog',
    loadComponent: () => import('./pages/blog/blog').then((m) => m.Blog),
    title: 'Journal — Pragyasheel',
    data: {
      description:
        'Months written down as they happened: roads, meals, training, and the occasional bad decision.',
    },
  },
  {
    path: 'business',
    loadComponent: () =>
      import('./pages/business/business').then((m) => m.Business),
    title: 'Ideas — Pragyasheel',
    data: {
      description:
        'Business ideas argued the way they would be argued in a room: problem first, risks stated, vision last.',
    },
  },
  {
    path: 'psychology',
    loadComponent: () =>
      import('./pages/psychology/psychology').then((m) => m.Psychology),
    title: 'Notes — Pragyasheel',
    data: {
      description:
        'Questions about why people behave the way they do, with the hypothesis and the hole in it written side by side.',
    },
  },
  {
    path: 'personal',
    loadComponent: () =>
      import('./pages/personal/personal').then((m) => m.Personal),
    title: 'Personal — Pragyasheel',
    data: {
      description:
        'Anime, film, food and long night rides. The part of the site with the least to prove.',
    },
  },
  {
    path: 'resume',
    loadComponent: () => import('./pages/resume/resume').then((m) => m.Resume),
    title: 'Resume — Pragyasheel',
    data: {
      description:
        'Education, experience, skills and certifications, in the order a recruiter expects to find them.',
    },
  },
  {
    path: 'contact',
    loadComponent: () =>
      import('./pages/contact/contact').then((m) => m.Contact),
    title: 'Contact — Pragyasheel',
    data: {
      description: 'How to reach Pragyasheel, especially to disagree with him.',
    },
  },

  // Must stay last: matches anything the routes above did not.
  {
    path: '**',
    loadComponent: () =>
      import('./pages/not-found/not-found').then((m) => m.NotFound),
    title: 'Not found — Pragyasheel',
    data: { description: 'That page does not exist.' },
  },
];
