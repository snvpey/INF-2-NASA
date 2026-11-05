import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { AuditPage, delayMs, median } from './audit-page';

describe('AuditPage', () => {
  const api = environment.apiUrl;
  const older = { eventType: 'USER_CREATED', userId: 1, occurredAt: '2026-11-02T13:30:10.012Z', processedAt: '2026-11-02T13:30:12.209Z' };
  const newer = { eventType: 'USER_CREATED', userId: 4, occurredAt: '2026-11-05T09:42:07.118Z', processedAt: '2026-11-05T09:42:09.302Z' };

  it('calcule le délai entre émission et traitement', () => {
    expect(delayMs(newer)).toBe(2184);
    expect(median([2184, 2197])).toBe(2190.5);
    expect(median([])).toBeNull();
  });

  it('affiche les événements, le plus récent en premier, avec leur délai', async () => {
    TestBed.configureTestingModule({
      imports: [AuditPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AuditPage);
    fixture.detectChanges();
    http.expectOne(`${api}/users`).flush([
      { id: 4, name: 'Hugo Lefèvre', email: 'hugo@test.fr', createdAt: newer.occurredAt },
    ]);
    http.expectOne(`${api}/audit`).flush([older, newer]);
    await fixture.whenStable();

    const rows = (fixture.nativeElement as HTMLElement).querySelectorAll('tbody tr');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Hugo Lefèvre');
    expect(rows[0].textContent).toMatch(/2[\s ,.]?184/);
    expect(rows[1].textContent).toContain('supprimé');
  });
});
