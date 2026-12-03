import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastService } from './core/toast.service';
import { Icon } from './shared/icon';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <router-outlet />
    <div class="toasts" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [class]="'toast ' + t.kind" (click)="toast.dismiss(t.id)">
          <app-icon [name]="t.kind === 'success' ? 'check' : t.kind === 'error' ? 'alert' : 'sparkle'" />
          <span>{{ t.text }}</span>
        </div>
      }
    </div>
  `,
  styles: `
    .toasts { position: fixed; right: 22px; bottom: 22px; z-index: 100; display: flex; flex-direction: column; gap: 10px; max-width: 420px; }
    .toast {
      display: flex; align-items: flex-start; gap: 10px; padding: 13px 16px; border-radius: 14px; cursor: pointer;
      background: var(--side); color: #fff; box-shadow: var(--shadow-lg); font-weight: 600; font-size: 13.5px;
      animation: slide .25s cubic-bezier(.2,.9,.3,1.2);
    }
    .toast app-icon { margin-top: 1px; }
    .toast.success app-icon { color: #7fd6a3; }
    .toast.error { background: #5a1d19; }
    .toast.error app-icon { color: #ffb4ab; }
    .toast.info app-icon { color: #f0a25e; }
    @keyframes slide { from { opacity: 0; transform: translateY(12px); } }
  `,
})
export class App {
  protected readonly toast = inject(ToastService);
}
