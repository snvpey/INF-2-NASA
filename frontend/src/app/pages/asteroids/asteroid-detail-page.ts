import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AsteroidApi, WatchlistApi } from '../../core/api';
import { CurrentUserService } from '../../core/current-user';
import { AsteroidDetail, CloseApproach } from '../../core/models';
import { Snackbar } from '../../core/snackbar';
import { AiLoader } from '../../ui/ai-loader';
import { Particles } from '../../ui/particles';
import { localIsoDate } from '../apod/apod-page';

/** Bande « distance en distances lunaires » : géométrie du SVG */
const STRIP = { width: 1000, left: 40, right: 980, base: 96 };

@Component({
  selector: 'app-asteroid-detail-page',
  imports: [RouterLink, DatePipe, DecimalPipe, AiLoader, Particles],
  templateUrl: './asteroid-detail-page.html',
  styleUrl: './asteroid-detail-page.scss',
})
export class AsteroidDetailPage {
  private readonly asteroidApi = inject(AsteroidApi);
  private readonly watchlistApi = inject(WatchlistApi);
  private readonly snackbar = inject(Snackbar);
  protected readonly currentUser = inject(CurrentUserService);

  /** Paramètre de route :id (withComponentInputBinding) */
  readonly id = input.required<string>();

  protected readonly asteroid = signal<AsteroidDetail | null>(null);
  protected readonly notFound = signal(false);
  protected readonly watched = signal(false);
  protected readonly today = localIsoDate(new Date());

  /** Prochain passage, sinon le plus récent */
  protected readonly nextApproach = computed<CloseApproach | null>(() => {
    const list = this.asteroid()?.closeApproaches ?? [];
    return list.find((c) => c.approachDate >= this.today) ?? list.at(-1) ?? null;
  });

  /** Échelle de la bande : au moins 2 distances lunaires, arrondie au-dessus du plus lointain */
  protected readonly strip = computed(() => {
    const approaches = this.asteroid()?.closeApproaches ?? [];
    const farthest = Math.max(2, ...approaches.map((c) => c.missDistanceLunar));
    const max = farthest <= 10 ? Math.ceil(farthest) : Math.ceil(farthest / 10) * 10;
    const x = (ld: number) => STRIP.left + (Math.min(ld, max) / max) * (STRIP.right - STRIP.left);
    const ticks = [0, max / 4, max / 2, (3 * max) / 4, max].map((t) => ({ value: t, x: x(t) }));
    const next = this.nextApproach();
    const dots = approaches.map((c) => ({
      x: x(c.missDistanceLunar),
      next: c === next,
      label: `${c.approachDate} · ${c.missDistanceLunar.toFixed(2)} DL`,
    }));
    return { ...STRIP, max, ticks, dots, moonX: x(1) };
  });

  constructor() {
    // Recharge quand l'id de la route change (navigation d'un astéroïde à l'autre)
    effect(() => this.load(this.id()));
  }

  protected addToWatchlist(): void {
    const userId = this.currentUser.currentId();
    const asteroid = this.asteroid();
    if (userId === null || !asteroid) return;
    this.watchlistApi.add(userId, asteroid.id).subscribe(() => {
      this.watched.set(true);
      this.snackbar.show(`${asteroid.name} ajouté à ta watchlist`);
    });
  }

  private load(id: string): void {
    this.asteroid.set(null);
    this.notFound.set(false);
    this.watched.set(false);
    this.asteroidApi.get(id).subscribe({
      next: (a) => this.asteroid.set(a),
      error: (err: HttpErrorResponse) => this.notFound.set(err.status === 404),
    });
  }
}
