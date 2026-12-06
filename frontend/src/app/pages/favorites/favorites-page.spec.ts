import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { CurrentUserService } from '../../core/current-user';
import { FavoritesPage } from './favorites-page';
import { answerConfirm } from '../../ui/confirm-dialog.testing';

describe('FavoritesPage', () => {
  const api = environment.apiUrl;
  const orion = { id: 7, apodDate: '2026-11-02', title: "La grande nébuleuse d'Orion", imageUrl: 'https://apod.nasa.gov/orion.jpg', mediaType: 'image', savedAt: '2026-11-05T09:53:00Z' };
  const m16 = { id: 8, apodDate: '2026-11-05', title: "M16 : la nébuleuse de l'Aigle", imageUrl: 'https://apod.nasa.gov/m16.jpg', mediaType: 'image', savedAt: '2026-11-05T09:51:00Z' };
  let http: HttpTestingController;

  async function render() {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [FavoritesPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(CurrentUserService).select(4);
    const fixture = TestBed.createComponent(FavoritesPage);
    fixture.detectChanges();
    await fixture.whenStable();
    http.expectOne(`${api}/users/4/favorites`).flush([orion, m16]);
    await fixture.whenStable();
    return fixture;
  }

  it('affiche les miniatures, la plus récente photo en premier', async () => {
    const fixture = await render();
    const titles = [...(fixture.nativeElement as HTMLElement).querySelectorAll('.cap b')].map((b) => b.textContent);
    expect(titles).toEqual(["M16 : la nébuleuse de l'Aigle", "La grande nébuleuse d'Orion"]);
  });

  it('retire un favori et recharge la grille', async () => {
    const fixture = await render();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.link.neg')!.click();
    await answerConfirm();
    http
      .expectOne({ method: 'DELETE', url: `${api}/users/4/favorites/8` })
      .flush(null, { status: 204, statusText: 'No Content' });
    http.expectOne(`${api}/users/4/favorites`).flush([orion]);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('.thumb').length).toBe(1);
  });
});
