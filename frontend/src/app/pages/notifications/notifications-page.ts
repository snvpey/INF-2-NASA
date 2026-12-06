import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NotificationFeed } from '../../core/notification-feed';
import { CurrentUserService } from '../../core/current-user';
import { AppNotification } from '../../core/models';
import { RouterLink } from '@angular/router';
import { StackedEmptyState } from '../../ui/stacked-empty-state';

/** Fréquence du polling : la notification JMS apparaît environ 2 s après la création */
export const NOTIFICATION_POLL_MS = 2000;

@Component({
  selector: 'app-notifications-page',
  imports: [DatePipe, RouterLink, StackedEmptyState],
  templateUrl: './notifications-page.html',
  styleUrl: './notifications-page.scss',
})
export class NotificationsPage {
  protected readonly feed = inject(NotificationFeed);
  protected readonly currentUser = inject(CurrentUserService);
  protected readonly pollSeconds = NOTIFICATION_POLL_MS / 1000;
  protected readonly sorted = computed(() =>
    [...this.feed.notifications()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  );

  constructor() {
    // Le polling s'arrête tout seul quand on quitte la page
    this.feed.poll(NOTIFICATION_POLL_MS).pipe(takeUntilDestroyed()).subscribe();
  }

  protected markRead(n: AppNotification): void {
    this.feed.markRead(n.id).subscribe();
  }

  protected markAllRead(): void {
    for (const n of this.feed.notifications()) {
      if (!n.read) this.markRead(n);
    }
  }
}
