import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { Building, Maintenance, Payment, Reservation, Room } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { CATEGORY_ICON, FORMAT } from '../../shared/format';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-overview',
  imports: [RouterLink, Icon, FORMAT],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page fade-in">
      <header class="page-head">
        <div>
          <p class="eyebrow">Residence overview</p>
          <h1>Hello {{ auth.profile()?.firstName || auth.profile()?.username }}</h1>
          <p>What needs your attention today.</p>
        </div>
        <button class="btn" [disabled]="running()" (click)="runJob()">
          <app-icon name="refresh" /> Run daily check
        </button>
      </header>

      @if (loading()) {
        <div class="grid grid-4">@for (i of [1,2,3,4]; track i) { <div class="skeleton"></div> }</div>
      } @else {
        <div class="grid grid-4">
          <div class="card kpi">
            <span class="kpi-icon"><app-icon name="bed" /></span>
            <span class="value">{{ occupancy() }}%</span>
            <span class="label">Occupancy · {{ occupied() }}/{{ capacity() }} beds</span>
            <div class="bar"><i [style.width.%]="occupancy()"></i></div>
          </div>
          <a class="card kpi link" routerLink="/manage/reservations">
            <span class="kpi-icon accent"><app-icon name="inbox" /></span>
            <span class="value">{{ pending().length }}</span>
            <span class="label">Requests waiting</span>
          </a>
          <a class="card kpi link" routerLink="/manage/finance">
            <span class="kpi-icon danger"><app-icon name="wallet" /></span>
            <span class="value">{{ lateAmount() | tnd }}</span>
            <span class="label">{{ late().length }} late installment{{ late().length === 1 ? '' : 's' }}</span>
          </a>
          <a class="card kpi link" routerLink="/manage/maintenance">
            <span class="kpi-icon info"><app-icon name="wrench" /></span>
            <span class="value">{{ openIssues().length }}</span>
            <span class="label">Open repairs · {{ urgent().length }} urgent</span>
          </a>
        </div>

        <div class="grid split">
          <section class="card">
            <div class="card-head">
              <h2>Waiting for a decision</h2>
              <a routerLink="/manage/reservations" class="btn ghost sm">All requests <app-icon name="chevron" [size]="14" /></a>
            </div>
            @if (pending().length) {
              <div class="stack">
                @for (r of pending().slice(0, 5); track r.id) {
                  <div class="req">
                    <span class="avatar">{{ r.studentUsername.slice(0, 2).toUpperCase() }}</span>
                    <div class="grow">
                      <strong>{{ r.studentUsername }} <span class="muted">→</span> Room {{ r.roomNumber }}</strong>
                      <small>{{ r.buildingName }} · {{ r.startDate | day:false }} – {{ r.endDate | day }} · {{ r.createdAt | ago }}</small>
                    </div>
                    <button class="btn sm danger" [disabled]="busy() === r.id" (click)="decide(r, false)">Reject</button>
                    <button class="btn sm success" [disabled]="busy() === r.id" (click)="decide(r, true)"><app-icon name="check" [size]="15" /> Approve</button>
                  </div>
                }
              </div>
            } @else {
              <div class="empty"><div class="empty-icon"><app-icon name="check" /></div><h3>Inbox zero</h3><p>No request is waiting.</p></div>
            }
          </section>

          <section class="card">
            <div class="card-head"><h2>Buildings</h2></div>
            <div class="stack">
              @for (b of byBuilding(); track b.id) {
                <div>
                  <div class="row"><strong>{{ b.name }}</strong><span class="spacer"></span>
                    <small>{{ b.occupied }}/{{ b.capacity }} beds · {{ b.rooms }} rooms</small></div>
                  <div class="bar" [class.accent]="b.pct >= 90" style="margin-top:6px"><i [style.width.%]="b.pct"></i></div>
                </div>
              } @empty { <p class="muted">No building yet.</p> }
            </div>
            <div class="divider"></div>
            <div class="card-head" style="margin-bottom:10px"><h3>Urgent repairs</h3></div>
            <div class="stack">
              @for (m of urgent().slice(0, 4); track m.id) {
                <div class="row issue">
                  <app-icon [name]="icon[m.category]" />
                  <span class="grow"><strong>Room {{ m.roomNumber }}</strong> <small>{{ m.category | label }} · {{ m.createdAt | ago }}</small></span>
                  <span [class]="m.status | badgeClass">{{ m.status | label }}</span>
                </div>
              } @empty { <p class="muted">No urgent repair.</p> }
            </div>
          </section>
        </div>
      }
    </div>
  `,
  styles: `
    .split { grid-template-columns: 1.5fr 1fr; align-items: start; }
    @media (max-width: 1000px) { .split { grid-template-columns: 1fr; } }
    .link { color: inherit; transition: transform .15s, box-shadow .15s; }
    .link:hover { transform: translateY(-3px); box-shadow: var(--shadow-lg); }
    .req { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 14px; border: 1px solid var(--line); }
    .grow { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .issue { padding: 8px 10px; border-radius: 10px; background: var(--surface-2); color: var(--ink-2); }
    .issue .grow { flex-direction: row; gap: 8px; align-items: baseline; color: var(--ink); }
  `,
})
export class Overview {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  protected readonly icon = CATEGORY_ICON;

  protected readonly loading = signal(true);
  protected readonly running = signal(false);
  protected readonly busy = signal<number | null>(null);
  protected readonly rooms = signal<Room[]>([]);
  protected readonly buildings = signal<Building[]>([]);
  protected readonly pending = signal<Reservation[]>([]);
  protected readonly late = signal<Payment[]>([]);
  protected readonly issues = signal<Maintenance[]>([]);

  protected readonly capacity = computed(() => this.rooms().reduce((n, r) => n + r.capacity, 0));
  protected readonly occupied = computed(() => this.rooms().reduce((n, r) => n + r.occupants, 0));
  protected readonly occupancy = computed(() => (this.capacity() ? Math.round((this.occupied() / this.capacity()) * 100) : 0));
  protected readonly lateAmount = computed(() => this.late().reduce((n, p) => n + p.amount, 0));
  protected readonly openIssues = computed(() => this.issues().filter(m => m.status !== 'RESOLVED'));
  protected readonly urgent = computed(() => this.openIssues().filter(m => m.priority === 'HIGH'));
  protected readonly byBuilding = computed(() => this.buildings().map(b => {
    const rs = this.rooms().filter(r => r.buildingId === b.id);
    const capacity = rs.reduce((n, r) => n + r.capacity, 0);
    const occupied = rs.reduce((n, r) => n + r.occupants, 0);
    return { id: b.id, name: b.name, rooms: rs.length, capacity, occupied, pct: capacity ? Math.round((occupied / capacity) * 100) : 0 };
  }));

  constructor() {
    this.load();
  }

  protected async decide(r: Reservation, approve: boolean) {
    this.busy.set(r.id);
    try {
      await (approve ? this.api.approve(r.id) : this.api.reject(r.id));
      this.toast.success(approve ? `Approved: ${r.studentUsername} gets room ${r.roomNumber}` : `Request from ${r.studentUsername} rejected`);
      await this.load();
    } catch (e) {
      this.toast.error(e);
    } finally {
      this.busy.set(null);
    }
  }

  protected async runJob() {
    this.running.set(true);
    try {
      const res = await this.api.runDailyJob();
      this.toast.info(`Daily check done: ${res.paymentsFlaggedLate} payment(s) flagged late, ${res.contractsExpired} contract(s) expired`);
      await this.load();
    } catch (e) {
      this.toast.error(e);
    } finally {
      this.running.set(false);
    }
  }

  private async load() {
    try {
      const [rooms, buildings, pending, late, issues] = await Promise.all([
        this.api.rooms(), this.api.buildings(), this.api.reservations('PENDING'), this.api.payments('LATE'), this.api.maintenance(),
      ]);
      this.rooms.set(rooms);
      this.buildings.set(buildings);
      this.pending.set(pending);
      this.late.set(late);
      this.issues.set(issues);
    } catch (e) {
      this.toast.error(e);
    } finally {
      this.loading.set(false);
    }
  }
}
