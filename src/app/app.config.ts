import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';

import { routes } from './app.routes';
import { authInterceptor } from './services/auth.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // withComponentInputBinding: los query params (p. ej. ?pieza=36) llegan como input() al componente.
    provideRouter(routes, withComponentInputBinding()),
    // Las llamadas a /api llevan el token JWT (ver auth.interceptor.ts).
    provideHttpClient(withInterceptors([authInterceptor])),
  ],
};
