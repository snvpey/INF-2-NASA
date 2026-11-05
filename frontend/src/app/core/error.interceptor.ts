import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ApiError } from './models';
import { Snackbar } from './snackbar';

/** Requête dont l'échec ne doit pas ouvrir de snackbar (ex. le polling, qui réessaie tout seul) */
export const SILENT_ERRORS = new HttpContextToken<boolean>(() => false);

// Affiche dans une snackbar le message renvoyé par le back (ErrorResponse.message),
// puis relaie l'erreur : la page peut encore réagir (ex. 409 sous le champ email).
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const snackbar = inject(Snackbar);
  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      if (!req.context.get(SILENT_ERRORS)) {
        snackbar.error(errorMessage(err));
      }
      return throwError(() => err);
    }),
  );
};

export function errorMessage(err: HttpErrorResponse): string {
  if (err.status === 0) {
    return 'Serveur injoignable. Vérifie que le back tourne sur le port 8080.';
  }
  const body = err.error as Partial<ApiError> | null;
  if (body && typeof body.message === 'string' && body.message) {
    return body.message;
  }
  if (err.status === 404) {
    return 'Ressource introuvable (404).';
  }
  return `Erreur ${err.status} : la requête a échoué.`;
}
