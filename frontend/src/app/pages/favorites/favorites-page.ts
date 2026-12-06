import { DatePipe } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FavoriteApi } from '../../core/api';
import { CurrentUserService } from '../../core/current-user';
import { Favorite } from '../../core/models';
import { Snackbar } from '../../core/snackbar';
import { AiLoader } from '../../ui/ai-loader';
import { ConfirmDialog } from '../../ui/confirm-dialog';
import { StackedEmptyState } from '../../ui/stacked-empty-state';

// Favoris APOD de l'utilisateur courant, en grille de miniatures.
@Component({
  selector: 'app-favorites-page',
  imports: [RouterLink, DatePipe, AiLoader, StackedEmptyState],
  templateUrl: './favorites-page.html',
  styles: `
    .thumbs {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
      gap: var(--gap);
    }
    .thumb {
      overflow: hidden;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-card);
      animation: rise 0.5s var(--ease-out) both;
      animation-delay: calc(var(--i, 0) * 50ms);
      transition:
        border-color 0.3s,
        transform 0.4s var(--spring);
      &:hover {
        border-color: var(--control);
        transform: translateY(-3px);
        img {
          transform: scale(1.06);
        }
      }
    }
    .media {
      display: grid;
      place-items: center;
      aspect-ratio: 4 / 3;
      overflow: hidden;
      background: #000;
      color: var(--muted);
      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        transition: transform 1s var(--ease-out);
      }
    }
    .cap {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 12px 14px;
      b {
        display: block;
        font-weight: 500;
      }
      span {
        color: var(--muted);
        font-size: var(--fs-small);
      }
    }
  `,
})
export class FavoritesPage {
  private readonly favoriteApi = inject(FavoriteApi);
  private readonly snackbar = inject(Snackbar);
  private readonly confirm = inject(ConfirmDialog);
  protected readonly currentUser = inject(CurrentUserService);

  protected readonly favorites = signal<Favorite[]>([]);
  protected readonly loading = signal(false);
  protected readonly failed = signal(false);

  constructor() {
    effect(() => this.load(this.currentUser.currentId()));
  }

  protected async remove(favorite: Favorite): Promise<void> {
    const userId = this.currentUser.currentId();
    if (userId === null) return;
    const ok = await this.confirm.ask({
      title: 'Retirer ce favori ?',
      message: `« ${favorite.title} » ne sera plus dans tes favoris. Tu pourras la rajouter depuis la photo du jour.`,
      confirmLabel: 'Retirer',
      danger: true,
    });
    if (!ok) return;
    this.favoriteApi.remove(userId, favorite.id).subscribe(() => {
      this.snackbar.show(`« ${favorite.title} » retirée des favoris`);
      this.load(userId);
    });
  }

  private load(userId: number | null): void {
    this.favorites.set([]);
    this.failed.set(false);
    if (userId === null) return;
    this.loading.set(true);
    this.favoriteApi.list(userId).subscribe({
      next: (list) => {
        // Les plus récentes photos d'abord
        this.favorites.set([...list].sort((a, b) => b.apodDate.localeCompare(a.apodDate)));
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.failed.set(true);
      },
    });
  }
}
