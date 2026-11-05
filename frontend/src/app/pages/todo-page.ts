import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';

// Page provisoire pour les routes dont l'écran n'est pas encore fait (SCRUM-37 à 41).
@Component({
  selector: 'app-todo-page',
  template: `
    <div class="page">
      <div class="title-row">
        <div>
          <h1>{{ title() }}</h1>
          <p class="sub">Cet écran arrive dans un prochain ticket.</p>
        </div>
      </div>
      <section class="panel"><div class="empty">Écran à venir.</div></section>
    </div>
  `,
})
export class TodoPage {
  readonly title = toSignal(inject(ActivatedRoute).title.pipe(map((t) => t ?? 'SpaceWatch')), {
    initialValue: 'SpaceWatch',
  });
}
