import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { CurrentUserService } from '../../core/current-user';
import { UsersPage } from './users-page';
import { answerConfirm } from '../../ui/confirm-dialog.testing';

describe('UsersPage', () => {
  const api = environment.apiUrl;
  const lea = { id: 1, name: 'Léa Martin', email: 'lea@test.fr', createdAt: '2026-11-02T13:30:10Z' };
  let http: HttpTestingController;

  async function render() {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [UsersPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(UsersPage);
    fixture.detectChanges();
    http.expectOne(`${api}/users`).flush([lea]);
    await fixture.whenStable();
    return fixture;
  }

  function fill(el: HTMLElement, name: string, email: string) {
    const nameInput = el.querySelector<HTMLInputElement>('#user-name')!;
    const emailInput = el.querySelector<HTMLInputElement>('#user-email')!;
    nameInput.value = name;
    nameInput.dispatchEvent(new Event('input'));
    emailInput.value = email;
    emailInput.dispatchEvent(new Event('input'));
    el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
  }

  it('liste les utilisateurs', async () => {
    const fixture = await render();
    expect((fixture.nativeElement as HTMLElement).querySelector('tbody')?.textContent).toContain(
      'Léa Martin',
    );
  });

  it("n'envoie rien si l'email est invalide", async () => {
    const fixture = await render();
    const el = fixture.nativeElement as HTMLElement;
    fill(el, 'Hugo', 'pas-un-email');
    await fixture.whenStable();

    http.expectNone(`${api}/users`);
    expect(el.textContent).toContain("Format d'email invalide");
  });

  it("affiche l'erreur 409 sous le champ email", async () => {
    const fixture = await render();
    const el = fixture.nativeElement as HTMLElement;
    fill(el, 'Léa bis', 'lea@test.fr');
    http
      .expectOne({ method: 'POST', url: `${api}/users` })
      .flush(
        { status: 409, error: 'Conflict', message: 'Email déjà utilisé : lea@test.fr' },
        { status: 409, statusText: 'Conflict' },
      );
    await fixture.whenStable();

    expect(el.querySelector('#user-email-error')?.textContent).toContain('Email déjà utilisé');
  });

  it('après une création, sélectionne le nouvel utilisateur et ouvre les notifications', async () => {
    const fixture = await render();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fill(fixture.nativeElement, 'Hugo Lefèvre', 'hugo@test.fr');
    const hugo = { id: 4, name: 'Hugo Lefèvre', email: 'hugo@test.fr', createdAt: '2026-11-05T09:42:07Z' };
    http.expectOne({ method: 'POST', url: `${api}/users` }).flush(hugo);
    http.expectOne(`${api}/users`).flush([lea, hugo]);

    expect(TestBed.inject(CurrentUserService).currentId()).toBe(4);
    expect(navigate).toHaveBeenCalledWith(['/notifications']);
  });

  it('supprime après confirmation', async () => {
    const fixture = await render();
    const el = fixture.nativeElement as HTMLElement;
    [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === 'Supprimer')!.click();
    expect(document.querySelector('app-confirm-dialog')?.textContent).toContain('Supprimer Léa Martin ?');
    await answerConfirm();

    http.expectOne({ method: 'DELETE', url: `${api}/users/1` }).flush(null, { status: 204, statusText: 'No Content' });
    http.expectOne(`${api}/users`).flush([]);
    await fixture.whenStable();
    expect(el.textContent).toContain('Aucun compte');
  });
});
