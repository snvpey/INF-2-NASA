import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { AuditApi } from '../../core/api';
import { CurrentUserService } from '../../core/current-user';
import { AuditEntry } from '../../core/models';
import { AiLoader } from '../../ui/ai-loader';

/** Délai entre l'émission de l'événement et son traitement par le consumer JMS */
export function delayMs(e: AuditEntry): number {
  return Date.parse(e.processedAt) - Date.parse(e.occurredAt);
}

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

@Component({
  selector: 'app-audit-page',
  imports: [DatePipe, DecimalPipe, AiLoader],
  templateUrl: './audit-page.html',
})
export class AuditPage implements OnInit {
  private readonly auditApi = inject(AuditApi);
  private readonly currentUser = inject(CurrentUserService);

  protected readonly entries = signal<AuditEntry[]>([]);
  protected readonly loading = signal(false);
  protected readonly failed = signal(false);
  protected readonly rows = computed(() =>
    [...this.entries()]
      .sort((a, b) => b.processedAt.localeCompare(a.processedAt))
      .map((e) => ({ ...e, delay: delayMs(e), userName: this.userName(e.userId) })),
  );
  protected readonly medianDelay = computed(() => median(this.rows().map((r) => r.delay)));
  protected readonly maxDelay = computed(() =>
    this.rows().length ? Math.max(...this.rows().map((r) => r.delay)) : null,
  );

  ngOnInit(): void {
    this.currentUser.refresh();
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.auditApi.list().subscribe({
      next: (list) => {
        this.entries.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.failed.set(true);
      },
    });
  }

  private userName(id: number): string | null {
    return this.currentUser.users().find((u) => u.id === id)?.name ?? null;
  }
}
