import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { CurrentUserService } from './core/current-user';
import { NotificationFeed } from './core/notification-feed';
import { Cursor } from './ui/cursor';
import { Icon, IconName } from './ui/icon';
import { MorphicNavbar, NavbarItem } from './ui/morphic-navbar';
import { PageLoader } from './ui/page-loader';
import { ProfileDropdown } from './ui/profile-dropdown';
import { StatusIsland } from './ui/status-island';

const BADGE_POLL_MS = 10_000;

interface NavLink extends NavbarItem {
  icon: IconName;
}

/** Pages plein écran : pas de marge, le header flotte par-dessus */
const FULL_BLEED = ['/', '/login'];

// Layout : header fixe (navbar scindée + menu du compte), contenu, status island en bas.
// Sur téléphone, la navbar laisse la place à un menu plein écran.
@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MorphicNavbar,
    ProfileDropdown,
    StatusIsland,
    PageLoader,
    Cursor,
    Icon,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  protected readonly currentUser = inject(CurrentUserService);
  protected readonly feed = inject(NotificationFeed);
  protected readonly menuOpen = signal(false);
  protected readonly scrolled = signal(false);

  protected readonly nav: NavLink[] = [
    { path: '/', label: 'Accueil', icon: 'home' },
    { path: '/asteroids', label: 'Astéroïdes', icon: 'orbit' },
    { path: '/apod', label: 'Photo du jour', icon: 'image' },
    { path: '/watchlist', label: 'Watchlist', icon: 'eye' },
    { path: '/favorites', label: 'Favoris', icon: 'heart' },
  ];
  /** Liens du menu mobile : la navigation, puis le suivi et l'admin (dans le menu compte sur grand écran) */
  protected readonly mobileNav: NavLink[] = [
    ...this.nav,
    { path: '/notifications', label: 'Notifications', icon: 'bell' },
    { path: '/users', label: 'Utilisateurs', icon: 'users' },
    { path: '/audit', label: "Journal d'audit", icon: 'list' },
  ];

  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects.split(/[?#]/)[0]),
    ),
    { initialValue: '/' },
  );
  protected readonly fullBleed = computed(() => FULL_BLEED.includes(this.url()));

  constructor() {
    // Le menu mobile se referme après chaque navigation
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.menuOpen.set(false));
    // Badge « non lues », rafraîchi plus lentement que la page Notifications
    this.feed.poll(BADGE_POLL_MS).pipe(takeUntilDestroyed()).subscribe();

    // Le header devient opaque dès qu'on a quitté le haut de la page
    const onScroll = () => this.scrolled.set(scrollY > 24);
    addEventListener('scroll', onScroll, { passive: true });
    inject(DestroyRef).onDestroy(() => removeEventListener('scroll', onScroll));
  }

  ngOnInit(): void {
    this.currentUser.refresh();
  }
}
