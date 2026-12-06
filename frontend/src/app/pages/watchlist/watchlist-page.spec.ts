import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { CurrentUserService } from '../../core/current-user';
import { WatchlistPage } from './watchlist-page';
import { answerConfirm } from '../../ui/confirm-dialog.testing';

describe('WatchlistPage', () => {
  const api = environment.apiUrl;
  const vk1 = {
    id: '54402267', name: '(2026 VK1)', nasaJplUrl: 'https://ssd.jpl.nasa.gov/?sstr=54402267',
    absoluteMagnitude: 28.9, hazardous: false, diameterMinKm: 0.004, diameterMaxKm: 0.009,
  };
  let http: HttpTestingController;

  async function render(currentUserId: number | null) {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [WatchlistPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(CurrentUserService).select(currentUserId);
    const fixture = TestBed.createComponent(WatchlistPage);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }

  it("demande de choisir un utilisateur s'il n'y en a pas", async () => {
    const fixture = await render(null);
    http.expectNone(() => true);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Connecte-toi pour voir ta watchlist');
  });

  it('liste les astéroïdes suivis et met à jour la liste après un retrait', async () => {
    const fixture = await render(4);
    http.expectOne(`${api}/users/4/watchlist`).flush([vk1]);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('a.name')?.getAttribute('href')).toBe('/asteroids/54402267');

    el.querySelector<HTMLButtonElement>('.link.neg')!.click();
    await answerConfirm();
    http
      .expectOne({ method: 'DELETE', url: `${api}/users/4/watchlist/54402267` })
      .flush(null, { status: 204, statusText: 'No Content' });
    http.expectOne(`${api}/users/4/watchlist`).flush([]);
    await fixture.whenStable();
    expect(el.textContent).toContain('Aucun astéroïde suivi');
  });

  it("recharge quand l'utilisateur courant change", async () => {
    const fixture = await render(4);
    http.expectOne(`${api}/users/4/watchlist`).flush([vk1]);
    TestBed.inject(CurrentUserService).select(1);
    await fixture.whenStable();
    http.expectOne(`${api}/users/1/watchlist`).flush([]);
  });
});
