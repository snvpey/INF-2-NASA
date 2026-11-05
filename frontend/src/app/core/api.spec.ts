import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  ApodApi,
  AsteroidApi,
  AuditApi,
  FavoriteApi,
  NotificationApi,
  UserApi,
  WatchlistApi,
} from './api';
import { SILENT_ERRORS } from './error.interceptor';

// Pour chaque service : l'URL appelée, la méthode, le corps envoyé et la réponse renvoyée.
describe('Services API', () => {
  const api = environment.apiUrl;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  describe('UserApi', () => {
    const lea = { id: 1, name: 'Léa Martin', email: 'lea@test.fr', createdAt: '2026-11-02T13:30:10Z' };

    it('liste, lit, crée, modifie et supprime', async () => {
      const users = TestBed.inject(UserApi);

      const list = firstValueFrom(users.list());
      const get = http.expectOne(`${api}/users`);
      expect(get.request.method).toBe('GET');
      get.flush([lea]);
      expect(await list).toEqual([lea]);

      const one = firstValueFrom(users.get(1));
      http.expectOne({ method: 'GET', url: `${api}/users/1` }).flush(lea);
      expect((await one).name).toBe('Léa Martin');

      const created = firstValueFrom(users.create({ name: 'Léa Martin', email: 'lea@test.fr' }));
      const post = http.expectOne({ method: 'POST', url: `${api}/users` });
      expect(post.request.body).toEqual({ name: 'Léa Martin', email: 'lea@test.fr' });
      post.flush(lea, { status: 201, statusText: 'Created' });
      expect((await created).id).toBe(1);

      const updated = firstValueFrom(users.update(1, { name: 'Léa M.', email: 'lea@test.fr' }));
      const put = http.expectOne({ method: 'PUT', url: `${api}/users/1` });
      expect(put.request.body).toEqual({ name: 'Léa M.', email: 'lea@test.fr' });
      put.flush({ ...lea, name: 'Léa M.' });
      expect((await updated).name).toBe('Léa M.');

      const deleted = firstValueFrom(users.delete(1));
      http
        .expectOne({ method: 'DELETE', url: `${api}/users/1` })
        .flush(null, { status: 204, statusText: 'No Content' });
      expect(await deleted).toBeNull();
    });
  });

  describe('ApodApi', () => {
    const apod = {
      date: '2024-01-15', title: 'Titre', explanation: 'Texte', url: 'https://apod.nasa.gov/a.jpg',
      hdUrl: null, mediaType: 'image', copyright: null,
    };

    it("n'envoie pas de date pour la photo du jour", async () => {
      const today = firstValueFrom(TestBed.inject(ApodApi).get());
      const req = http.expectOne(`${api}/apod`);
      expect(req.request.params.keys()).toEqual([]);
      req.flush(apod);
      expect((await today).title).toBe('Titre');
    });

    it('passe la date en paramètre', () => {
      TestBed.inject(ApodApi).get('2024-01-15').subscribe();
      const req = http.expectOne((r) => r.url === `${api}/apod`);
      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('date')).toBe('2024-01-15');
      req.flush(apod);
    });
  });

  describe('AsteroidApi', () => {
    it('filtre les dangereux, lit un détail et synchronise', async () => {
      const asteroids = TestBed.inject(AsteroidApi);

      asteroids.list().subscribe();
      expect(http.expectOne(`${api}/asteroids`).request.params.has('hazardous')).toBe(false);

      asteroids.list(true).subscribe();
      http.expectOne(`${api}/asteroids?hazardous=true`).flush([]);

      const detail = firstValueFrom(asteroids.get('2465633'));
      http
        .expectOne({ method: 'GET', url: `${api}/asteroids/2465633` })
        .flush({ id: '2465633', closeApproaches: [{ approachDate: '2026-11-07', missDistanceLunar: 17.79 }] });
      expect((await detail).closeApproaches[0].missDistanceLunar).toBe(17.79);

      const count = firstValueFrom(asteroids.sync('2026-11-05', '2026-11-11'));
      const sync = http.expectOne((r) => r.url === `${api}/asteroids/sync`);
      expect(sync.request.method).toBe('POST');
      expect(sync.request.params.get('start')).toBe('2026-11-05');
      expect(sync.request.params.get('end')).toBe('2026-11-11');
      sync.flush(12);
      expect(await count).toBe(12);
    });
  });

  describe('WatchlistApi', () => {
    it('liste, ajoute et retire un astéroïde', () => {
      const watchlist = TestBed.inject(WatchlistApi);
      watchlist.list(4).subscribe();
      http.expectOne({ method: 'GET', url: `${api}/users/4/watchlist` }).flush([]);

      watchlist.add(4, '2465633').subscribe();
      const post = http.expectOne({ method: 'POST', url: `${api}/users/4/watchlist/2465633` });
      expect(post.request.body).toBeNull();
      post.flush(null, { status: 201, statusText: 'Created' });

      watchlist.remove(4, '2465633').subscribe();
      http
        .expectOne({ method: 'DELETE', url: `${api}/users/4/watchlist/2465633` })
        .flush(null, { status: 204, statusText: 'No Content' });
    });
  });

  describe('FavoriteApi', () => {
    it('envoie la date dans le corps', async () => {
      const favorites = TestBed.inject(FavoriteApi);
      const saved = firstValueFrom(favorites.add(4, '2026-11-05'));
      const post = http.expectOne({ method: 'POST', url: `${api}/users/4/favorites` });
      expect(post.request.body).toEqual({ date: '2026-11-05' });
      post.flush({ id: 8, apodDate: '2026-11-05', title: 'M16', imageUrl: 'u', mediaType: 'image', savedAt: 's' });
      expect((await saved).id).toBe(8);

      favorites.list(4).subscribe();
      http.expectOne({ method: 'GET', url: `${api}/users/4/favorites` }).flush([]);

      favorites.remove(4, 8).subscribe();
      http
        .expectOne({ method: 'DELETE', url: `${api}/users/4/favorites/8` })
        .flush(null, { status: 204, statusText: 'No Content' });
    });
  });

  describe('NotificationApi', () => {
    it('liste (en silencieux pour le polling) et marque comme lu', () => {
      const notifications = TestBed.inject(NotificationApi);

      notifications.list(4).subscribe();
      expect(http.expectOne(`${api}/users/4/notifications`).request.context.get(SILENT_ERRORS)).toBe(false);

      notifications.list(4, true).subscribe();
      const polled = http.expectOne(`${api}/users/4/notifications`);
      expect(polled.request.context.get(SILENT_ERRORS)).toBe(true);
      polled.flush([]);

      notifications.markRead(10).subscribe();
      http
        .expectOne({ method: 'PATCH', url: `${api}/notifications/10/read` })
        .flush(null, { status: 204, statusText: 'No Content' });
    });
  });

  describe('AuditApi', () => {
    it('lit le journal', async () => {
      const entry = { eventType: 'USER_CREATED', userId: 4, occurredAt: 'a', processedAt: 'b' };
      const list = firstValueFrom(TestBed.inject(AuditApi).list());
      http.expectOne({ method: 'GET', url: `${api}/audit` }).flush([entry]);
      expect(await list).toEqual([entry]);
    });
  });
});
