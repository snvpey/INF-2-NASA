import { DecimalPipe } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WatchlistApi } from '../../core/api';
import { CurrentUserService } from '../../core/current-user';
import { AsteroidSummary } from '../../core/models';
import { Snackbar } from '../../core/snackbar';

// Watchlist de l'utilisateur courant, rechargée quand on change d'utilisateur.
@Component({
  selector: 'app-watchlist-page',
  imports: [RouterLink, DecimalPipe],
  templateUrl: './watchlist-page.html',
})
export class WatchlistPage {
  private readonly watchlistApi = inject(WatchlistApi);
  private readonly snackbar = inject(Snackbar);
  protected readonly currentUser = inject(CurrentUserService);

  protected readonly items = signal<AsteroidSummary[]>([]);
  protected readonly loading = signal(false);
  protected readonly failed = signal(false);

  constructor() {
    effect(() => this.load(this.currentUser.currentId()));
  }

  protected remove(asteroid: AsteroidSummary): void {
    const userId = this.currentUser.currentId();
    if (userId === null) return;
    this.watchlistApi.remove(userId, asteroid.id).subscribe(() => {
      this.snackbar.show(`${asteroid.name} retiré de ta watchlist`);
      this.load(userId);
    });
  }

  private load(userId: number | null): void {
    this.items.set([]);
    this.failed.set(false);
    if (userId === null) return;
    this.loading.set(true);
    this.watchlistApi.list(userId).subscribe({
      next: (list) => {
        this.items.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.failed.set(true);
      },
    });
  }
}
