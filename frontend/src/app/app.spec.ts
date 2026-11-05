import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { Snackbar } from './core/snackbar';
import { environment } from '../environments/environment';

describe('App', () => {
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  it('affiche la navigation et remplit le sélecteur avec les utilisateurs', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    http.expectOne(`${environment.apiUrl}/users`).flush([
      { id: 1, name: 'Léa Martin', email: 'lea@test.fr', createdAt: '2026-11-02T13:30:10Z' },
    ]);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    const labels = [...el.querySelectorAll('.nav-item .lbl')].map((l) => l.textContent?.trim());
    expect(labels).toEqual([
      'Astéroïdes',
      'Photo du jour',
      'Watchlist',
      'Favoris',
      'Notifications',
      'Utilisateurs',
      "Journal d'audit",
    ]);
    expect(el.querySelector('#current-user')?.textContent).toContain('Léa Martin');
  });

  it('affiche le message de la snackbar', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    http.expectOne(`${environment.apiUrl}/users`).flush([]);
    TestBed.inject(Snackbar).error('Utilisateur introuvable');
    await fixture.whenStable();

    const snack = (fixture.nativeElement as HTMLElement).querySelector('.snack.err');
    expect(snack?.textContent).toContain('Utilisateur introuvable');
  });
});
