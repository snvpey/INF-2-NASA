import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, map, Observable, of, switchMap, tap, timer } from 'rxjs';
import { NotificationApi } from './api';
import { CurrentUserService } from './current-user';
import { AppNotification } from './models';

// Notifications de l'utilisateur courant, partagées entre la page et le badge du menu.
@Injectable({ providedIn: 'root' })
export class NotificationFeed {
  private readonly notificationApi = inject(NotificationApi);
  private readonly currentUser = inject(CurrentUserService);

  readonly notifications = signal<AppNotification[]>([]);
  readonly unread = computed(() => this.notifications().filter((n) => !n.read).length);
  /** false si le dernier appel a échoué (endpoint absent, back arrêté) */
  readonly available = signal(true);
  /** Heure du dernier rafraîchissement réussi */
  readonly refreshedAt = signal<Date | null>(null);

  /**
   * Interroge le back toutes les periodMs (timer + switchMap : une requête lente est annulée
   * par la suivante). Le polling s'arrête quand l'abonné se désabonne.
   */
  poll(periodMs: number): Observable<void> {
    return timer(0, periodMs).pipe(switchMap(() => this.fetch()));
  }

  markRead(id: number): Observable<void> {
    return this.notificationApi.markRead(id).pipe(
      tap(() =>
        this.notifications.update((list) =>
          list.map((n) => (n.id === id ? { ...n, read: true } : n)),
        ),
      ),
    );
  }

  private fetch(): Observable<void> {
    const userId = this.currentUser.currentId();
    if (userId === null) {
      this.notifications.set([]);
      return of(undefined);
    }
    return this.notificationApi.list(userId, true).pipe(
      map((list) => {
        // L'utilisateur a pu changer pendant la requête : on ignore une réponse périmée
        if (this.currentUser.currentId() !== userId) return;
        this.notifications.set(list);
        this.available.set(true);
        this.refreshedAt.set(new Date());
      }),
      catchError(() => {
        this.available.set(false);
        return of(undefined);
      }),
    );
  }
}
