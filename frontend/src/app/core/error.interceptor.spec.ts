import { HttpClient, HttpContext, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { errorInterceptor, SILENT_ERRORS } from './error.interceptor';
import { Snackbar } from './snackbar';

describe('errorInterceptor', () => {
  let http: HttpTestingController;
  let client: HttpClient;
  let snackbar: Snackbar;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    client = TestBed.inject(HttpClient);
    snackbar = TestBed.inject(Snackbar);
  });

  it('affiche le message renvoyé par le back et relaie l’erreur', () => {
    let status = 0;
    client.get('/users/99').subscribe({ error: (e) => (status = e.status) });
    http
      .expectOne('/users/99')
      .flush(
        { status: 404, error: 'Not Found', message: 'Utilisateur introuvable : 99', timestamp: '' },
        { status: 404, statusText: 'Not Found' },
      );

    expect(snackbar.message()).toEqual({ text: 'Utilisateur introuvable : 99', error: true });
    expect(status).toBe(404);
  });

  it('explique un back injoignable', () => {
    client.get('/apod').subscribe({ error: () => undefined });
    http.expectOne('/apod').error(new ProgressEvent('error'), { status: 0 });

    expect(snackbar.message()?.text).toContain('Serveur injoignable');
  });

  it('se tait pour une requête marquée silencieuse', () => {
    client
      .get('/users/4/notifications', { context: new HttpContext().set(SILENT_ERRORS, true) })
      .subscribe({ error: () => undefined });
    http.expectOne('/users/4/notifications').flush(null, { status: 404, statusText: 'Not Found' });

    expect(snackbar.message()).toBeNull();
  });
});
