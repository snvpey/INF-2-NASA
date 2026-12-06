import { Component, input } from '@angular/core';
import { Icon, IconName } from './icon';

// État vide « pile de fiches » (port du Stacked Empty State de Kokonut UI) : une fiche vierge
// posée sur deux autres en éventail, qui s'écartent au survol. Animation en CSS pur.
// Les boutons passent par <ng-content>, le principal en premier.
@Component({
  selector: 'app-stacked-empty-state',
  imports: [Icon],
  template: `
    <div class="stack" aria-hidden="true">
      <div class="card back left"><span class="line w60"></span><span class="line w40"></span></div>
      <div class="card back right">
        <span class="line w50"></span><span class="line w70"></span>
      </div>
      <div class="card front">
        <span class="tile"><app-icon [name]="icon()" /></span>
        <span class="line w70"></span>
        <span class="line w90"></span>
        <span class="line w40"></span>
      </div>
    </div>
    <p class="title">{{ title() }}</p>
    <p class="desc">{{ description() }}</p>
    <div class="actions"><ng-content /></div>
  `,
  styles: `
    :host {
      display: grid;
      justify-items: center;
      gap: 6px;
      padding: 36px 16px 32px;
      text-align: center;
    }
    .stack {
      position: relative;
      width: 150px;
      height: 112px;
      margin-bottom: 18px;
    }
    .card {
      position: absolute;
      inset: 0;
      display: grid;
      align-content: start;
      gap: 8px;
      padding: 14px;
      border: 1px solid var(--control);
      border-radius: 8px;
      background: var(--raised);
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.35);
      transition: transform 0.45s var(--spring);
    }
    .back {
      background: var(--surface);
      opacity: 0.85;
      align-content: end;
    }
    .left {
      transform: rotate(-8deg) translate(-14px, 4px);
    }
    .right {
      transform: rotate(8deg) translate(14px, 4px);
    }
    .front {
      z-index: 1;
    }
    .tile {
      display: grid;
      place-items: center;
      width: 28px;
      height: 28px;
      margin-bottom: 4px;
      border-radius: 6px;
      background: var(--accent);
      color: #fff;
    }
    .line {
      display: block;
      height: 5px;
      border-radius: 3px;
      background: var(--control);
    }
    .w40 {
      width: 40%;
    }
    .w50 {
      width: 50%;
    }
    .w60 {
      width: 60%;
    }
    .w70 {
      width: 70%;
    }
    .w90 {
      width: 90%;
    }
    :host(:hover) .left {
      transform: rotate(-14deg) translate(-34px, 8px);
    }
    :host(:hover) .right {
      transform: rotate(14deg) translate(34px, 8px);
    }
    :host(:hover) .front {
      transform: translateY(-6px);
    }
    .title {
      font-size: 15px;
      font-weight: 600;
    }
    .desc {
      max-width: 42ch;
      color: var(--muted);
    }
    .actions {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      justify-content: center;
      margin-top: 12px;
    }
    .actions:empty {
      display: none;
    }
  `,
})
export class StackedEmptyState {
  readonly title = input.required<string>();
  readonly description = input('');
  readonly icon = input<IconName>('orbit');
}
