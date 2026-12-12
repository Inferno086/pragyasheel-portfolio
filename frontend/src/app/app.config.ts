import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import {
  provideRouter,
  withInMemoryScrolling,
  withViewTransitions,
} from '@angular/router';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),

    /**
     * Zoneless change detection. Angular updates the view when a signal it
     * rendered actually changes, rather than after every asynchronous event.
     * This app is built on signals throughout, so nothing needs zone.js.
     */
    provideZonelessChangeDetection(),

    provideRouter(
      routes,
      /**
       * Without this, navigating from halfway down one page lands you halfway
       * down the next. `anchorScrolling` makes the homepage's in-page links
       * ('/#ideas') jump to the right section.
       */
      withInMemoryScrolling({
        scrollPositionRestoration: 'top',
        anchorScrolling: 'enabled',
      }),

      /**
       * Cross-fades between pages using the browser's View Transitions API.
       * Angular only has to say when a navigation happens; the browser does
       * the animation, so this costs no JavaScript of our own.
       *
       * Browsers without the API simply navigate instantly, and the fade is
       * switched off entirely under `prefers-reduced-motion` in styles.css.
       */
      withViewTransitions({ skipInitialTransition: true }),
    ),
  ],
};
