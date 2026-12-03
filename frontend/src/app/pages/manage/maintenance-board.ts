import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { Maintenance, MaintenanceStatus } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { CATEGORY_ICON, FORMAT } from '../../shared/format';
import { Icon } from '../../shared/icon';
import { Modal } from '../../shared/modal';

const PRIORITY_ORDER = { HIGH: 0, MEDIUM: 1, LOW: 2 } as const;

@Component({
  selector: 'app-maintenance-board',
  imports: [FormsModule, Icon, Modal, FORMAT],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page fade-in">
      <header class="page-head">
        <div>
          <p class="eyebrow">Repairs</p>
          <h1>Maintenance board</h1>
          <p>Start a repair, block the room if it can't be lived in, then mark it resolved.</p>
        </div>
      </header>

      <div class="board">
        @for (col of columns; track col.status) {
          <section class="col">
            <header class="col-head">
              <span class="dot" [attr.data-s]="col.status"></span>
              <h3>{{ col.title }}</h3>
              <span class="count">{{ byStatus(col.status).length }}</span>
            </header>
            <div class="cards">
              @for (m of byStatus(col.status); track m.id) {
                <article class="ticket" [attr.data-p]="m.priority">
                  <div class="row">
                    <span class="cat"><app-icon [name]="icon[m.category]" [size]="16" /> {{ m.category | label }}</span>
                    <span class="spacer"></span>
                    <span [class]="m.priority | badgeClass">{{ m.priority | label }}</span>
                  </div>
                  <p class="desc">{{ m.description }}</p>
                  <div class="row meta">
                    <app-icon name="door" [size]="14" /> Room {{ m.roomNumber }} · {{ m.buildingName }}
                  </div>
                  <div class="row meta">
                    <span class="avatar sm">{{ m.reportedByUsername.slice(0, 2).toUpperCase() }}</span>
                    {{ m.reportedByUsername }} · {{ m.createdAt | ago }}
                    @if (m.blocksRoom && m.status === 'IN_PROGRESS') { <span class="badge warn plain">Room blocked</span> }
                  </div>
                  @if (m.managerComment) { <p class="comment">“{{ m.managerComment }}”</p> }
                  @if (m.status !== 'RESOLVED') {
                    <div class="row acts">
                      @if (m.status === 'OPEN') {
                        <button class="btn sm" (click)="open(m, 'IN_PROGRESS')">Start repair</button>
                      }
                      <button class="btn sm success" (click)="open(m, 'RESOLVED')"><app-icon name="check" [size]="15" /> Resolve</button>
                    </div>
                  }
                </article>
              } @empty {
                <div class="none">Nothing here</div>
              }
            </div>
          </section>
        }
      </div>
    </div>

    <app-modal [open]="!!target()" [width]="480"
               [title]="(next() === 'IN_PROGRESS' ? 'Start repair' : 'Resolve') + ' · room ' + target()?.roomNumber"
               [subtitle]="(target()?.category | label) + ' — ' + target()?.description" (closed)="target.set(null)">
      @if (next() === 'IN_PROGRESS') {
        <label class="check block">
          <input type="checkbox" [(ngModel)]="blocksRoom">
          <span><strong>Block the room during the repair</strong><br>
            <small>No new booking is possible until the problem is resolved.</small></span>
        </label>
      }
      <label class="field"><span>Comment for the student <small>(optional)</small></span>
        <textarea class="input" maxlength="500" [(ngModel)]="comment"
                  [placeholder]="next() === 'IN_PROGRESS' ? 'e.g. Plumber comes tomorrow at 10am' : 'e.g. Pipe replaced'"></textarea>
      </label>
      <div modal-actions>
        <button class="btn ghost" (click)="target.set(null)">Cancel</button>
        <button class="btn" [class.primary]="next() === 'IN_PROGRESS'" [class.success]="next() === 'RESOLVED'"
                [disabled]="saving()" (click)="confirm()">{{ next() === 'IN_PROGRESS' ? 'Start repair' : 'Mark resolved' }}</button>
      </div>
    </app-modal>
  `,
  styles: `
    .board { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; align-items: start; }
    @media (max-width: 1000px) { .board { grid-template-columns: 1fr; } }
    .col { background: #ebe7de; border-radius: 18px; padding: 12px; }
    .col-head { display: flex; align-items: center; gap: 8px; padding: 6px 8px 12px; }
    .col-head .count { margin-left: auto; font-weight: 800; color: var(--ink-3); }
    .dot { width: 10px; height: 10px; border-radius: 50%; background: var(--accent); }
    .dot[data-s="IN_PROGRESS"] { background: var(--info); }
    .dot[data-s="RESOLVED"] { background: var(--success); }
    .cards { display: flex; flex-direction: column; gap: 10px; }
    .ticket { background: var(--surface); border-radius: 14px; padding: 14px; display: flex; flex-direction: column; gap: 8px;
      border: 1px solid var(--line); border-left: 4px solid var(--line-strong); box-shadow: var(--shadow); }
    .ticket[data-p="HIGH"] { border-left-color: var(--danger); }
    .ticket[data-p="MEDIUM"] { border-left-color: var(--warn); }
    .cat { display: inline-flex; align-items: center; gap: 6px; font-weight: 700; font-size: 13px; }
    .desc { color: var(--ink); }
    .meta { gap: 6px; font-size: 12.5px; color: var(--ink-3); flex-wrap: wrap; }
    .avatar.sm { width: 22px; height: 22px; font-size: 10px; }
    .comment { font-size: 12.5px; font-style: italic; color: var(--ink-2); background: var(--surface-2); padding: 8px 10px; border-radius: 10px; }
    .acts { justify-content: flex-end; margin-top: 2px; }
    .none { text-align: center; padding: 22px; color: var(--ink-3); font-size: 13px; border: 1px dashed var(--line-strong); border-radius: 14px; }
    .check.block { align-items: flex-start; padding: 12px 14px; border: 1px solid var(--line); border-radius: 12px; }
    .check.block input { margin-top: 3px; }
  `,
})
export class MaintenanceBoard {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  protected readonly icon = CATEGORY_ICON;

  protected readonly columns: { status: MaintenanceStatus; title: string }[] = [
    { status: 'OPEN', title: 'Reported' },
    { status: 'IN_PROGRESS', title: 'In progress' },
    { status: 'RESOLVED', title: 'Resolved' },
  ];

  protected readonly items = signal<Maintenance[]>([]);
  protected readonly target = signal<Maintenance | null>(null);
  protected readonly next = signal<MaintenanceStatus>('IN_PROGRESS');
  protected readonly saving = signal(false);
  protected blocksRoom = false;
  protected comment = '';

  private readonly sorted = computed(() => [...this.items()].sort((a, b) =>
    PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || a.createdAt.localeCompare(b.createdAt)));

  constructor() {
    this.load();
  }

  protected byStatus(s: MaintenanceStatus) {
    const list = this.sorted().filter(m => m.status === s);
    return s === 'RESOLVED' ? list.slice(-8).reverse() : list;
  }

  protected open(m: Maintenance, next: MaintenanceStatus) {
    this.blocksRoom = m.priority === 'HIGH';
    this.comment = '';
    this.next.set(next);
    this.target.set(m);
  }

  protected async confirm() {
    const m = this.target();
    if (!m) return;
    this.saving.set(true);
    try {
      await this.api.updateMaintenance(m.id, {
        status: this.next(),
        blocksRoom: this.next() === 'IN_PROGRESS' ? this.blocksRoom : undefined,
        comment: this.comment.trim() || undefined,
      });
      this.toast.success(this.next() === 'IN_PROGRESS' ? `Repair started in room ${m.roomNumber}` : `Room ${m.roomNumber}: problem resolved`);
      this.target.set(null);
      await this.load();
    } catch (e) {
      this.toast.error(e);
    } finally {
      this.saving.set(false);
    }
  }

  private async load() {
    try {
      this.items.set(await this.api.maintenance());
    } catch (e) {
      this.toast.error(e);
    }
  }
}
