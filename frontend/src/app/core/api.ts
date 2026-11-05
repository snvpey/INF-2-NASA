import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { SILENT_ERRORS } from './error.interceptor';
import {
  Apod,
  AppNotification,
  AsteroidDetail,
  AsteroidSummary,
  AuditEntry,
  Favorite,
  User,
  UserRequest,
} from './models';

// Un service par ressource du back. Ils ne font que les appels HTTP :
// les erreurs sont affichées par errorInterceptor, l'état par les pages.

const api = environment.apiUrl;

@Injectable({ providedIn: 'root' })
export class UserApi {
  private readonly http = inject(HttpClient);

  list(): Observable<User[]> {
    return this.http.get<User[]>(`${api}/users`);
  }

  get(id: number): Observable<User> {
    return this.http.get<User>(`${api}/users/${id}`);
  }

  create(request: UserRequest): Observable<User> {
    return this.http.post<User>(`${api}/users`, request);
  }

  update(id: number, request: UserRequest): Observable<User> {
    return this.http.put<User>(`${api}/users/${id}`, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${api}/users/${id}`);
  }
}

@Injectable({ providedIn: 'root' })
export class ApodApi {
  private readonly http = inject(HttpClient);

  /** Sans date : la photo du jour. Date au format YYYY-MM-DD. */
  get(date?: string): Observable<Apod> {
    const params = date ? new HttpParams().set('date', date) : undefined;
    return this.http.get<Apod>(`${api}/apod`, { params });
  }
}

@Injectable({ providedIn: 'root' })
export class AsteroidApi {
  private readonly http = inject(HttpClient);

  list(hazardous?: boolean): Observable<AsteroidSummary[]> {
    const params = hazardous === undefined ? undefined : new HttpParams().set('hazardous', hazardous);
    return this.http.get<AsteroidSummary[]>(`${api}/asteroids`, { params });
  }

  get(id: string): Observable<AsteroidDetail> {
    return this.http.get<AsteroidDetail>(`${api}/asteroids/${id}`);
  }

  /** Renvoie le nombre d'astéroïdes importés. 7 jours maximum entre start et end. */
  sync(start: string, end: string): Observable<number> {
    const params = new HttpParams().set('start', start).set('end', end);
    return this.http.post<number>(`${api}/asteroids/sync`, null, { params });
  }
}

@Injectable({ providedIn: 'root' })
export class WatchlistApi {
  private readonly http = inject(HttpClient);

  list(userId: number): Observable<AsteroidSummary[]> {
    return this.http.get<AsteroidSummary[]>(`${api}/users/${userId}/watchlist`);
  }

  add(userId: number, asteroidId: string): Observable<void> {
    return this.http.post<void>(`${api}/users/${userId}/watchlist/${asteroidId}`, null);
  }

  remove(userId: number, asteroidId: string): Observable<void> {
    return this.http.delete<void>(`${api}/users/${userId}/watchlist/${asteroidId}`);
  }
}

@Injectable({ providedIn: 'root' })
export class FavoriteApi {
  private readonly http = inject(HttpClient);

  list(userId: number): Observable<Favorite[]> {
    return this.http.get<Favorite[]>(`${api}/users/${userId}/favorites`);
  }

  add(userId: number, date: string): Observable<Favorite> {
    return this.http.post<Favorite>(`${api}/users/${userId}/favorites`, { date });
  }

  remove(userId: number, favoriteId: number): Observable<void> {
    return this.http.delete<void>(`${api}/users/${userId}/favorites/${favoriteId}`);
  }
}

@Injectable({ providedIn: 'root' })
export class NotificationApi {
  private readonly http = inject(HttpClient);

  /** Du plus récent au plus ancien. silent : pas de snackbar en cas d'échec (polling). */
  list(userId: number, silent = false): Observable<AppNotification[]> {
    return this.http.get<AppNotification[]>(`${api}/users/${userId}/notifications`, {
      context: new HttpContext().set(SILENT_ERRORS, silent),
    });
  }

  markRead(id: number): Observable<void> {
    return this.http.patch<void>(`${api}/notifications/${id}/read`, null);
  }
}

@Injectable({ providedIn: 'root' })
export class AuditApi {
  private readonly http = inject(HttpClient);

  /** Du plus récent au plus ancien */
  list(): Observable<AuditEntry[]> {
    return this.http.get<AuditEntry[]>(`${api}/audit`);
  }
}
