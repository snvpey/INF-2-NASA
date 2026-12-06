import { Routes } from '@angular/router';

// Chaque écran est chargé à la demande (lazy loading).
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'SpaceWatch',
    loadComponent: () => import('./pages/home/home-page').then((m) => m.HomePage),
  },
  {
    path: 'login',
    title: 'Connexion',
    loadComponent: () => import('./pages/login/login-page').then((m) => m.LoginPage),
  },
  {
    path: 'users',
    title: 'Utilisateurs',
    loadComponent: () => import('./pages/users/users-page').then((m) => m.UsersPage),
  },
  {
    path: 'apod',
    title: 'Photo du jour',
    loadComponent: () => import('./pages/apod/apod-page').then((m) => m.ApodPage),
  },
  {
    path: 'asteroids',
    title: 'Astéroïdes',
    loadComponent: () => import('./pages/asteroids/asteroids-page').then((m) => m.AsteroidsPage),
  },
  {
    path: 'asteroids/:id',
    title: 'Astéroïde',
    loadComponent: () =>
      import('./pages/asteroids/asteroid-detail-page').then((m) => m.AsteroidDetailPage),
  },
  {
    path: 'watchlist',
    title: 'Watchlist',
    loadComponent: () => import('./pages/watchlist/watchlist-page').then((m) => m.WatchlistPage),
  },
  {
    path: 'favorites',
    title: 'Favoris',
    loadComponent: () => import('./pages/favorites/favorites-page').then((m) => m.FavoritesPage),
  },
  {
    path: 'notifications',
    title: 'Notifications',
    loadComponent: () =>
      import('./pages/notifications/notifications-page').then((m) => m.NotificationsPage),
  },
  {
    path: 'audit',
    title: "Journal d'audit",
    loadComponent: () => import('./pages/audit/audit-page').then((m) => m.AuditPage),
  },
  { path: '**', redirectTo: '' },
];
