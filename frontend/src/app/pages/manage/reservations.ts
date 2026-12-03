import { LowerCasePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { Reservation, ReservationStatus } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { FORMAT } from '../../shared/format';
import { Icon } from '../../shared/icon';
import { Modal } from '../../shared/modal';

type Filter = ReservationStatus | 'ALL';

@Component({
  selector: 'app-reservations',
  imports: [FormsModule, LowerCasePipe, Icon, Modal, FORMAT],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page fade-in">
      <header class="page-head">
        <div>
          <p class="eyebrow">Room requests</p>
          <h1>Reservations</h1>
          <p>Approving a request assigns the bed and creates the contract with its rent schedule.</p>
        </div>
        <div class="search">
          <app-icon name="search" />
          <input class="input" placeholder="Search student or room" [ngModel]="query()" (ngModelChange)="query.set($event)">
        </div>
      </header>

      <div class="chips">
        @for (f of filters; track f) {
          <button class="chip" [class.on]="filter() === f" (click)="filter.set(f)">
            {{ f === 'ALL' ? 'All' : (f | label) }} <span class="count">{{ countOf(f) }}</span>
          </button>
        }
      </div>

      <section class="card">
        @if (loading()) {
          <div class="skeleton"></div>
        } @else if (!visible().length) {
          <div class="empty"><div class="empty-icon"><app-icon name="inbox" /></div><h3>Nothing here</h3>
            <p>No {{ filter() === 'ALL' ? '' : (filter() | label | lowercase) }} reservation.</p></div>
        } @else {
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Student</th><th>Room</th><th>Period</th><th>Requested</th><th>Status</th><th></th></tr></thead>
              <tbody>
                @for (r of visible(); track r.id) {
                  <tr>
                    <td>
                      <div class="row">
                        <span class="avatar">{{ r.studentUsername.slice(0, 2).toUpperCase() }}</span>
                        <div><div class="cell-main">{{ r.studentUsername }}</div>
                          @if (r.studentNote) { <div class="cell-sub note" [title]="r.studentNote">“{{ r.studentNote }}”</div> }</div>
                      </div>
                    </td>
                    <td><div class="cell-main">{{ r.roomNumber }}</div><div class="cell-sub">{{ r.buildingName }}</div></td>
                    <td>{{ r.startDate | day:false }} → {{ r.endDate | day }}</td>
                    <td class="muted">{{ r.createdAt | ago }}</td>
                    <td>
                      <span [class]="r.status | badgeClass">{{ r.status | label }}</span>
                      @if (r.decidedBy) { <div class="cell-sub">by {{ r.decidedBy }}</div> }
                    </td>
                    <td class="actions">
                      @if (r.status === 'PENDING') {
                        <button class="btn sm danger" (click)="open(r, false)">Reject</button>
                        <button class="btn sm success" (click)="open(r, true)"><app-icon name="check" [size]="15" /> Approve</button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    </div>

    <app-modal [open]="!!target()" [title]="(approving() ? 'Approve' : 'Reject') + ' request #' + target()?.id"
               [subtitle]="target()?.studentUsername + ' → room ' + target()?.roomNumber + ', ' + target()?.buildingName"
               (closed)="target.set(null)">
      @if (approving()) {
        <p class="ink-2">The bed is assigned immediately. A contract and one rent installment per month are created,
          and the student is notified through RabbitMQ.</p>
      } @else {
        <p class="ink-2">The student will be able to request another room.</p>
      }
      <label class="field"><span>Note for the student <small>(optional)</small></span>
        <textarea class="input" maxlength="500" [(ngModel)]="note"
                  [placeholder]="approving() ? 'e.g. Welcome! Keys at the front desk from 9am.' : 'e.g. Room reserved for exchange students.'"></textarea>
      </label>
      <div modal-actions>
        <button class="btn ghost" (click)="target.set(null)">Cancel</button>
        <button class="btn" [class.success]="approving()" [class.danger]="!approving()" [disabled]="saving()" (click)="confirm()">
          {{ approving() ? 'Approve' : 'Reject' }}
        </button>
      </div>
    </app-modal>
  `,
  styles: `
    .search { position: relative; width: 280px; }
    .search app-icon { position: absolute; left: 12px; top: 11px; color: var(--ink-3); }
    .search .input { padding-left: 38px; }
    .note { max-width: 240px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-style: italic; }
  `,
})
export class Reservations {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  protected readonly filters: Filter[] = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'COMPLETED', 'ALL'];
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly all = signal<Reservation[]>([]);
  protected readonly filter = signal<Filter>('PENDING');
  protected readonly query = signal('');
  protected readonly target = signal<Reservation | null>(null);
  protected readonly approving = signal(true);
  protected note = '';

  protected readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.all()
      .filter(r => this.filter() === 'ALL' || r.status === this.filter())
      .filter(r => !q || r.studentUsername.toLowerCase().includes(q) || r.roomNumber.toLowerCase().includes(q)
        || r.buildingName.toLowerCase().includes(q));
  });

  constructor() {
    this.load();
  }

  protected countOf(f: Filter): number {
    return f === 'ALL' ? this.all().length : this.all().filter(r => r.status === f).length;
  }

  protected open(r: Reservation, approve: boolean) {
    this.note = '';
    this.approving.set(approve);
    this.target.set(r);
  }

  protected async confirm() {
    const r = this.target();
    if (!r) return;
    this.saving.set(true);
    try {
      const note = this.note.trim() || undefined;
      await (this.approving() ? this.api.approve(r.id, note) : this.api.reject(r.id, note));
      this.toast.success(this.approving() ? `Room ${r.roomNumber} assigned to ${r.studentUsername}` : 'Request rejected');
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
      this.all.set(await this.api.reservations());
    } catch (e) {
      this.toast.error(e);
    } finally {
      this.loading.set(false);
    }
  }
}
