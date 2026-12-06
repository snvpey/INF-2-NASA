import { DecimalPipe } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WatchlistApi } from '../../core/api';
import { CurrentUserService } from '../../core/current-user';
import { AsteroidSummary } from '../../core/models';
import { Snackbar } from '../../core/snackbar';
import { AiLoader } from '../../ui/ai-loader';
import { ConfirmDialog } from '../../ui/confirm-dialog';
import { StackedEmptyState } from '../../ui/stacked-empty-state';

// Watchlist de l'utilisateur courant, rechargée quand on change d'utilisateur.
@Component({
  selector: 'app-watchlist-page',
  imports: [RouterLink, DecimalPipe, AiLoader, StackedEmptyState],
  templateUrl: './watchlist-page.html',
})
export class WatchlistPage {
  private readonly watchlistApi = inject(WatchlistApi);
  private readonly snackbar = inject(Snackbar);
  private readonly confirm = inject(ConfirmDialog);
  protected readonly currentUser = inject(CurrentUserService);

  protected readonly items = signal<AsteroidSummary[]>([]);
  protected readonly loading = signal(false);
  protected readonly failed = signal(false);

  constructor() {
    effect(() => this.load(this.currentUser.currentId()));
  }

  protected async remove(asteroid: AsteroidSummary): Promise<void> {
    const userId = this.currentUser.currentId();
    if (userId === null) return;
    const ok = await this.confirm.ask({
      title: `Ne plus suivre ${asteroid.name} ?`,
      message: "Tu ne recevras plus de notification pour cet astéroïde. Tu pourras le rajouter depuis sa fiche.",
      confirmLabel: 'Retirer',
      danger: true,
    });
    if (!ok) return;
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
