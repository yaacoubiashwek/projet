import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { Contract, Payment, Reservation } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { FORMAT } from '../../shared/format';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-my-stay',
  imports: [RouterLink, Icon, FORMAT],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page fade-in">
      <header class="page-head">
        <div>
          <p class="eyebrow">Reservations · contract · rent</p>
          <h1>My stay</h1>
          <p>Everything about your housing, in one place.</p>
        </div>
      </header>

      @if (loading()) {
        <div class="skeleton" style="height:180px"></div>
      } @else {
        <div class="grid two">
          <!-- contract -->
          <section class="card contract">
            @if (contract(); as c) {
              <div class="card-head">
                <h2>Housing contract #{{ c.id }}</h2>
                <span [class]="c.status | badgeClass">{{ c.status | label }}</span>
              </div>
              <div class="hero-room">
                <div class="ico"><app-icon name="door" [size]="26" /></div>
                <div><p class="num">Room {{ c.roomNumber }}</p><p class="ink-2">{{ c.buildingName }}</p></div>
              </div>
              <dl class="kv">
                <dt>Start</dt><dd>{{ c.startDate | day }}</dd>
                <dt>End</dt><dd>{{ c.endDate | day }}</dd>
                <dt>Monthly rent</dt><dd>{{ c.monthlyRent | tnd }}</dd>
                <dt>Signed</dt><dd>{{ c.createdAt | day }}</dd>
                @if (c.closedAt) { <dt>Closed</dt><dd>{{ c.closedAt | day }}</dd> }
              </dl>
            } @else {
              <div class="empty"><div class="empty-icon"><app-icon name="file" /></div>
                <h3>No contract yet</h3><p>A contract is created as soon as a manager approves your request.</p>
                <a class="btn sm primary" routerLink="/student/rooms">Find a room</a></div>
            }
          </section>

          <!-- totals -->
          <section class="card">
            <div class="card-head"><h2>Rent summary</h2></div>
            <div class="totals">
              <div><small>Paid</small><strong class="ok">{{ paid() | tnd }}</strong></div>
              <div><small>Still to pay</small><strong>{{ due() | tnd }}</strong></div>
              <div><small>Overdue</small><strong [class.bad]="late() > 0">{{ late() | tnd }}</strong></div>
            </div>
            <div class="bar" style="margin-top:18px"><i [style.width.%]="pct()"></i></div>
            <p class="muted" style="margin-top:8px">{{ pct() }}% of your rent is paid. Payments are recorded by the residence office.</p>
          </section>
        </div>

        <!-- payments -->
        <section class="card">
          <div class="card-head"><h2>Rent schedule</h2><small>{{ payments().length }} installments</small></div>
          @if (payments().length) {
            <div class="table-wrap">
              <table class="table">
                <thead><tr><th>Month</th><th>Due date</th><th>Amount</th><th>Status</th><th>Paid on</th></tr></thead>
                <tbody>
                  @for (p of payments(); track p.id) {
                    <tr>
                      <td class="cell-main">{{ p.period | period }}</td>
                      <td>{{ p.dueDate | day }}</td>
                      <td class="mono">{{ p.amount | tnd }}</td>
                      <td><span [class]="p.status | badgeClass">{{ p.status | label }}</span></td>
                      <td class="muted">{{ p.paidAt ? (p.paidAt | day) : '—' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          } @else {
            <div class="empty"><p>No installments yet.</p></div>
          }
        </section>

        <!-- reservations -->
        <section class="card">
          <div class="card-head"><h2>My requests</h2></div>
          @if (reservations().length) {
            <div class="stack">
              @for (r of reservations(); track r.id) {
                <div class="req">
                  <div class="ico"><app-icon name="bed" /></div>
                  <div class="grow">
                    <strong>Room {{ r.roomNumber }} · {{ r.buildingName }}</strong>
                    <small>{{ r.startDate | day }} → {{ r.endDate | day }} · sent {{ r.createdAt | ago }}</small>
                    @if (r.decisionNote) { <small class="ink-2">“{{ r.decisionNote }}” — {{ r.decidedBy }}</small> }
                  </div>
                  <span [class]="r.status | badgeClass">{{ r.status | label }}</span>
                  @if (r.status === 'PENDING') {
                    <button class="btn danger sm" [disabled]="busy() === r.id" (click)="cancel(r)">Cancel</button>
                  }
                </div>
              }
            </div>
          } @else {
            <div class="empty"><p>You haven't requested a room yet.</p></div>
          }
        </section>
      }
    </div>
  `,
  styles: `
    .two { grid-template-columns: 1.3fr 1fr; }
    @media (max-width: 900px) { .two { grid-template-columns: 1fr; } }
    .hero-room { display: flex; align-items: center; gap: 16px; padding: 16px; margin-bottom: 18px; border-radius: 14px;
      background: linear-gradient(135deg, var(--brand) 0%, var(--brand-2) 100%); color: #fff; }
    .hero-room .ico { width: 52px; height: 52px; border-radius: 14px; background: rgba(255,255,255,.14); display: grid; place-items: center; }
    .hero-room .ink-2 { color: #cfe6e1; }
    .num { font: 600 26px var(--font-display); }
    .totals { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
    .totals div { display: flex; flex-direction: column; gap: 4px; padding: 14px; border-radius: 12px; background: var(--surface-2); }
    .totals strong { font: 600 20px var(--font-display); }
    .ok { color: var(--success); }
    .bad { color: var(--danger); }
    .req { display: flex; align-items: center; gap: 14px; padding: 14px; border: 1px solid var(--line); border-radius: 14px; }
    .req .ico { width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; background: var(--brand-soft); color: var(--brand); flex: none; }
    .grow { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  `,
})
export class MyStay {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(true);
  protected readonly busy = signal<number | null>(null);
  protected readonly reservations = signal<Reservation[]>([]);
  protected readonly contracts = signal<Contract[]>([]);
  protected readonly payments = signal<Payment[]>([]);

  protected readonly contract = computed<Contract | undefined>(() => this.contracts().find(c => c.status === 'ACTIVE') ?? this.contracts()[0]);
  private sum = (f: (p: Payment) => boolean) => this.payments().filter(f).reduce((n, p) => n + p.amount, 0);
  protected readonly paid = computed(() => this.sum(p => p.status === 'PAID'));
  protected readonly due = computed(() => this.sum(p => p.status === 'UNPAID' || p.status === 'LATE'));
  protected readonly late = computed(() => this.sum(p => p.status === 'LATE'));
  protected readonly pct = computed(() => {
    const total = this.paid() + this.due();
    return total ? Math.round((this.paid() / total) * 100) : 0;
  });

  constructor() {
    this.load();
  }

  protected async cancel(r: Reservation) {
    this.busy.set(r.id);
    try {
      await this.api.cancelReservation(r.id);
      this.toast.success('Request cancelled');
      await this.load();
    } catch (e) {
      this.toast.error(e);
    } finally {
      this.busy.set(null);
    }
  }

  private async load() {
    try {
      const [r, c, p] = await Promise.all([this.api.myReservations(), this.api.myContracts(), this.api.myPayments()]);
      this.reservations.set(r);
      this.contracts.set(c);
      this.payments.set(p);
    } catch (e) {
      this.toast.error(e);
    } finally {
      this.loading.set(false);
    }
  }
}
