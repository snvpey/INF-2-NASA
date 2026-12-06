import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { activityInterceptor } from './core/activity';
import { errorInterceptor } from './core/error.interceptor';

// Dates et nombres au format français dans les pipes (date, number)
registerLocaleData(localeFr);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([activityInterceptor, errorInterceptor])),
    { provide: LOCALE_ID, useValue: 'fr-FR' },
  ],
};
