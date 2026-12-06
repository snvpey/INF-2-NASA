import { DecimalPipe } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  OnInit,
  signal,
  viewChildren,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ApodApi, AsteroidApi, FavoriteApi, WatchlistApi } from '../../core/api';
import { CurrentUserService } from '../../core/current-user';
import { Apod, AsteroidSummary } from '../../core/models';
import { NotificationFeed } from '../../core/notification-feed';
import { AiLoader } from '../../ui/ai-loader';
import { Icon, IconName } from '../../ui/icon';
import { Particles } from '../../ui/particles';
import { ShaderBackdrop } from '../../ui/shader-backdrop';
import { Typewriter } from '../../ui/typewriter';

interface Chapter {
  index: string;
  eyebrow: string;
  title: string;
  text: string;
  link: string;
  cta: string;
  media: { kind: 'image' | 'video'; src: string; poster?: string; credit: string };
}

// Médias de la NASA Image and Video Library (domaine public, images-assets.nasa.gov)
const NASA = 'https://images-assets.nasa.gov';
const EARTH_VIDEO = `${NASA}/video/jsc2022m000172_Earth_in_4K_Expedition_65_Edition/jsc2022m000172_Earth_in_4K_Expedition_65_Edition`;

@Component({
  selector: 'app-home-page',
  imports: [RouterLink, DecimalPipe, ShaderBackdrop, Typewriter, Particles, AiLoader, Icon],
  templateUrl: './home-page.html',
  styleUrl: './home-page.scss',
})
export class HomePage implements OnInit {
  private readonly asteroidApi = inject(AsteroidApi);
  private readonly apodApi = inject(ApodApi);
  private readonly watchlistApi = inject(WatchlistApi);
  private readonly favoriteApi = inject(FavoriteApi);
  protected readonly currentUser = inject(CurrentUserService);
  protected readonly feed = inject(NotificationFeed);

  protected readonly words = [
    'qui frôle la Terre.',
    'que la NASA photographie.',
    'que vous suivez.',
  ];

  protected readonly asteroids = signal<AsteroidSummary[]>([]);
  protected readonly loadingAsteroids = signal(true);
  protected readonly apod = signal<Apod | null>(null);
  protected readonly apodFailed = signal(false);
  protected readonly watchCount = signal<number | null>(null);
  protected readonly favoriteCount = signal<number | null>(null);
  protected readonly clock = signal(utcClock());

  protected readonly hazardous = computed(() => this.asteroids().filter((a) => a.hazardous).length);
  protected readonly hazardRatio = computed(() =>
    this.asteroids().length ? this.hazardous() / this.asteroids().length : 0,
  );
  protected readonly largest = computed(() =>
    this.asteroids().reduce<AsteroidSummary | null>(
      (max, a) => (!max || a.diameterMaxKm > max.diameterMaxKm ? a : max),
      null,
    ),
  );
  protected readonly fallbackImage = `${NASA}/image/carina_nebula/carina_nebula~large.jpg`;
  protected readonly apodImage = computed(() => {
    const apod = this.apod();
    return apod && apod.mediaType === 'image' ? apod.url : null;
  });

  protected readonly chapters = computed<Chapter[]>(() => [
    {
      index: '01',
      eyebrow: 'Orbite basse · ISS',
      title: 'La Terre, vue de là-haut',
      text: "Chaque jour, des milliers d'objets croisent l'orbite terrestre. SpaceWatch récupère ceux que la NASA suit avec l'API NeoWs.",
      link: '/asteroids',
      cta: 'Voir les géocroiseurs',
      media: {
        kind: 'video',
        src: `${EARTH_VIDEO}~mobile.mp4`,
        poster: `${EARTH_VIDEO}~large.jpg`,
        credit: 'NASA · Expedition 65, Earth in 4K',
      },
    },
    {
      index: '02',
      eyebrow: 'NeoWs · Near Earth Objects',
      title: 'Des astéroïdes mesurés et classés',
      text: 'Diamètre estimé, magnitude, passages au plus près de la Terre en distances lunaires : un clic pour ouvrir la fiche.',
      link: '/asteroids',
      cta: 'Parcourir les astéroïdes',
      media: {
        kind: 'image',
        src: `${NASA}/image/PIA15384/PIA15384~orig.jpg`,
        credit: 'NASA/JPL-Caltech · Dawn à Vesta',
      },
    },
    {
      index: '03',
      eyebrow: 'APOD · Astronomy Picture of the Day',
      title: this.apod()?.title ?? 'Une image du cosmos par jour',
      text: 'Depuis 1995, la NASA publie chaque jour une photo commentée. Garde tes préférées en favoris.',
      link: '/apod',
      cta: 'Photo du jour',
      media: {
        kind: 'image',
        src: this.apodImage() ?? this.fallbackImage,
        credit: this.apodImage()
          ? `APOD du jour${this.apod()?.copyright ? ' · © ' + this.apod()!.copyright : ''}`
          : 'NASA, ESA, CSA, STScI · Webb, nébuleuse de la Carène',
      },
    },
    {
      index: '04',
      eyebrow: 'Watchlist · Notifications',
      title: 'Ton ciel, sous surveillance',
      text: 'Ajoute un astéroïde à ta watchlist et reçois une notification à chaque événement. Le journal d’audit garde la trace de tout.',
      link: '/watchlist',
      cta: 'Ma watchlist',
      media: {
        kind: 'image',
        src: `${NASA}/image/art002e021278/art002e021278~large.jpg`,
        credit: 'NASA · Artemis II, coucher de Terre depuis Orion',
      },
    },
  ]);
  /** -1 tant qu'aucun chapitre n'est à l'écran : la vidéo ne se charge pas pendant le hero */
  protected readonly activeChapter = signal(-1);
  protected readonly shownChapter = computed(() => Math.max(0, this.activeChapter()));

  private readonly chapterEls = viewChildren<ElementRef<HTMLElement>>('chapter');
  private readonly videoEls = viewChildren<ElementRef<HTMLVideoElement>>('video');

  constructor() {
    const destroyRef = inject(DestroyRef);
    const tick = setInterval(() => this.clock.set(utcClock()), 1000);
    destroyRef.onDestroy(() => clearInterval(tick));

    // Watchlist et favoris de l'utilisateur courant, rechargés s'il change
    effect(() => this.loadUserCounts(this.currentUser.currentId()));

    // La vidéo ne tourne que quand son chapitre est à l'écran
    effect(() => {
      const active = this.activeChapter();
      this.videoEls().forEach((ref) => {
        const video = ref.nativeElement;
        const mine = Number(video.dataset['chapter']) === active;
        if (mine) video.play?.()?.catch(() => undefined);
        else video.pause?.();
      });
    });

    // Le chapitre actif est celui qui traverse le milieu de l'écran
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') return;
      const io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              this.activeChapter.set(Number((entry.target as HTMLElement).dataset['index']));
            }
          }
        },
        { rootMargin: '-50% 0px -50% 0px' },
      );
      this.chapterEls().forEach((ref) => io.observe(ref.nativeElement));
      destroyRef.onDestroy(() => io.disconnect());
    });
  }

  ngOnInit(): void {
    this.asteroidApi.list().subscribe({
      next: (list) => {
        this.asteroids.set(list);
        this.loadingAsteroids.set(false);
      },
      error: () => this.loadingAsteroids.set(false),
    });
    this.apodApi.get().subscribe({
      next: (apod) => this.apod.set(apod),
      error: () => this.apodFailed.set(true),
    });
  }

  protected scrollToStory(): void {
    document.getElementById('story')?.scrollIntoView({ behavior: 'smooth' });
  }

  /** Effet « projecteur » des cartes bento : la lumière suit la souris */
  protected spotlight(event: PointerEvent): void {
    const card = (event.target as HTMLElement).closest<HTMLElement>('.bento-card');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${event.clientX - r.left}px`);
    card.style.setProperty('--my', `${event.clientY - r.top}px`);
  }

  protected readonly tiles: { icon: IconName; label: string; link: string }[] = [
    { icon: 'eye', label: 'Watchlist', link: '/watchlist' },
    { icon: 'heart', label: 'Favoris', link: '/favorites' },
    { icon: 'bell', label: 'Notifications', link: '/notifications' },
  ];

  protected tileValue(label: string): number | null {
    if (label === 'Watchlist') return this.watchCount();
    if (label === 'Favoris') return this.favoriteCount();
    return this.currentUser.currentId() === null ? null : this.feed.unread();
  }

  private loadUserCounts(userId: number | null): void {
    this.watchCount.set(null);
    this.favoriteCount.set(null);
    if (userId === null) return;
    forkJoin({
      watch: this.watchlistApi.list(userId).pipe(catchError(() => of(null))),
      fav: this.favoriteApi.list(userId).pipe(catchError(() => of(null))),
    }).subscribe(({ watch, fav }) => {
      if (this.currentUser.currentId() !== userId) return;
      this.watchCount.set(watch?.length ?? null);
      this.favoriteCount.set(fav?.length ?? null);
    });
  }
}

function utcClock(): string {
  return new Date().toISOString().slice(11, 19);
}
