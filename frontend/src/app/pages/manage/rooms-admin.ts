import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { Building, BuildingRequest, Room, RoomRequest, RoomType } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { FORMAT } from '../../shared/format';
import { Icon } from '../../shared/icon';
import { Modal } from '../../shared/modal';

const CAPACITY: Record<RoomType, number> = { SINGLE: 1, DOUBLE: 2, TRIPLE: 3 };

@Component({
  selector: 'app-rooms-admin',
  imports: [FormsModule, Icon, Modal, FORMAT],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page fade-in">
      <header class="page-head">
        <div>
          <p class="eyebrow">Inventory</p>
          <h1>Rooms & buildings</h1>
          <p>{{ rooms().length }} rooms · {{ totalBeds() }} beds in {{ buildings().length }} buildings</p>
        </div>
        <div class="row">
          <button class="btn" (click)="editBuilding(null)"><app-icon name="building" /> New building</button>
          <button class="btn primary" [disabled]="!buildings().length" (click)="editRoom(null)"><app-icon name="plus" /> New room</button>
        </div>
      </header>

      <div class="grid grid-cards">
        @for (b of buildings(); track b.id) {
          <article class="card building" [class.on]="selectedBuilding() === b.id"
                   (click)="selectedBuilding.set(selectedBuilding() === b.id ? null : b.id)">
            <div class="row">
              <span class="b-ico"><app-icon name="building" /></span>
              <div class="grow"><h3>{{ b.name }}</h3><small>{{ b.address || 'No address' }}</small></div>
              <button class="btn ghost icon sm" (click)="$event.stopPropagation(); editBuilding(b)" aria-label="Edit building"><app-icon name="edit" [size]="16" /></button>
            </div>
            <div class="row stats">
              <span><strong>{{ statsOf(b.id).rooms }}</strong> rooms</span>
              <span><strong>{{ statsOf(b.id).occupied }}/{{ statsOf(b.id).capacity }}</strong> beds used</span>
            </div>
            <div class="bar"><i [style.width.%]="statsOf(b.id).pct"></i></div>
          </article>
        }
      </div>

      <section class="card">
        <div class="card-head">
          <h2>{{ selectedBuilding() ? nameOf(selectedBuilding()!) : 'All rooms' }}</h2>
          @if (selectedBuilding()) { <button class="btn ghost sm" (click)="selectedBuilding.set(null)">Show all</button> }
        </div>
        @if (loading()) {
          <div class="skeleton"></div>
        } @else if (!visible().length) {
          <div class="empty"><div class="empty-icon"><app-icon name="bed" /></div><p>No room yet in this building.</p></div>
        } @else {
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Room</th><th>Type</th><th>Occupancy</th><th>Rent</th><th>Status</th><th></th></tr></thead>
              <tbody>
                @for (r of visible(); track r.id) {
                  <tr>
                    <td><div class="cell-main">{{ r.number }}</div><div class="cell-sub">{{ r.buildingName }} · floor {{ r.floor }}</div></td>
                    <td>{{ r.type | label }}</td>
                    <td>
                      <div class="beds">@for (b of bedsOf(r); track $index) { <i [class.taken]="b"></i> }</div>
                      <div class="cell-sub">{{ r.occupants }}/{{ r.capacity }}</div>
                    </td>
                    <td class="mono">{{ r.monthlyPrice | tnd }}</td>
                    <td><span [class]="r.status | badgeClass">{{ r.status | label }}</span></td>
                    <td class="actions">
                      <button class="btn ghost icon sm" (click)="editRoom(r)" aria-label="Edit room"><app-icon name="edit" [size]="16" /></button>
                      <button class="btn ghost icon sm" (click)="toDelete.set(r)" aria-label="Delete room"><app-icon name="trash" [size]="16" /></button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    </div>

    <!-- room form -->
    <app-modal [open]="roomOpen()" [title]="roomId ? 'Edit room' : 'New room'" (closed)="roomOpen.set(false)">
      <div class="grid grid-2">
        <label class="field"><span>Building</span>
          <select class="input" [(ngModel)]="room.buildingId">
            @for (b of buildings(); track b.id) { <option [ngValue]="b.id">{{ b.name }}</option> }
          </select></label>
        <label class="field"><span>Room number</span><input class="input" maxlength="20" [(ngModel)]="room.number" placeholder="A305"></label>
        <label class="field"><span>Floor</span><input class="input" type="number" min="0" max="50" [(ngModel)]="room.floor"></label>
        <label class="field"><span>Monthly rent (TND)</span><input class="input" type="number" min="1" step="0.5" [(ngModel)]="room.monthlyPrice"></label>
      </div>
      <div class="field"><span>Type</span>
        <div class="tabs">
          @for (t of types; track t) {
            <button type="button" class="tab" [class.on]="room.type === t" (click)="room.type = t; room.capacity = capacityOf(t)">{{ t | label }}</button>
          }
        </div>
      </div>
      <div modal-actions>
        <button class="btn ghost" (click)="roomOpen.set(false)">Cancel</button>
        <button class="btn primary" [disabled]="saving() || !room.number.trim()" (click)="saveRoom()">Save room</button>
      </div>
    </app-modal>

    <!-- building form -->
    <app-modal [open]="buildingOpen()" [title]="buildingId ? 'Edit building' : 'New building'" (closed)="buildingOpen.set(false)">
      <label class="field"><span>Name</span><input class="input" maxlength="100" [(ngModel)]="building.name" placeholder="Bloc C"></label>
      <label class="field"><span>Address</span><input class="input" maxlength="255" [(ngModel)]="building.address" placeholder="Campus Sud"></label>
      <label class="field"><span>Description</span><textarea class="input" maxlength="500" [(ngModel)]="building.description"></textarea></label>
      <div modal-actions>
        @if (buildingId) { <button class="btn danger" (click)="deleteBuilding()"><app-icon name="trash" [size]="15" /> Delete</button><span class="spacer"></span> }
        <button class="btn ghost" (click)="buildingOpen.set(false)">Cancel</button>
        <button class="btn primary" [disabled]="saving() || !building.name.trim()" (click)="saveBuilding()">Save</button>
      </div>
    </app-modal>

    <!-- delete confirmation -->
    <app-modal [open]="!!toDelete()" [title]="'Delete room ' + toDelete()?.number + '?'" [width]="440" (closed)="toDelete.set(null)">
      <p class="ink-2">This cannot be undone. Rooms that have been booked or repaired are kept for history and can't be deleted.</p>
      <div modal-actions>
        <button class="btn ghost" (click)="toDelete.set(null)">Keep it</button>
        <button class="btn danger" [disabled]="saving()" (click)="deleteRoom()">Delete room</button>
      </div>
    </app-modal>
  `,
  styles: `
    .building { cursor: pointer; display: flex; flex-direction: column; gap: 12px; transition: border-color .15s, transform .15s; }
    .building:hover { transform: translateY(-2px); }
    .building.on { border-color: var(--brand); box-shadow: 0 0 0 3px rgba(14,90,82,.12), var(--shadow); }
    .b-ico { width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; background: var(--brand-soft); color: var(--brand); }
    .grow { flex: 1; min-width: 0; }
    .stats { gap: 18px; color: var(--ink-2); font-size: 13px; }
    .beds { display: flex; gap: 4px; }
    .beds i { width: 18px; height: 8px; border-radius: 99px; background: var(--brand-soft); border: 1px solid #bcd9d3; }
    .beds i.taken { background: var(--brand); border-color: var(--brand); }
  `,
})
export class RoomsAdmin {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  protected readonly types: RoomType[] = ['SINGLE', 'DOUBLE', 'TRIPLE'];
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly rooms = signal<Room[]>([]);
  protected readonly buildings = signal<Building[]>([]);
  protected readonly selectedBuilding = signal<number | null>(null);
  protected readonly roomOpen = signal(false);
  protected readonly buildingOpen = signal(false);
  protected readonly toDelete = signal<Room | null>(null);

  protected roomId: number | null = null;
  protected room: RoomRequest = this.blankRoom();
  protected buildingId: number | null = null;
  protected building: BuildingRequest = { name: '', address: '', description: '' };

  protected readonly visible = computed(() =>
    this.rooms().filter(r => this.selectedBuilding() === null || r.buildingId === this.selectedBuilding()));
  protected readonly totalBeds = computed(() => this.rooms().reduce((n, r) => n + r.capacity, 0));

  constructor() {
    this.load();
  }

  protected capacityOf(t: RoomType) { return CAPACITY[t]; }
  protected nameOf(id: number) { return this.buildings().find(b => b.id === id)?.name ?? ''; }
  protected bedsOf(r: Room) { return Array.from({ length: r.capacity }, (_, i) => i < r.occupants); }
  protected statsOf(id: number) {
    const rs = this.rooms().filter(r => r.buildingId === id);
    const capacity = rs.reduce((n, r) => n + r.capacity, 0);
    const occupied = rs.reduce((n, r) => n + r.occupants, 0);
    return { rooms: rs.length, capacity, occupied, pct: capacity ? (occupied / capacity) * 100 : 0 };
  }

  protected editRoom(r: Room | null) {
    this.roomId = r?.id ?? null;
    this.room = r
      ? { buildingId: r.buildingId, number: r.number, floor: r.floor, type: r.type, capacity: r.capacity, monthlyPrice: r.monthlyPrice }
      : { ...this.blankRoom(), buildingId: this.selectedBuilding() ?? this.buildings()[0]?.id ?? 0 };
    this.roomOpen.set(true);
  }

  protected editBuilding(b: Building | null) {
    this.buildingId = b?.id ?? null;
    this.building = { name: b?.name ?? '', address: b?.address ?? '', description: b?.description ?? '' };
    this.buildingOpen.set(true);
  }

  protected async saveRoom() {
    await this.run(async () => {
      const body = { ...this.room, number: this.room.number.trim() };
      await (this.roomId ? this.api.updateRoom(this.roomId, body) : this.api.createRoom(body));
      this.toast.success(`Room ${body.number} saved`);
      this.roomOpen.set(false);
    });
  }

  protected async saveBuilding() {
    await this.run(async () => {
      await (this.buildingId ? this.api.updateBuilding(this.buildingId, this.building) : this.api.createBuilding(this.building));
      this.toast.success(`${this.building.name} saved`);
      this.buildingOpen.set(false);
    });
  }

  protected async deleteBuilding() {
    const id = this.buildingId;
    if (!id) return;
    await this.run(async () => {
      await this.api.deleteBuilding(id);
      this.toast.success('Building deleted');
      this.buildingOpen.set(false);
      if (this.selectedBuilding() === id) this.selectedBuilding.set(null);
    });
  }

  protected async deleteRoom() {
    const r = this.toDelete();
    if (!r) return;
    await this.run(async () => {
      await this.api.deleteRoom(r.id);
      this.toast.success(`Room ${r.number} deleted`);
      this.toDelete.set(null);
    });
  }

  private async run(action: () => Promise<void>) {
    this.saving.set(true);
    try {
      await action();
      await this.load();
    } catch (e) {
      this.toast.error(e);
    } finally {
      this.saving.set(false);
    }
  }

  private blankRoom(): RoomRequest {
    return { buildingId: 0, number: '', floor: 1, type: 'DOUBLE', capacity: 2, monthlyPrice: 120 };
  }

  private async load() {
    try {
      const [rooms, buildings] = await Promise.all([this.api.rooms(), this.api.buildings()]);
      this.rooms.set(rooms);
      this.buildings.set(buildings);
    } catch (e) {
      this.toast.error(e);
    } finally {
      this.loading.set(false);
    }
  }
}
