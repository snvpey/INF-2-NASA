import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AsteroidsPage, syncRangeError } from './asteroids-page';

describe('AsteroidsPage', () => {
  const api = environment.apiUrl;
  const small = {
    id: '3542519', name: '(2026 VB2)', nasaJplUrl: 'https://ssd.jpl.nasa.gov/?sstr=3542519',
    absoluteMagnitude: 25.4, hazardous: false, diameterMinKm: 0.018, diameterMaxKm: 0.041,
  };
  const big = {
    id: '2465633', name: '465633 (2009 JR5)', nasaJplUrl: 'https://ssd.jpl.nasa.gov/?sstr=2465633',
    absoluteMagnitude: 20.4, hazardous: true, diameterMinKm: 0.22, diameterMaxKm: 0.49,
  };
  let http: HttpTestingController;

  async function render() {
    TestBed.configureTestingModule({
      imports: [AsteroidsPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AsteroidsPage);
    fixture.detectChanges();
    http.expectOne(`${api}/asteroids`).flush([small, big]);
    await fixture.whenStable();
    return fixture;
  }

  const names = (el: HTMLElement) =>
    [...el.querySelectorAll('tbody a.name')].map((a) => a.textContent?.trim());

  it('trie par diamètre décroissant puis par nom au clic', async () => {
    const fixture = await render();
    const el = fixture.nativeElement as HTMLElement;
    expect(names(el)).toEqual(['465633 (2009 JR5)', '(2026 VB2)']);
    expect(el.textContent).toContain('220–490');

    el.querySelector<HTMLButtonElement>('th button')!.click();
    await fixture.whenStable();
    expect(names(el)).toEqual(['(2026 VB2)', '465633 (2009 JR5)']);
  });

  it('filtre les potentiellement dangereux via le back', async () => {
    const fixture = await render();
    const toggle = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('.toggle input')!;
    toggle.checked = true;
    toggle.dispatchEvent(new Event('change'));

    http.expectOne(`${api}/asteroids?hazardous=true`).flush([big]);
    await fixture.whenStable();
    expect(names(fixture.nativeElement)).toEqual(['465633 (2009 JR5)']);
  });

  it('synchronise puis recharge la liste', async () => {
    const fixture = await render();
    const el = fixture.nativeElement as HTMLElement;
    el.querySelector<HTMLFormElement>('form.sync')!.dispatchEvent(new Event('submit'));

    const req = http.expectOne((r) => r.method === 'POST' && r.url === `${api}/asteroids/sync`);
    expect(req.request.params.has('start')).toBe(true);
    req.flush(12);
    http.expectOne(`${api}/asteroids`).flush([small, big]);
  });

  it('borne la synchronisation à 7 jours', () => {
    expect(syncRangeError('2026-11-05', '2026-11-11')).toBeNull();
    expect(syncRangeError('2026-11-05', '2026-11-12')).toContain('7 jours');
    expect(syncRangeError('2026-11-05', '2026-11-04')).toContain('après');
  });
});
