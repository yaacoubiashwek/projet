import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { Contract, Maintenance, Payment, Reservation } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { FORMAT } from '../../shared/format';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-student-home',
  imports: [RouterLink, Icon, FORMAT],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page fade-in">
      <header class="page-head">
        <div>
          <p class="eyebrow">{{ today }}</p>
          <h1>{{ greeting }}, {{ auth.profile()?.firstName || auth.profile()?.username }}</h1>
          <p>Here is where things stand with your residence.</p>
        </div>
        @if (!active() && !loading()) {
          <a class="btn primary lg" routerLink="/student/rooms"><app-icon name="search" /> Find a room</a>
        }
      </header>

      @if (loading()) {
        <div class="grid grid-3"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>
      } @else {
        <!-- journey -->
        <section class="card journey">
          <div class="card-head">
            <h2>Your housing journey</h2>
            @if (current(); as r) { <span [class]="r.status | badgeClass">{{ r.status | label }}</span> }
          </div>
          <ol class="steps">
            @for (s of steps(); track s.label; let i = $index) {
              <li [class.done]="s.state === 'done'" [class.now]="s.state === 'now'" [class.fail]="s.state === 'fail'">
                <span class="dot">
                  @if (s.state === 'done') { <app-icon name="check" [size]="15" [stroke]="2.6" /> }
                  @else if (s.state === 'fail') { <app-icon name="x" [size]="15" [stroke]="2.6" /> }
                  @else { {{ i + 1 }} }
                </span>
                <strong>{{ s.label }}</strong>
                <small>{{ s.hint }}</small>
              </li>
            }
          </ol>
          @if (current()?.decisionNote) {
            <p class="note"><app-icon name="sparkle" /> Manager: “{{ current()?.decisionNote }}”</p>
          }
        </section>

        <div class="grid grid-3">
          <!-- room / contract -->
          <section class="card">
            <div class="card-head"><h3><app-icon name="door" /> My room</h3></div>
            @if (contract(); as c) {
              <p class="big">{{ c.roomNumber }}</p>
              <p class="ink-2">{{ c.buildingName }}</p>
              <div class="divider"></div>
              <dl class="kv">
                <dt>From</dt><dd>{{ c.startDate | day }}</dd>
                <dt>Until</dt><dd>{{ c.endDate | day }}</dd>
                <dt>Monthly rent</dt><dd>{{ c.monthlyRent | tnd }}</dd>
              </dl>
            } @else if (current()?.status === 'PENDING') {
              <p class="big">{{ current()?.roomNumber }}</p>
              <p class="ink-2">{{ current()?.buildingName }} · waiting for approval</p>
            } @else {
              <div class="empty"><div class="empty-icon"><app-icon name="bed" /></div>
                <p>No room yet.</p><a routerLink="/student/rooms" class="btn sm">Browse rooms</a></div>
            }
          </section>

          <!-- rent -->
          <section class="card">
            <div class="card-head">
              <h3><app-icon name="wallet" /> Rent</h3>
              @if (lateCount()) { <span class="badge danger">{{ lateCount() }} late</span> }
            </div>
            @if (nextPayment(); as p) {
              <p class="eyebrow">Next installment · {{ p.period | period }}</p>
              <p class="big">{{ p.amount | tnd }}</p>
              <p class="ink-2">due {{ p.dueDate | day }} <span [class]="p.status | badgeClass">{{ p.status | label }}</span></p>
              <div class="divider"></div>
              <div class="row"><small>{{ paidCount() }} of {{ billable() }} paid</small><span class="spacer"></span>
                <small>{{ paidPct() }}%</small></div>
              <div class="bar"><i [style.width.%]="paidPct()"></i></div>
            } @else if (payments().length) {
              <div class="empty"><div class="empty-icon"><app-icon name="check" /></div><p>All rent is settled.</p></div>
            } @else {
              <div class="empty"><div class="empty-icon"><app-icon name="wallet" /></div><p>Your rent schedule appears once a contract starts.</p></div>
            }
          </section>

          <!-- maintenance -->
          <section class="card">
            <div class="card-head">
              <h3><app-icon name="wrench" /> Maintenance</h3>
              <a routerLink="/student/maintenance" class="btn ghost sm">Open <app-icon name="chevron" [size]="14" /></a>
            </div>
            @if (openIssues().length) {
              <div class="stack">
                @for (m of openIssues().slice(0, 3); track m.id) {
                  <div class="issue">
                    <div><strong>{{ m.category | label }}</strong><small>{{ m.createdAt | ago }}</small></div>
                    <span [class]="m.status | badgeClass">{{ m.status | label }}</span>
                  </div>
                }
              </div>
            } @else {
              <div class="empty"><div class="empty-icon"><app-icon name="shield" /></div>
                <p>No open issue{{ contract() ? '' : ' · available once you live in a room' }}.</p></div>
            }
          </section>
        </div>
      }
    </div>
  `,
  styles: `
    .big { font: 600 34px/1.1 var(--font-display); letter-spacing: -.02em; }
    .steps { list-style: none; margin: 4px 0 0; padding: 0; display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
    .steps li { position: relative; display: flex; flex-direction: column; gap: 4px; padding-top: 44px; }
    .steps li::before { content: ""; position: absolute; top: 16px; left: 40px; right: 8px; height: 2px; background: var(--line); }
    .steps li:last-child::before { display: none; }
    .steps li.done::before { background: var(--brand); }
    .dot { position: absolute; top: 0; left: 0; width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center;
      background: var(--muted-soft); color: var(--ink-3); font-weight: 800; }
    .done .dot { background: var(--brand); color: #fff; }
    .now .dot { background: var(--accent); color: #fff; box-shadow: 0 0 0 6px var(--accent-soft); }
    .fail .dot { background: var(--danger); color: #fff; }
    .steps small { color: var(--ink-3); }
    .note { margin-top: 16px; display: flex; gap: 8px; align-items: center; color: var(--ink-2); font-style: italic; }
    .issue { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 12px; border-radius: 12px; background: var(--surface-2); }
    .issue div { display: flex; flex-direction: column; }
    @media (max-width: 760px) { .steps { grid-template-columns: 1fr 1fr; } }
  `,
})
export class StudentHome {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(true);
  protected readonly reservations = signal<Reservation[]>([]);
  protected readonly contracts = signal<Contract[]>([]);
  protected readonly payments = signal<Payment[]>([]);
  protected readonly issues = signal<Maintenance[]>([]);

  protected readonly today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  protected readonly greeting = (h => (h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'))(new Date().getHours());

  protected readonly current = computed<Reservation | undefined>(() =>
    this.reservations().find(r => r.status === 'PENDING' || r.status === 'APPROVED') ?? this.reservations()[0]);
  protected readonly contract = computed(() => this.contracts().find(c => c.status === 'ACTIVE'));
  protected readonly active = computed(() => !!this.contract() || this.current()?.status === 'PENDING');
  protected readonly billable = computed(() => this.payments().filter(p => p.status !== 'CANCELLED').length);
  protected readonly paidCount = computed(() => this.payments().filter(p => p.status === 'PAID').length);
  protected readonly paidPct = computed(() => (this.billable() ? Math.round((this.paidCount() / this.billable()) * 100) : 0));
  protected readonly lateCount = computed(() => this.payments().filter(p => p.status === 'LATE').length);
  protected readonly nextPayment = computed(() =>
    this.payments().filter(p => p.status === 'UNPAID' || p.status === 'LATE')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0]);
  protected readonly openIssues = computed(() => this.issues().filter(m => m.status !== 'RESOLVED'));

  protected readonly steps = computed(() => {
    const r = this.current();
    const c = this.contract();
    type S = { label: string; hint: string; state: 'done' | 'now' | 'todo' | 'fail' };
    const s: S[] = [
      { label: 'Choose a room', hint: 'Browse free beds', state: 'now' },
      { label: 'Manager review', hint: 'Usually within 48h', state: 'todo' },
      { label: 'Contract signed', hint: 'Rent schedule created', state: 'todo' },
      { label: 'Move in', hint: 'Welcome home', state: 'todo' },
    ];
    if (!r || r.status === 'CANCELLED') return s;
    s[0] = { ...s[0], state: 'done', hint: `Room ${r.roomNumber}` };
    if (r.status === 'PENDING') s[1].state = 'now';
    if (r.status === 'REJECTED') s[1] = { ...s[1], state: 'fail', hint: 'Request declined' };
    if (r.status === 'APPROVED' || r.status === 'COMPLETED') {
      s[1] = { ...s[1], state: 'done', hint: `by ${r.decidedBy ?? 'manager'}` };
      s[2] = { ...s[2], state: 'done', hint: c ? `${c.monthlyRent} TND / month` : 'Closed' };
      const started = c && new Date(c.startDate) <= new Date();
      s[3] = { ...s[3], state: r.status === 'COMPLETED' || started ? 'done' : 'now', hint: c ? `from ${c.startDate}` : 'Stay finished' };
    }
    return s;
  });

  constructor() {
    this.load();
  }

  private async load() {
    try {
      const [r, c, p, m] = await Promise.all([
        this.api.myReservations(), this.api.myContracts(), this.api.myPayments(), this.api.myMaintenance(),
      ]);
      this.reservations.set(r);
      this.contracts.set(c);
      this.payments.set(p);
      this.issues.set(m);
    } catch (e) {
      this.toast.error(e);
    } finally {
      this.loading.set(false);
    }
  }
}
