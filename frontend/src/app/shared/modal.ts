import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Icon } from './icon';

@Component({
  selector: 'app-modal',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div class="backdrop" (click)="closed.emit()" (keydown.escape)="closed.emit()">
        <div class="sheet" role="dialog" aria-modal="true" [attr.aria-label]="title()"
             [style.max-width.px]="width()" (click)="$event.stopPropagation()">
          <header>
            <div>
              <h2>{{ title() }}</h2>
              @if (subtitle()) { <p class="muted">{{ subtitle() }}</p> }
            </div>
            <button class="btn ghost icon" type="button" (click)="closed.emit()" aria-label="Close">
              <app-icon name="x" />
            </button>
          </header>
          <div class="body"><ng-content /></div>
          <footer><ng-content select="[modal-actions]" /></footer>
        </div>
      </div>
    }
  `,
  styles: `
    .backdrop {
      position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 20px;
      background: rgba(16, 38, 36, .42); backdrop-filter: blur(3px); animation: fade .15s ease;
    }
    .sheet {
      width: 100%; background: var(--surface); border-radius: 20px; box-shadow: var(--shadow-lg);
      animation: pop .2s cubic-bezier(.2, .9, .3, 1.2); max-height: calc(100vh - 40px); overflow: auto;
    }
    header { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; padding: 22px 24px 0; }
    header p { margin-top: 4px; }
    .body { padding: 18px 24px; display: flex; flex-direction: column; gap: 14px; }
    footer { display: flex; justify-content: flex-end; gap: 10px; padding: 0 24px 22px; }
    footer:empty { display: none; }
    @keyframes fade { from { opacity: 0; } }
    @keyframes pop { from { opacity: 0; transform: translateY(10px) scale(.98); } }
  `,
})
export class Modal {
  readonly open = input(false);
  readonly title = input('');
  readonly subtitle = input('');
  readonly width = input(520);
  readonly closed = output<void>();
}
