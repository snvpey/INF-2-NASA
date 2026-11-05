import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { CurrentUserService } from '../../core/current-user';
import { AsteroidDetailPage } from './asteroid-detail-page';

describe('AsteroidDetailPage', () => {
  const api = environment.apiUrl;
  const detail = {
    id: '2465633',
    name: '465633 (2009 JR5)',
    nasaJplUrl: 'https://ssd.jpl.nasa.gov/?sstr=2465633',
    absoluteMagnitude: 20.4,
    hazardous: true,
    diameterMinKm: 0.22,
    diameterMaxKm: 0.49,
    closeApproaches: [
      { approachDate: '2019-11-12', missDistanceKm: 9120000, missDistanceLunar: 23.73, velocityKmh: 60200, orbitingBody: 'Earth' },
      { approachDate: '2099-11-07', missDistanceKm: 6840000, missDistanceLunar: 17.79, velocityKmh: 63900, orbitingBody: 'Earth' },
    ],
  };
  let http: HttpTestingController;

  async function render(currentUserId: number | null) {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [AsteroidDetailPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(CurrentUserService).select(currentUserId);
    const fixture = TestBed.createComponent(AsteroidDetailPage);
    fixture.componentRef.setInput('id', '2465633');
    fixture.detectChanges();
    http.expectOne(`${api}/asteroids/2465633`).flush(detail);
    await fixture.whenStable();
    return fixture;
  }

  it('affiche les caractéristiques, les passages et le lien JPL', async () => {
    const fixture = await render(1);
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('h1')?.textContent).toContain('465633 (2009 JR5)');
    expect(el.querySelectorAll('tbody tr').length).toBe(2);
    expect(el.textContent).toMatch(/17[.,]79/);
    expect(el.querySelector<HTMLAnchorElement>('a.btn')?.href).toContain('ssd.jpl.nasa.gov');
    // Le prochain passage est mis en avant sur la bande lunaire
    expect(el.querySelectorAll('circle.dot').length).toBe(2);
    expect(el.querySelectorAll('circle.dot.next').length).toBe(1);
  });

  it("ajoute l'astéroïde à la watchlist de l'utilisateur courant", async () => {
    const fixture = await render(4);
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.btn.primary')!.click();

    http
      .expectOne({ method: 'POST', url: `${api}/users/4/watchlist/2465633` })
      .flush(null, { status: 201, statusText: 'Created' });
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Dans ta watchlist');
  });

  it('désactive la watchlist sans utilisateur courant', async () => {
    const fixture = await render(null);
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.btn.primary')!;
    expect(button.disabled).toBe(true);
  });
});
