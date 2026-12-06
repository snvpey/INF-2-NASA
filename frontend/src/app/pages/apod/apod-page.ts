import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { ApodApi, FavoriteApi } from '../../core/api';
import { CurrentUserService } from '../../core/current-user';
import { errorMessage } from '../../core/error.interceptor';
import { Apod } from '../../core/models';
import { Snackbar } from '../../core/snackbar';
import { AiLoader } from '../../ui/ai-loader';
import { Particles } from '../../ui/particles';

/** Première photo publiée par la NASA */
export const FIRST_APOD_DATE = '1995-06-16';

@Component({
  selector: 'app-apod-page',
  imports: [DatePipe, RouterLink, AiLoader, Particles],
  templateUrl: './apod-page.html',
  styleUrl: './apod-page.scss',
})
export class ApodPage implements OnInit {
  private readonly apodApi = inject(ApodApi);
  private readonly favoriteApi = inject(FavoriteApi);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly snackbar = inject(Snackbar);
  protected readonly currentUser = inject(CurrentUserService);

  protected readonly minDate = FIRST_APOD_DATE;
  protected readonly today = localIsoDate(new Date());
  protected readonly date = signal(this.today);
  protected readonly apod = signal<Apod | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly saved = signal(false);

  /** Une vidéo (YouTube, Vimeo) s'affiche dans une iframe : l'URL doit être marquée comme sûre */
  protected readonly videoUrl = computed<SafeResourceUrl | null>(() => {
    const apod = this.apod();
    return apod?.mediaType === 'video'
      ? this.sanitizer.bypassSecurityTrustResourceUrl(apod.url)
      : null;
  });

  ngOnInit(): void {
    this.load(this.today);
  }

  protected onDateChange(value: string): void {
    // Le navigateur laisse taper une date hors bornes : on ignore ce qui sort de l'intervalle
    if (!value || value < this.minDate || value > this.today) return;
    this.load(value);
  }

  protected addFavorite(): void {
    const userId = this.currentUser.currentId();
    const apod = this.apod();
    if (userId === null || !apod) return;
    this.favoriteApi.add(userId, apod.date).subscribe({
      next: () => {
        this.saved.set(true);
        this.snackbar.show('Ajoutée à tes favoris');
      },
      error: (err: HttpErrorResponse) => {
        // 409 : déjà en favori, le bouton passe dans l'état « déjà ajouté »
        if (err.status === 409) this.saved.set(true);
      },
    });
  }

  private load(date: string): void {
    this.date.set(date);
    this.loading.set(true);
    this.error.set(null);
    this.saved.set(false);
    this.apodApi.get(date === this.today ? undefined : date).subscribe({
      next: (apod) => {
        this.apod.set(apod);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.apod.set(null);
        this.loading.set(false);
        this.error.set(
          err.status === 503
            ? "La NASA ne répond pas pour l'instant (503). Réessaie dans quelques minutes."
            : errorMessage(err),
        );
      },
    });
  }

  protected retry(): void {
    this.load(this.date());
  }
}

/** Date locale au format YYYY-MM-DD (toISOString donnerait la date UTC) */
export function localIsoDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
