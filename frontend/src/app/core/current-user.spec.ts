import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { CurrentUserService } from './current-user';

describe('CurrentUserService', () => {
  let service: CurrentUserService;
  let http: HttpTestingController;
  const users = [
    { id: 1, name: 'Léa Martin', email: 'lea@test.fr', createdAt: '2026-11-02T13:30:10Z' },
    { id: 2, name: 'Karim Benali', email: 'karim@test.fr', createdAt: '2026-11-03T08:08:22Z' },
  ];

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(CurrentUserService);
    http = TestBed.inject(HttpTestingController);
  });

  it("garde l'utilisateur choisi et le retrouve dans la liste", () => {
    service.refresh();
    http.expectOne(`${environment.apiUrl}/users`).flush(users);

    service.select(2);

    expect(service.current()?.name).toBe('Karim Benali');
    expect(localStorage.getItem('spacewatch.currentUserId')).toBe('2');
  });

  it("oublie l'utilisateur courant s'il a été supprimé", () => {
    service.select(3);
    service.refresh();
    http.expectOne(`${environment.apiUrl}/users`).flush(users);

    expect(service.currentId()).toBeNull();
    expect(service.current()).toBeNull();
  });
});
