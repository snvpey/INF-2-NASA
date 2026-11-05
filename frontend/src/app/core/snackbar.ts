import { Injectable, signal } from '@angular/core';

export interface SnackMessage {
  text: string;
  error: boolean;
}

// Un seul message à la fois, en bas de l'écran, effacé au bout de quelques secondes.
@Injectable({ providedIn: 'root' })
export class Snackbar {
  readonly message = signal<SnackMessage | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  show(text: string, error = false, durationMs = 4000): void {
    this.message.set({ text, error });
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.message.set(null), durationMs);
  }

  error(text: string): void {
    this.show(text, true, 6000);
  }

  dismiss(): void {
    clearTimeout(this.timer);
    this.message.set(null);
  }
}
