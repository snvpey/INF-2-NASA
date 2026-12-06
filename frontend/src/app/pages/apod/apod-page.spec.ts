import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { CurrentUserService } from '../../core/current-user';
import { ApodPage, localIsoDate } from './apod-page';

describe('ApodPage', () => {
  const api = environment.apiUrl;
  const apod = {
    date: '2026-11-05',
    title: 'M16 : la nébuleuse de l’Aigle',
    explanation: 'Une pouponnière d’étoiles.',
    url: 'https://apod.nasa.gov/apod/image/m16.jpg',
    hdUrl: null,
    mediaType: 'image',
    copyright: 'ESO',
  };
  let http: HttpTestingController;

  async function render(currentUserId: number | null) {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [ApodPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(CurrentUserService).select(currentUserId);
    const fixture = TestBed.createComponent(ApodPage);
    fixture.detectChanges();
    return fixture;
  }

  it('affiche la photo du jour', async () => {
    const fixture = await render(1);
    http.expectOne(`${api}/apod`).flush(apod);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h2')?.textContent).toContain('nébuleuse');
    expect(el.querySelector('img')?.getAttribute('src')).toBe(apod.url);
    expect(el.textContent).toContain('© ESO');
  });

  it('affiche une vidéo dans une iframe', async () => {
    const fixture = await render(1);
    http
      .expectOne(`${api}/apod`)
      .flush({ ...apod, mediaType: 'video', url: 'https://www.youtube.com/embed/abc' });
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelector('iframe')).not.toBeNull();
  });

  it('borne le sélecteur de date entre le 16/06/1995 et aujourd’hui', async () => {
    const fixture = await render(1);
    http.expectOne(`${api}/apod`).flush(apod);
    await fixture.whenStable();

    const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('#apod-date')!;
    expect(input.min).toBe('1995-06-16');
    expect(input.max).toBe(localIsoDate(new Date()));

    input.value = '2024-01-15';
    input.dispatchEvent(new Event('change'));
    http.expectOne(`${api}/apod?date=2024-01-15`).flush({ ...apod, date: '2024-01-15' });
  });

  it('affiche un message clair si la NASA est indisponible (503)', async () => {
    const fixture = await render(1);
    http
      .expectOne(`${api}/apod`)
      .flush(
        { status: 503, error: 'Service Unavailable', message: 'NASA indisponible' },
        { status: 503, statusText: 'Service Unavailable' },
      );
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('La NASA ne répond pas');
  });

  it("désactive l'ajout aux favoris sans utilisateur courant", async () => {
    const fixture = await render(null);
    http.expectOne(`${api}/apod`).flush(apod);
    await fixture.whenStable();

    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.btn.primary')!;
    expect(button.disabled).toBe(true);
  });

  it("ajoute la photo aux favoris de l'utilisateur courant", async () => {
    const fixture = await render(4);
    http.expectOne(`${api}/apod`).flush(apod);
    await fixture.whenStable();

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.btn.primary')!.click();
    const req = http.expectOne({ method: 'POST', url: `${api}/users/4/favorites` });
    expect(req.request.body).toEqual({ date: '2026-11-05' });
    req.flush({ id: 1, apodDate: '2026-11-05', title: apod.title, imageUrl: apod.url, mediaType: 'image', savedAt: '2026-11-05T10:00:00Z' });
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Dans tes favoris');
  });
});
