import { HttpErrorResponse } from '@angular/common/http';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { UserApi } from '../../core/api';
import { CurrentUserService } from '../../core/current-user';
import { User } from '../../core/models';
import { Snackbar } from '../../core/snackbar';
import { Particles } from '../../ui/particles';
import { ShaderBackdrop } from '../../ui/shader-backdrop';

type Step = 'email' | 'welcome' | 'create';

// Écran de connexion (port du « Clerk sign-in » de Motion) : une carte dont la hauteur se
// reforme en ressort entre les étapes, le contenu glisse dans le sens de la navigation.
// L'appli n'a pas d'authentification : « se connecter » choisit l'utilisateur courant de la démo.
@Component({
  selector: 'app-login-page',
  imports: [FormsModule, RouterLink, Particles, ShaderBackdrop],
  templateUrl: './login-page.html',
  styleUrl: './login-page.scss',
})
export class LoginPage implements OnInit {
  private readonly userApi = inject(UserApi);
  private readonly router = inject(Router);
  private readonly snackbar = inject(Snackbar);
  protected readonly currentUser = inject(CurrentUserService);

  /** Page à rouvrir après la connexion (?returnUrl=/favorites) */
  readonly returnUrl = input<string>();

  protected readonly step = signal<Step>('email');
  protected readonly back = signal(false);
  protected readonly email = signal('');
  protected readonly name = signal('');
  protected readonly error = signal<string | null>(null);
  protected readonly shake = signal(0);
  protected readonly busy = signal(false);
  protected readonly found = signal<User | null>(null);
  protected readonly quick = computed(() => this.currentUser.users().slice(0, 5));

  protected readonly height = signal<number | null>(null);
  private readonly inner = viewChild.required<ElementRef<HTMLElement>>('inner');

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const el = this.inner().nativeElement;
      const measure = () => this.height.set(el.offsetHeight);
      measure();
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(measure);
      observer.observe(el);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  ngOnInit(): void {
    this.currentUser.refresh();
  }

  protected initials(name: string): string {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]!.toUpperCase())
      .join('');
  }

  protected go(step: Step, back = false): void {
    this.back.set(back);
    this.error.set(null);
    this.step.set(step);
  }

  protected pick(user: User): void {
    this.found.set(user);
    this.email.set(user.email);
    this.go('welcome');
  }

  protected continueWithEmail(): void {
    const email = this.email().trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      this.fail('Entre une adresse email valide.');
      return;
    }
    const user = this.currentUser.users().find((u) => u.email.toLowerCase() === email);
    if (user) {
      this.pick(user);
    } else {
      this.fail('Aucun compte avec cet email.');
    }
  }

  protected startCreate(): void {
    this.name.set('');
    this.go('create');
  }

  protected create(): void {
    const name = this.name().trim();
    const email = this.email().trim();
    if (!name) return this.fail('Le nom est obligatoire.');
    if (!/^\S+@\S+\.\S+$/.test(email)) return this.fail('Entre une adresse email valide.');
    this.busy.set(true);
    this.userApi.create({ name, email }).subscribe({
      next: (user) => {
        this.busy.set(false);
        this.currentUser.refresh();
        this.currentUser.select(user.id);
        this.snackbar.show(`Compte de ${user.name} créé`);
        // Démo JMS : la notification de bienvenue arrive quelques secondes après
        this.router.navigateByUrl('/notifications');
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(false);
        if (err.status === 409) this.fail(err.error?.message ?? 'Email déjà utilisé.');
      },
    });
  }

  protected enter(): void {
    const user = this.found();
    if (!user) return;
    this.currentUser.select(user.id);
    this.snackbar.show(`Bienvenue, ${user.name}`);
    this.router.navigateByUrl(this.returnUrl() || '/');
  }

  private fail(message: string): void {
    this.error.set(message);
    this.shake.update((n) => n + 1);
  }
}
