import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { CurrentUserService } from '../../core/current-user';
import { NotificationFeed } from '../../core/notification-feed';
import { Snackbar } from '../../core/snackbar';
import { NotificationsPage } from './notifications-page';

describe('NotificationsPage', () => {
  const api = environment.apiUrl;
  const url = `${api}/users/4/notifications`;
  const welcome = {
    id: 10,
    message: "Bienvenue Hugo ! Photo du jour : M16 : la nébuleuse de l'Aigle",
    read: false,
    createdAt: '2026-11-05T09:42:09.302Z',
  };
  let http: HttpTestingController;

  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [NotificationsPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(CurrentUserService).select(4);
  });

  afterEach(() => vi.useRealTimers());

  it('rafraîchit toutes les 2 s et affiche la notification dès qu’elle arrive', () => {
    const fixture = TestBed.createComponent(NotificationsPage);
    fixture.detectChanges();
    vi.advanceTimersByTime(0); // timer(0, …) émet au prochain tour
    http.expectOne(url).flush([]);

    vi.advanceTimersByTime(2000);
    http.expectOne(url).flush([welcome]);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.msg')?.textContent).toContain('Bienvenue Hugo');
    expect(TestBed.inject(NotificationFeed).unread()).toBe(1);
  });

  it('arrête le polling quand on quitte la page', () => {
    const fixture = TestBed.createComponent(NotificationsPage);
    fixture.detectChanges();
    vi.advanceTimersByTime(0); // timer(0, …) émet au prochain tour
    http.expectOne(url).flush([]);
    fixture.destroy();

    vi.advanceTimersByTime(6000);
    http.expectNone(url);
  });

  it('marque une notification comme lue', () => {
    const fixture = TestBed.createComponent(NotificationsPage);
    fixture.detectChanges();
    vi.advanceTimersByTime(0); // timer(0, …) émet au prochain tour
    http.expectOne(url).flush([welcome]);
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.link')!.click();
    http
      .expectOne({ method: 'PATCH', url: `${api}/notifications/10/read` })
      .flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();

    expect(TestBed.inject(NotificationFeed).unread()).toBe(0);
    expect((fixture.nativeElement as HTMLElement).querySelector('li.read')).not.toBeNull();
  });

  it("n'ouvre pas de snackbar à chaque échec du polling", () => {
    const fixture = TestBed.createComponent(NotificationsPage);
    fixture.detectChanges();
    vi.advanceTimersByTime(0); // timer(0, …) émet au prochain tour
    http.expectOne(url).flush(null, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();

    expect(TestBed.inject(Snackbar).message()).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('indisponibles');
  });
});
