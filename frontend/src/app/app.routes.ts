import { Routes } from '@angular/router';

// Chaque écran est chargé à la demande (lazy loading).
const todo = () => import('./pages/todo-page').then((m) => m.TodoPage);

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'asteroids' },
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
  { path: 'notifications', title: 'Notifications', loadComponent: todo },
  { path: 'audit', title: "Journal d'audit", loadComponent: todo },
  { path: '**', redirectTo: 'asteroids' },
];
