import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AsteroidApi } from '../../core/api';
import { AsteroidSummary } from '../../core/models';
import { Snackbar } from '../../core/snackbar';
import { AiLoader } from '../../ui/ai-loader';
import { AsteroidCarousel } from '../../ui/asteroid-carousel';
import { Particles } from '../../ui/particles';
import { StackedEmptyState } from '../../ui/stacked-empty-state';
import { localIsoDate } from '../apod/apod-page';

/** Nombre d'astéroïdes dans le carrousel « Les plus gros » */
const CAROUSEL_SIZE = 10;

/** Limite de la NASA (et du back) : 7 jours par synchronisation, bornes comprises */
export const MAX_SYNC_DAYS = 7;

type SortKey = 'name' | 'diameter' | 'magnitude';

@Component({
  selector: 'app-asteroids-page',
  imports: [RouterLink, DecimalPipe, AiLoader, AsteroidCarousel, Particles, StackedEmptyState],
  templateUrl: './asteroids-page.html',
  styles: `
    .sync-loader {
      margin: 16px 0 0;
    }
    .kpis {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    .sync {
      display: flex;
      align-items: end;
      gap: 12px;
      flex-wrap: wrap;
      .field {
        width: 180px;
      }
    }
    .error {
      margin-top: 8px;
      color: var(--negative);
      font-size: var(--fs-small);
    }
    @media (max-width: 640px) {
      .kpis {
        grid-template-columns: minmax(0, 1fr);
      }
      .kpi + .kpi {
        border-left: 0;
        border-top: 1px solid var(--border);
      }
    }
  `,
})
export class AsteroidsPage implements OnInit {
  private readonly asteroidApi = inject(AsteroidApi);
  private readonly snackbar = inject(Snackbar);

  protected readonly asteroids = signal<AsteroidSummary[]>([]);
  protected readonly loading = signal(true);
  protected readonly onlyHazardous = signal(false);
  protected readonly sort = signal<{ key: SortKey; dir: 1 | -1 }>({ key: 'diameter', dir: -1 });

  protected readonly syncStart = signal(localIsoDate(new Date()));
  protected readonly syncEnd = signal(addDays(localIsoDate(new Date()), MAX_SYNC_DAYS - 1));
  protected readonly syncing = signal(false);
  protected readonly syncError = computed(() => syncRangeError(this.syncStart(), this.syncEnd()));

  protected readonly sorted = computed(() => {
    const { key, dir } = this.sort();
    const value = (a: AsteroidSummary) =>
      key === 'name' ? a.name : key === 'diameter' ? a.diameterMaxKm : a.absoluteMagnitude;
    return [...this.asteroids()].sort((a, b) => {
      const va = value(a);
      const vb = value(b);
      return (va > vb ? 1 : va < vb ? -1 : 0) * dir;
    });
  });
  /** Carrousel : les plus grands diamètres, quel que soit le tri du tableau */
  protected readonly biggest = computed(() =>
    [...this.asteroids()]
      .sort((a, b) => b.diameterMaxKm - a.diameterMaxKm)
      .slice(0, CAROUSEL_SIZE),
  );
  protected readonly syncSteps = [
    "Appel de l'API NeoWs",
    'Lecture des passages jour par jour',
    'Enregistrement en base',
  ];
  protected readonly hazardousCount = computed(() => this.asteroids().filter((a) => a.hazardous).length);
  protected readonly largest = computed(() =>
    this.asteroids().reduce<AsteroidSummary | null>(
      (max, a) => (!max || a.diameterMaxKm > max.diameterMaxKm ? a : max),
      null,
    ),
  );

  ngOnInit(): void {
    this.load();
  }

  protected toggleHazardous(checked: boolean): void {
    this.onlyHazardous.set(checked);
    this.load();
  }

  protected sortBy(key: SortKey): void {
    const current = this.sort();
    // Un clic sur la colonne déjà triée inverse l'ordre
    this.sort.set({ key, dir: current.key === key ? (current.dir === 1 ? -1 : 1) : 1 });
  }

  protected sync(): void {
    if (this.syncError()) return;
    this.syncing.set(true);
    this.asteroidApi.sync(this.syncStart(), this.syncEnd()).subscribe({
      next: (count) => {
        this.syncing.set(false);
        this.snackbar.show(`${count} astéroïdes synchronisés`);
        this.load();
      },
      error: () => this.syncing.set(false),
    });
  }

  private load(): void {
    this.loading.set(true);
    this.asteroidApi.list(this.onlyHazardous() ? true : undefined).subscribe({
      next: (list) => {
        this.asteroids.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}

export function addDays(isoDate: string, days: number): string {
  const d = new Date(isoDate + 'T12:00:00');
  d.setDate(d.getDate() + days);
  return localIsoDate(d);
}

/** Même règle que AsteroidSyncService côté back, pour prévenir avant l'appel */
export function syncRangeError(start: string, end: string): string | null {
  if (!start || !end) return 'Choisis les deux dates.';
  if (end < start) return 'La date de fin doit être après la date de début.';
  const days = Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000) + 1;
  if (days > MAX_SYNC_DAYS) return `La période ne peut pas dépasser ${MAX_SYNC_DAYS} jours.`;
  return null;
}
