import { Routes } from '@angular/router';

import { Home } from './pages/home/home';
import { Blog } from './pages/blog/blog';
import { Sports } from './pages/sports/sports';

export const routes: Routes = [
  {
    path: '',
    component: Home
  },
  {
    path: 'blog',
    component: Blog
  },
  {
    path: 'sports',
    component: Sports
  }
];