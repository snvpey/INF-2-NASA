import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { UserApi } from '../../core/api';
import { CurrentUserService } from '../../core/current-user';
import { User } from '../../core/models';
import { Snackbar } from '../../core/snackbar';
import { ConfirmDialog } from '../../ui/confirm-dialog';
import { Particles } from '../../ui/particles';

// CRUD des utilisateurs. La liste est celle du sélecteur d'utilisateur courant :
// après chaque modification on la recharge, et le sélecteur suit.
@Component({
  selector: 'app-users-page',
  imports: [ReactiveFormsModule, DatePipe, Particles],
  templateUrl: './users-page.html',
})
export class UsersPage implements OnInit {
  private readonly userApi = inject(UserApi);
  private readonly router = inject(Router);
  private readonly snackbar = inject(Snackbar);
  private readonly confirm = inject(ConfirmDialog);
  protected readonly currentUser = inject(CurrentUserService);

  /** Utilisateur en cours de modification (null = création) */
  protected readonly editing = signal<User | null>(null);
  protected readonly saving = signal(false);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.pattern(/\S/)]],
    email: ['', [Validators.required, Validators.email]],
  });

  ngOnInit(): void {
    this.currentUser.refresh();
  }

  protected edit(user: User): void {
    this.editing.set(user);
    this.form.reset({ name: user.name, email: user.email });
  }

  protected cancel(): void {
    this.editing.set(null);
    this.form.reset();
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const request = this.form.getRawValue();
    const editing = this.editing();
    this.saving.set(true);
    const call = editing
      ? this.userApi.update(editing.id, request)
      : this.userApi.create(request);

    call.subscribe({
      next: (user) => {
        this.saving.set(false);
        this.currentUser.refresh();
        if (editing) {
          this.snackbar.show(`${user.name} a été modifié`);
          this.cancel();
        } else {
          // Démo JMS : le nouvel utilisateur devient courant et on va voir sa notification arriver
          this.currentUser.select(user.id);
          this.snackbar.show(`Compte de ${user.name} créé`);
          this.router.navigate(['/notifications']);
        }
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        if (err.status === 409) {
          this.form.controls.email.setErrors({ conflict: err.error?.message ?? 'Email déjà utilisé' });
        }
      },
    });
  }

  protected async askDelete(user: User): Promise<void> {
    const ok = await this.confirm.ask({
      title: `Supprimer ${user.name} ?`,
      message:
        "Ses favoris, sa watchlist et ses notifications seront supprimés. Le journal d'audit garde ses événements.",
      confirmLabel: `Supprimer ${user.name}`,
      danger: true,
    });
    if (!ok) return;
    this.userApi.delete(user.id).subscribe(() => {
      if (this.editing()?.id === user.id) this.cancel();
      this.snackbar.show(`${user.name} a été supprimé`);
      this.currentUser.refresh();
    });
  }

  protected makeCurrent(user: User): void {
    this.currentUser.select(user.id);
    this.snackbar.show(`${user.name} est maintenant l'utilisateur courant`);
  }
}
