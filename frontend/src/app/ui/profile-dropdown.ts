import { Component, computed, ElementRef, HostListener, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CurrentUserService } from '../core/current-user';
import { NotificationFeed } from '../core/notification-feed';
import { Snackbar } from '../core/snackbar';
import { Icon } from './icon';

// Menu du compte (port du Profile Dropdown de Kokonut UI) : l'avatar ouvre un panneau qui se
// déplie depuis le coin, avec l'utilisateur courant, le changement de compte et l'admin.
@Component({
  selector: 'app-profile-dropdown',
  imports: [RouterLink, Icon],
  template: `
    <button
      class="trigger"
      type="button"
      aria-haspopup="menu"
      [attr.aria-expanded]="open()"
      aria-controls="account-menu"
      (click)="open.set(!open())"
    >
      <span class="avatar" [class.empty]="!user()">{{ initials() }}</span>
      <span class="who">
        <b>{{ user()?.name ?? 'Invité' }}</b>
        <small>{{ user() ? 'Compte courant' : 'Se connecter' }}</small>
      </span>
      @if (feed.unread()) {
        <span class="badge" [attr.aria-label]="feed.unread() + ' notification(s) non lue(s)'">{{
          feed.unread()
        }}</span>
      }
      <app-icon name="chevron" class="chev" [class.up]="open()" />
    </button>

    @if (open()) {
      <div class="panel" id="account-menu" role="menu" (keydown.escape)="open.set(false)">
        <div class="card">
          <span class="avatar big" [class.empty]="!user()">{{ initials() }}</span>
          <div>
            <b>{{ user()?.name ?? 'Aucun utilisateur' }}</b>
            <small>{{ user()?.email ?? 'Choisis un compte pour suivre le ciel' }}</small>
          </div>
        </div>

        @if (others().length) {
          <p class="label">Changer de compte</p>
          @for (u of others(); track u.id; let i = $index) {
            <button
              class="item"
              type="button"
              role="menuitem"
              [style.--i]="i"
              (click)="switchTo(u.id)"
            >
              <span class="avatar small">{{ initialsOf(u.name) }}</span>
              <span class="grow">{{ u.name }}</span>
            </button>
          }
        }

        <p class="label">Mon suivi</p>
        <a class="item" role="menuitem" routerLink="/notifications" (click)="open.set(false)">
          <app-icon name="bell" /><span class="grow">Notifications</span>
          @if (feed.unread()) {
            <span class="badge">{{ feed.unread() }}</span>
          }
        </a>
        <a class="item" role="menuitem" routerLink="/watchlist" (click)="open.set(false)">
          <app-icon name="eye" /><span class="grow">Watchlist</span>
        </a>
        <a class="item" role="menuitem" routerLink="/favorites" (click)="open.set(false)">
          <app-icon name="heart" /><span class="grow">Favoris</span>
        </a>

        <p class="label">Administration</p>
        <a class="item" role="menuitem" routerLink="/users" (click)="open.set(false)">
          <app-icon name="users" /><span class="grow">Utilisateurs</span>
        </a>
        <a class="item" role="menuitem" routerLink="/audit" (click)="open.set(false)">
          <app-icon name="list" /><span class="grow">Journal d'audit</span>
        </a>

        <div class="sep"></div>
        @if (user()) {
          <button class="item neg" type="button" role="menuitem" (click)="logout()">
            <app-icon name="logout" /><span class="grow">Se déconnecter</span>
          </button>
        } @else {
          <a class="item" role="menuitem" routerLink="/login" (click)="open.set(false)">
            <app-icon name="arrow" /><span class="grow">Se connecter</span>
          </a>
        }
      </div>
    }
  `,
  styles: `
    :host {
      position: relative;
      display: block;
    }
    .trigger {
      display: flex;
      align-items: center;
      gap: 10px;
      height: 40px;
      padding: 0 10px 0 4px;
      border: 1px solid var(--border);
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.04);
      cursor: pointer;
      transition:
        background-color 0.2s,
        border-color 0.2s;
      &:hover {
        background: rgba(255, 255, 255, 0.08);
        border-color: var(--control);
      }
    }
    .who {
      display: grid;
      text-align: left;
      line-height: 15px;
      b {
        font-weight: 500;
        font-size: 12.5px;
      }
      small {
        color: var(--faint);
        font-size: 11px;
      }
    }
    .chev {
      color: var(--faint);
      transition: transform 0.3s var(--spring);
      &.up {
        transform: rotate(180deg);
      }
    }
    .avatar {
      display: grid;
      place-items: center;
      width: 32px;
      height: 32px;
      flex: none;
      border-radius: 50%;
      background: linear-gradient(135deg, var(--accent), #1d3f73);
      color: #fff;
      font: 500 12px var(--mono);
      &.empty {
        background: var(--raised);
        color: var(--faint);
      }
      &.big {
        width: 40px;
        height: 40px;
        font-size: 14px;
      }
      &.small {
        width: 22px;
        height: 22px;
        font-size: 10px;
      }
    }
    .badge {
      min-width: 18px;
      height: 18px;
      padding: 0 5px;
      border-radius: 999px;
      background: var(--negative);
      color: #fff;
      font: 11px/18px var(--mono);
      text-align: center;
    }
    .panel {
      position: absolute;
      top: calc(100% + 8px);
      right: 0;
      z-index: 40;
      width: 270px;
      padding: 8px;
      border: 1px solid var(--control);
      border-radius: 14px;
      background: rgba(14, 14, 17, 0.96);
      backdrop-filter: blur(16px);
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
      transform-origin: top right;
      animation: unfold 0.35s var(--spring) both;
    }
    .card {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px;
      margin-bottom: 4px;
      border-radius: 10px;
      background: var(--raised);
      b {
        display: block;
        font-weight: 600;
      }
      small {
        color: var(--muted);
        font-size: 11.5px;
        word-break: break-all;
      }
    }
    .label {
      margin: 10px 10px 4px;
      color: var(--faint);
      font: 10.5px var(--mono);
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }
    .item {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      height: 34px;
      padding: 0 10px;
      border: 0;
      border-radius: 8px;
      background: none;
      color: var(--muted);
      text-align: left;
      cursor: pointer;
      animation: rise 0.35s var(--ease-out) both;
      animation-delay: calc(var(--i, 0) * 30ms + 60ms);
      &:hover,
      &:focus-visible {
        background: var(--raised);
        color: var(--text);
      }
      &.neg {
        color: var(--negative);
      }
    }
    .grow {
      flex: 1;
    }
    .sep {
      height: 1px;
      margin: 6px 4px;
      background: var(--border);
    }
    @keyframes unfold {
      from {
        opacity: 0;
        transform: scale(0.92) translateY(-6px);
        filter: blur(3px);
      }
    }
    @media (max-width: 640px) {
      .who {
        display: none;
      }
    }
  `,
})
export class ProfileDropdown {
  protected readonly currentUser = inject(CurrentUserService);
  protected readonly feed = inject(NotificationFeed);
  private readonly snackbar = inject(Snackbar);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly open = signal(false);
  protected readonly user = this.currentUser.current;
  protected readonly initials = computed(() => {
    const user = this.user();
    return user ? this.initialsOf(user.name) : '?';
  });
  protected readonly others = computed(() =>
    this.currentUser
      .users()
      .filter((u) => u.id !== this.currentUser.currentId())
      .slice(0, 4),
  );

  protected initialsOf(name: string): string {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]!.toUpperCase())
      .join('');
  }

  protected switchTo(id: number): void {
    this.currentUser.select(id);
    this.open.set(false);
    this.snackbar.show(`Connecté en tant que ${this.user()?.name ?? 'utilisateur'}`);
  }

  protected logout(): void {
    this.currentUser.select(null);
    this.open.set(false);
    this.router.navigate(['/login']);
  }

  // Un clic en dehors du menu le referme
  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }
}
