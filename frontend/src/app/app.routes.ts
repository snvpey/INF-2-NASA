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
  { path: 'asteroids', title: 'Astéroïdes', loadComponent: todo },
  { path: 'asteroids/:id', title: 'Astéroïde', loadComponent: todo },
  { path: 'watchlist', title: 'Watchlist', loadComponent: todo },
  { path: 'favorites', title: 'Favoris', loadComponent: todo },
  { path: 'notifications', title: 'Notifications', loadComponent: todo },
  { path: 'audit', title: "Journal d'audit", loadComponent: todo },
  { path: '**', redirectTo: 'asteroids' },
];
