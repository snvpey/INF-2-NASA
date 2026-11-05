import { computed, inject, Injectable, signal } from '@angular/core';
import { UserApi } from './api';
import { User } from './models';

const STORAGE_KEY = 'spacewatch.currentUserId';

// Utilisateur « connecté » de la démo : pas d'authentification, on choisit un utilisateur
// dans le sélecteur du header. Le choix est gardé dans le localStorage.
@Injectable({ providedIn: 'root' })
export class CurrentUserService {
  private readonly userApi = inject(UserApi);

  readonly users = signal<User[]>([]);
  readonly currentId = signal<number | null>(readStoredId());
  readonly current = computed(() => this.users().find((u) => u.id === this.currentId()) ?? null);

  /** Recharge la liste du sélecteur ; oublie l'utilisateur courant s'il a été supprimé. */
  refresh(): void {
    this.userApi.list().subscribe((users) => {
      this.users.set(users);
      const id = this.currentId();
      if (id !== null && !users.some((u) => u.id === id)) {
        this.select(null);
      }
    });
  }

  select(id: number | null): void {
    this.currentId.set(id);
    try {
      if (id === null) localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, String(id));
    } catch {
      // localStorage indisponible (navigation privée) : le choix vaut pour la session
    }
  }
}

function readStoredId(): number | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? Number(raw) : null;
  } catch {
    return null;
  }
}
