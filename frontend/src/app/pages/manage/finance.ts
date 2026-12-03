import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ApiService } from '../../core/api.service';
import { Contract, ContractStatus, Payment, PaymentStatus } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { FORMAT } from '../../shared/format';
import { Icon } from '../../shared/icon';
import { Modal } from '../../shared/modal';

@Component({
  selector: 'app-finance',
  imports: [Icon, Modal, FORMAT],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page fade-in">
      <header class="page-head">
        <div>
          <p class="eyebrow">Contracts · rent tracking</p>
          <h1>Contracts & rent</h1>
          <p>Record payments received at the office and end contracts when a student leaves.</p>
        </div>
        <div class="tabs">
          <button class="tab" [class.on]="tab() === 'payments'" (click)="tab.set('payments')"><app-icon name="wallet" [size]="15" /> Payments</button>
          <button class="tab" [class.on]="tab() === 'contracts'" (click)="tab.set('contracts')"><app-icon name="file" [size]="15" /> Contracts</button>
        </div>
      </header>

      <div class="grid grid-4">
        <div class="card kpi"><span class="kpi-icon"><app-icon name="check" /></span>
          <span class="value">{{ sum('PAID') | tnd }}</span><span class="label">Collected</span></div>
        <div class="card kpi"><span class="kpi-icon info"><app-icon name="clock" /></span>
          <span class="value">{{ sum('UNPAID') | tnd }}</span><span class="label">Upcoming</span></div>
        <div class="card kpi"><span class="kpi-icon danger"><app-icon name="alert" /></span>
          <span class="value">{{ sum('LATE') | tnd }}</span><span class="label">Overdue</span></div>
        <div class="card kpi"><span class="kpi-icon accent"><app-icon name="file" /></span>
          <span class="value">{{ activeContracts() }}</span><span class="label">Active contracts</span></div>
      </div>

      @if (tab() === 'payments') {
        <section class="card">
          <div class="card-head">
            <div class="chips">
              @for (f of payFilters; track f) {
                <button class="chip" [class.on]="payFilter() === f" (click)="payFilter.set(f)">
                  {{ f === 'ALL' ? 'All' : (f | label) }} <span class="count">{{ payCount(f) }}</span></button>
              }
            </div>
          </div>
          @if (!visiblePayments().length) {
            <div class="empty"><div class="empty-icon"><app-icon name="wallet" /></div><p>No installment in this list.</p></div>
          } @else {
            <div class="table-wrap">
              <table class="table">
                <thead><tr><th>Student</th><th>Room</th><th>Month</th><th>Due</th><th>Amount</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  @for (p of visiblePayments(); track p.id) {
                    <tr>
                      <td class="cell-main">{{ contractOf(p)?.studentUsername }}</td>
                      <td>{{ contractOf(p)?.roomNumber }} <span class="cell-sub">{{ contractOf(p)?.buildingName }}</span></td>
                      <td>{{ p.period | period }}</td>
                      <td>{{ p.dueDate | day }}</td>
                      <td class="mono cell-main">{{ p.amount | tnd }}</td>
                      <td><span [class]="p.status | badgeClass">{{ p.status | label }}</span>
                        @if (p.paidAt) { <div class="cell-sub">{{ p.paidAt | day }}</div> }</td>
                      <td class="actions">
                        @if (p.status === 'UNPAID' || p.status === 'LATE') {
                          <button class="btn sm" [disabled]="busy() === p.id" (click)="pay(p)"><app-icon name="check" [size]="15" /> Mark paid</button>
                        }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      } @else {
        <section class="card">
          <div class="card-head">
            <div class="chips">
              @for (f of contractFilters; track f) {
                <button class="chip" [class.on]="contractFilter() === f" (click)="contractFilter.set(f)">
                  {{ f === 'ALL' ? 'All' : (f | label) }}</button>
              }
            </div>
          </div>
          @if (!visibleContracts().length) {
            <div class="empty"><div class="empty-icon"><app-icon name="file" /></div><p>No contract in this list.</p></div>
          } @else {
            <div class="table-wrap">
              <table class="table">
                <thead><tr><th>#</th><th>Student</th><th>Room</th><th>Period</th><th>Rent</th><th>Paid</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  @for (c of visibleContracts(); track c.id) {
                    <tr>
                      <td class="muted">{{ c.id }}</td>
                      <td class="cell-main">{{ c.studentUsername }}</td>
                      <td>{{ c.roomNumber }} <span class="cell-sub">{{ c.buildingName }}</span></td>
                      <td>{{ c.startDate | day:false }} → {{ c.endDate | day }}</td>
                      <td class="mono">{{ c.monthlyRent | tnd }}</td>
                      <td>
                        <div class="bar mini"><i [style.width.%]="progressOf(c).pct"></i></div>
                        <div class="cell-sub">{{ progressOf(c).paid }}/{{ progressOf(c).total }}</div>
                      </td>
                      <td><span [class]="c.status | badgeClass">{{ c.status | label }}</span></td>
                      <td class="actions">
                        @if (c.status === 'ACTIVE') { <button class="btn sm danger" (click)="toEnd.set(c)">End contract</button> }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      }
    </div>

    <app-modal [open]="!!toEnd()" [title]="'End contract #' + toEnd()?.id + '?'" [width]="460" (closed)="toEnd.set(null)">
      <p class="ink-2"><strong>{{ toEnd()?.studentUsername }}</strong> leaves room {{ toEnd()?.roomNumber }}.
        The bed becomes free again, installments not yet due are cancelled, and overdue ones stay owed.</p>
      <div modal-actions>
        <button class="btn ghost" (click)="toEnd.set(null)">Cancel</button>
        <button class="btn danger" [disabled]="busy() !== null" (click)="terminate()">End contract</button>
      </div>
    </app-modal>
  `,
  styles: `.bar.mini { width: 90px; height: 6px; }`,
})
export class Finance {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  protected readonly payFilters: (PaymentStatus | 'ALL')[] = ['LATE', 'UNPAID', 'PAID', 'CANCELLED', 'ALL'];
  protected readonly contractFilters: (ContractStatus | 'ALL')[] = ['ACTIVE', 'TERMINATED', 'EXPIRED', 'ALL'];

  protected readonly tab = signal<'payments' | 'contracts'>('payments');
  protected readonly payFilter = signal<PaymentStatus | 'ALL'>('UNPAID');
  protected readonly contractFilter = signal<ContractStatus | 'ALL'>('ACTIVE');
  protected readonly busy = signal<number | null>(null);
  protected readonly payments = signal<Payment[]>([]);
  protected readonly contracts = signal<Contract[]>([]);
  protected readonly toEnd = signal<Contract | null>(null);

  private readonly byId = computed(() => new Map(this.contracts().map(c => [c.id, c])));
  protected readonly visiblePayments = computed(() =>
    this.payments().filter(p => this.payFilter() === 'ALL' || p.status === this.payFilter()));
  protected readonly visibleContracts = computed(() =>
    this.contracts().filter(c => this.contractFilter() === 'ALL' || c.status === this.contractFilter()));
  protected readonly activeContracts = computed(() => this.contracts().filter(c => c.status === 'ACTIVE').length);

  constructor() {
    this.load();
  }

  protected contractOf(p: Payment) { return this.byId().get(p.contractId); }
  protected payCount(f: PaymentStatus | 'ALL') { return f === 'ALL' ? this.payments().length : this.payments().filter(p => p.status === f).length; }
  protected sum(status: PaymentStatus) { return this.payments().filter(p => p.status === status).reduce((n, p) => n + p.amount, 0); }
  protected progressOf(c: Contract) {
    const ps = this.payments().filter(p => p.contractId === c.id && p.status !== 'CANCELLED');
    const paid = ps.filter(p => p.status === 'PAID').length;
    return { paid, total: ps.length, pct: ps.length ? (paid / ps.length) * 100 : 0 };
  }

  protected async pay(p: Payment) {
    this.busy.set(p.id);
    try {
      await this.api.markPaid(p.id);
      this.toast.success(`${p.amount} TND recorded for ${this.contractOf(p)?.studentUsername ?? 'student'}`);
      await this.load();
    } catch (e) {
      this.toast.error(e);
    } finally {
      this.busy.set(null);
    }
  }

  protected async terminate() {
    const c = this.toEnd();
    if (!c) return;
    this.busy.set(c.id);
    try {
      await this.api.terminate(c.id);
      this.toast.success(`Contract #${c.id} ended, room ${c.roomNumber} has a free bed again`);
      this.toEnd.set(null);
      await this.load();
    } catch (e) {
      this.toast.error(e);
    } finally {
      this.busy.set(null);
    }
  }

  private async load() {
    try {
      const [p, c] = await Promise.all([this.api.payments(), this.api.contracts()]);
      this.payments.set(p);
      this.contracts.set(c);
    } catch (e) {
      this.toast.error(e);
    }
  }
}
