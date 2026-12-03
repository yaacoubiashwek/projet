import { LowerCasePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { Building, Reservation, Room, RoomType } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { FORMAT, isoDate, monthsBetween } from '../../shared/format';
import { Icon } from '../../shared/icon';
import { Modal } from '../../shared/modal';

@Component({
  selector: 'app-find-room',
  imports: [FormsModule, LowerCasePipe, Icon, Modal, FORMAT],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page fade-in">
      <header class="page-head">
        <div>
          <p class="eyebrow">Residence catalogue</p>
          <h1>Find a room</h1>
          <p>{{ freeBeds() }} free beds across {{ buildings().length }} buildings right now.</p>
        </div>
      </header>

      @if (blocking(); as r) {
        <div class="card flat notice">
          <app-icon name="alert" />
          <span>You already have a <strong>{{ r.status | label | lowercase }}</strong> reservation for room
            <strong>{{ r.roomNumber }}</strong>. You can request another room once it ends or is cancelled.</span>
        </div>
      }

      <div class="filters">
        <div class="chips">
          <button class="chip" [class.on]="building() === null" (click)="building.set(null)">All buildings</button>
          @for (b of buildings(); track b.id) {
            <button class="chip" [class.on]="building() === b.id" (click)="building.set(b.id)">{{ b.name }}</button>
          }
        </div>
        <span class="spacer"></span>
        <div class="tabs">
          @for (t of types; track t.value) {
            <button class="tab" [class.on]="type() === t.value" (click)="type.set(t.value)">{{ t.label }}</button>
          }
        </div>
        <label class="check"><input type="checkbox" [ngModel]="onlyFree()" (ngModelChange)="onlyFree.set($event)"> Free beds only</label>
      </div>

      @if (loading()) {
        <div class="grid grid-cards">@for (i of [1,2,3,4]; track i) { <div class="skeleton" style="height:220px"></div> }</div>
      } @else if (!visible().length) {
        <div class="card"><div class="empty"><div class="empty-icon"><app-icon name="search" /></div>
          <h3>No room matches</h3><p>Try another building or room type.</p></div></div>
      } @else {
        <div class="grid grid-cards">
          @for (r of visible(); track r.id) {
            <article class="card room" [class.off]="r.freeBeds === 0">
              <div class="row">
                <span class="eyebrow">{{ r.buildingName }} · Floor {{ r.floor }}</span>
                <span class="spacer"></span>
                <span [class]="r.status | badgeClass">{{ r.status | label }}</span>
              </div>
              <p class="num">{{ r.number }}</p>
              <p class="ink-2">{{ r.type | label }} room · {{ r.capacity }} {{ r.capacity > 1 ? 'beds' : 'bed' }}</p>
              <div class="beds" [attr.aria-label]="r.freeBeds + ' free beds'">
                @for (b of bedsOf(r); track $index) { <i [class.taken]="b"><app-icon name="bed" [size]="16" /></i> }
              </div>
              <div class="foot">
                <p><strong class="price">{{ r.monthlyPrice | tnd }}</strong><small> / month</small></p>
                <button class="btn primary sm" [disabled]="r.freeBeds === 0 || !!blocking()" (click)="openRequest(r)">
                  Request
                </button>
              </div>
            </article>
          }
        </div>
      }
    </div>

    <app-modal [open]="!!selected()" [title]="'Request room ' + (selected()?.number ?? '')"
               [subtitle]="selected()?.buildingName + ' · ' + ((selected()?.type ?? '') | label) + ' room'"
               (closed)="selected.set(null)">
      <div class="grid grid-2">
        <label class="field"><span>Move-in date</span>
          <input class="input" type="date" [min]="minDate" [(ngModel)]="startDate"></label>
        <label class="field"><span>Leave date</span>
          <input class="input" type="date" [min]="startDate" [(ngModel)]="endDate"></label>
      </div>
      <label class="field"><span>Message for the manager <small>(optional)</small></span>
        <textarea class="input" maxlength="500" placeholder="e.g. First-year student, I study at the engineering school"
                  [(ngModel)]="note"></textarea></label>
      <div class="summary">
        <div><small>Duration</small><strong>{{ months() }} months</strong></div>
        <div><small>Monthly rent</small><strong>{{ selected()?.monthlyPrice | tnd }}</strong></div>
        <div><small>Estimated total</small><strong>{{ (selected()?.monthlyPrice ?? 0) * months() | tnd }}</strong></div>
      </div>
      <div modal-actions>
        <button class="btn ghost" (click)="selected.set(null)">Cancel</button>
        <button class="btn primary" [disabled]="saving()" (click)="submit()">
          <app-icon name="check" /> Send request
        </button>
      </div>
    </app-modal>
  `,
  styles: `
    .filters { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
    .notice { display: flex; gap: 12px; align-items: center; background: var(--warn-soft); border-color: #f0d9a8; color: #6d4a12; }
    .room { display: flex; flex-direction: column; gap: 8px; transition: transform .15s, box-shadow .15s; }
    .room:hover { transform: translateY(-3px); box-shadow: var(--shadow-lg); }
    .room.off { opacity: .72; }
    .num { font: 600 38px/1 var(--font-display); letter-spacing: -.02em; margin-top: 6px; }
    .beds { display: flex; gap: 8px; margin: 6px 0; }
    .beds i { width: 38px; height: 30px; border-radius: 9px; display: grid; place-items: center; background: var(--brand-soft); color: var(--brand); }
    .beds i.taken { background: var(--muted-soft); color: var(--ink-3); }
    .foot { display: flex; align-items: center; justify-content: space-between; margin-top: auto; padding-top: 12px; border-top: 1px dashed var(--line); }
    .price { font-size: 17px; }
    .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; padding: 14px; border-radius: 14px; background: var(--brand-soft); }
    .summary div { display: flex; flex-direction: column; }
    .summary strong { color: var(--brand-ink); font-size: 15px; }
  `,
})
export class FindRoom {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly types: { value: RoomType | null; label: string }[] = [
    { value: null, label: 'Any' }, { value: 'SINGLE', label: 'Single' },
    { value: 'DOUBLE', label: 'Double' }, { value: 'TRIPLE', label: 'Triple' },
  ];

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly rooms = signal<Room[]>([]);
  protected readonly buildings = signal<Building[]>([]);
  protected readonly mine = signal<Reservation[]>([]);
  protected readonly building = signal<number | null>(null);
  protected readonly type = signal<RoomType | null>(null);
  protected readonly onlyFree = signal(true);
  protected readonly selected = signal<Room | null>(null);

  protected readonly minDate = isoDate(new Date(Date.now() + 86400000));
  protected startDate = '';
  protected endDate = '';
  protected note = '';

  protected readonly visible = computed(() => this.rooms().filter(r =>
    (this.building() === null || r.buildingId === this.building()) &&
    (this.type() === null || r.type === this.type()) &&
    (!this.onlyFree() || r.freeBeds > 0)));
  protected readonly freeBeds = computed(() => this.rooms().reduce((n, r) => n + r.freeBeds, 0));
  protected readonly blocking = computed(() => this.mine().find(r => r.status === 'PENDING' || r.status === 'APPROVED'));

  protected months = () => monthsBetween(this.startDate, this.endDate);

  constructor() {
    this.load();
  }

  protected bedsOf(r: Room): boolean[] {
    return Array.from({ length: r.capacity }, (_, i) => i < r.capacity - r.freeBeds);
  }

  protected openRequest(r: Room) {
    const start = new Date(Date.now() + 86400000);
    const end = new Date(start);
    end.setMonth(end.getMonth() + 6);
    this.startDate = isoDate(start);
    this.endDate = isoDate(end);
    this.note = '';
    this.selected.set(r);
  }

  protected async submit() {
    const room = this.selected();
    if (!room) return;
    this.saving.set(true);
    try {
      await this.api.createReservation({ roomId: room.id, startDate: this.startDate, endDate: this.endDate, note: this.note || undefined });
      this.toast.success(`Request sent for room ${room.number}. A manager will review it soon.`);
      this.selected.set(null);
      this.router.navigateByUrl('/student');
    } catch (e) {
      this.toast.error(e);
    } finally {
      this.saving.set(false);
    }
  }

  private async load() {
    try {
      const [rooms, buildings, mine] = await Promise.all([this.api.rooms(), this.api.buildings(), this.api.myReservations()]);
      this.rooms.set(rooms);
      this.buildings.set(buildings);
      this.mine.set(mine);
    } catch (e) {
      this.toast.error(e);
    } finally {
      this.loading.set(false);
    }
  }
}
