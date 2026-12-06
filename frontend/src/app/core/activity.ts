import { HttpInterceptorFn } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { finalize } from 'rxjs';
import { SILENT_ERRORS } from './error.interceptor';

export interface Activity {
  id: number;
  label: string;
  startedAt: number;
}

// Requêtes HTTP en cours, affichées par la status island.
// Le polling (requêtes SILENT_ERRORS) n'est pas compté : il ferait clignoter l'island toutes les 10 s.
@Injectable({ providedIn: 'root' })
export class ActivityService {
  private nextId = 1;
  readonly running = signal<Activity[]>([]);
  readonly busy = computed(() => this.running().length > 0);

  start(label: string): number {
    const id = this.nextId++;
    this.running.update((list) => [...list, { id, label, startedAt: Date.now() }]);
    return id;
  }

  end(id: number): void {
    this.running.update((list) => list.filter((a) => a.id !== id));
  }
}

export const activityInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.context.get(SILENT_ERRORS)) return next(req);
  const activity = inject(ActivityService);
  const id = activity.start(activityLabel(req.method, req.url));
  return next(req).pipe(finalize(() => activity.end(id)));
};

/** Libellé lisible d'une requête : « Synchronisation NeoWs », « Photo du jour »… */
export function activityLabel(method: string, url: string): string {
  const path = url.replace(/^https?:\/\/[^/]+/, '').replace(/^\/api/, '');
  if (path.startsWith('/asteroids/sync')) return 'Synchronisation NeoWs';
  if (path.startsWith('/asteroids/')) return 'Fiche astéroïde';
  if (path.startsWith('/asteroids')) return 'Liste des astéroïdes';
  if (path.startsWith('/apod')) return 'Photo du jour (APOD)';
  if (path.includes('/watchlist')) return method === 'GET' ? 'Watchlist' : 'Mise à jour watchlist';
  if (path.includes('/favorites')) return method === 'GET' ? 'Favoris' : 'Mise à jour favoris';
  if (path.includes('notifications')) return 'Notifications';
  if (path.startsWith('/audit')) return "Journal d'audit";
  if (path.startsWith('/users')) return method === 'GET' ? 'Comptes' : 'Mise à jour compte';
  return 'Requête';
}
