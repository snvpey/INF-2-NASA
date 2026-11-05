import { NgTemplateOutlet } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { CurrentUserService } from './core/current-user';
import { NotificationFeed } from './core/notification-feed';
import { Snackbar } from './core/snackbar';

const BADGE_POLL_MS = 10_000;

interface NavLink {
  path: string;
  label: string;
  icon: string;
}

interface NavGroup {
  label: string;
  links: NavLink[];
}

// Layout : barre latérale (navigation + utilisateur courant), contenu, snackbar.
// Sur téléphone, la barre latérale se replie derrière le bouton Menu.
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NgTemplateOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  protected readonly currentUser = inject(CurrentUserService);
  protected readonly snackbar = inject(Snackbar);
  protected readonly feed = inject(NotificationFeed);
  protected readonly menuOpen = signal(false);

  protected readonly nav: NavGroup[] = [
    {
      label: 'Ciel',
      links: [
        { path: '/asteroids', label: 'Astéroïdes', icon: 'orbit' },
        { path: '/apod', label: 'Photo du jour', icon: 'image' },
      ],
    },
    {
      label: 'Mon suivi',
      links: [
        { path: '/watchlist', label: 'Watchlist', icon: 'eye' },
        { path: '/favorites', label: 'Favoris', icon: 'heart' },
        { path: '/notifications', label: 'Notifications', icon: 'bell' },
      ],
    },
    {
      label: 'Administration',
      links: [
        { path: '/users', label: 'Utilisateurs', icon: 'users' },
        { path: '/audit', label: "Journal d'audit", icon: 'list' },
      ],
    },
  ];

  constructor() {
    // Le menu mobile se referme après chaque navigation
    inject(Router)
      .events.pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => this.menuOpen.set(false));
    // Badge « non lues » du menu, rafraîchi plus lentement que la page Notifications
    this.feed.poll(BADGE_POLL_MS).pipe(takeUntilDestroyed()).subscribe();
  }

  ngOnInit(): void {
    this.currentUser.refresh();
  }

  protected onUserChange(value: string): void {
    this.currentUser.select(value ? Number(value) : null);
  }
}
