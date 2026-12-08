import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  withViewTransitions,
} from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { loadingInterceptor } from './interceptors/loading.interceptor';
import { routes } from './app.routes';

function getRouteDepth(snapshot: ActivatedRouteSnapshot): number {
  let current: ActivatedRouteSnapshot | null = snapshot;
  let depth = 0;

  while (current) {
    if (typeof current.data?.['depth'] === 'number') {
      depth = current.data['depth'];
    }
    current = current.firstChild;
  }

  return depth;
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([loadingInterceptor])),
    provideRouter(
      routes,
      withViewTransitions({
        onViewTransitionCreated: ({ transition, from, to }) => {
          const fromDepth = getRouteDepth(from);
          const toDepth = getRouteDepth(to);

          if (toDepth < fromDepth) {
            document.documentElement.classList.add('back-transition');
          }

          transition.finished.finally(() => {
            document.documentElement.classList.remove('back-transition');
          });
        },
      })
    ),
  ],
};