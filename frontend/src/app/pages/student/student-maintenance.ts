import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { Contract, Maintenance, MaintenanceCategory, MaintenancePriority } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { CATEGORY_ICON, FORMAT } from '../../shared/format';
import { Icon } from '../../shared/icon';

const CATEGORIES: MaintenanceCategory[] = ['PLUMBING', 'ELECTRICITY', 'FURNITURE', 'HEATING', 'INTERNET', 'CLEANING', 'OTHER'];

@Component({
  selector: 'app-student-maintenance',
  imports: [FormsModule, Icon, FORMAT],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page fade-in">
      <header class="page-head">
        <div>
          <p class="eyebrow">Something broken?</p>
          <h1>Maintenance</h1>
          <p>Report a problem in your room and follow the repair.</p>
        </div>
      </header>

      <div class="grid layout">
        <section class="card">
          <div class="card-head"><h2>Report a problem</h2></div>
          @if (loading()) {
            <div class="skeleton"></div>
          } @else if (contract(); as c) {
            <form class="stack" (ngSubmit)="submit(c)">
              <p class="ink-2">For <strong>room {{ c.roomNumber }}</strong> · {{ c.buildingName }}</p>
              <div class="field"><span>What kind of problem?</span>
                <div class="cats">
                  @for (cat of categories; track cat) {
                    <button type="button" class="cat" [class.on]="category() === cat" (click)="category.set(cat)">
                      <app-icon [name]="icon[cat]" [size]="20" /><span>{{ cat | label }}</span>
                    </button>
                  }
                </div>
              </div>
              <div class="field"><span>How urgent?</span>
                <div class="tabs">
                  @for (p of priorities; track p) {
                    <button type="button" class="tab" [class.on]="priority() === p" (click)="priority.set(p)">{{ p | label }}</button>
                  }
                </div>
              </div>
              <label class="field"><span>Describe the problem</span>
                <textarea class="input" name="description" minlength="10" maxlength="1000" required
                          placeholder="e.g. Water is leaking under the sink since this morning"
                          [(ngModel)]="description"></textarea>
                <small>{{ description.length }}/1000 · at least 10 characters</small>
              </label>
              <button class="btn primary" type="submit" [disabled]="saving() || description.trim().length < 10">
                <app-icon name="wrench" /> Send report
              </button>
            </form>
          } @else {
            <div class="empty"><div class="empty-icon"><app-icon name="door" /></div>
              <h3>No active contract</h3><p>You can report problems once you live in a residence room.</p></div>
          }
        </section>

        <section class="card">
          <div class="card-head"><h2>My reports</h2><small>{{ issues().length }}</small></div>
          @if (issues().length) {
            <div class="stack">
              @for (m of issues(); track m.id) {
                <article class="issue">
                  <div class="ico" [attr.data-p]="m.priority"><app-icon [name]="icon[m.category]" /></div>
                  <div class="grow">
                    <div class="row"><strong>{{ m.category | label }}</strong>
                      <span [class]="m.priority | badgeClass">{{ m.priority | label }}</span>
                      <span class="spacer"></span><span [class]="m.status | badgeClass">{{ m.status | label }}</span></div>
                    <p class="ink-2">{{ m.description }}</p>
                    <div class="track">
                      @for (s of flow; track s; let i = $index) { <i [class.on]="i <= stepOf(m)"></i> }
                    </div>
                    <small>Room {{ m.roomNumber }} · reported {{ m.createdAt | ago }}
                      @if (m.resolvedAt) { · fixed {{ m.resolvedAt | ago }} }</small>
                    @if (m.managerComment) { <p class="comment"><app-icon name="sparkle" [size]="14" /> {{ m.managerComment }}</p> }
                  </div>
                </article>
              }
            </div>
          } @else {
            <div class="empty"><div class="empty-icon"><app-icon name="shield" /></div><p>Nothing reported. All good!</p></div>
          }
        </section>
      </div>
    </div>
  `,
  styles: `
    .layout { grid-template-columns: 1fr 1.2fr; align-items: start; }
    @media (max-width: 960px) { .layout { grid-template-columns: 1fr; } }
    .cats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
    .cat { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 12px 6px; border-radius: 12px;
      border: 1px solid var(--line-strong); background: var(--surface); cursor: pointer; font: 600 12px var(--font); color: var(--ink-2); }
    .cat:hover { border-color: var(--ink-3); }
    .cat.on { border-color: var(--brand); background: var(--brand-soft); color: var(--brand); box-shadow: 0 0 0 3px rgba(14,90,82,.1); }
    .issue { display: flex; gap: 14px; padding: 14px; border: 1px solid var(--line); border-radius: 14px; }
    .ico { width: 40px; height: 40px; border-radius: 12px; flex: none; display: grid; place-items: center; background: var(--muted-soft); color: var(--ink-2); }
    .ico[data-p="HIGH"] { background: var(--danger-soft); color: var(--danger); }
    .ico[data-p="MEDIUM"] { background: var(--warn-soft); color: var(--warn); }
    .grow { flex: 1; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
    .track { display: flex; gap: 4px; }
    .track i { flex: 1; height: 5px; border-radius: 99px; background: var(--muted-soft); }
    .track i.on { background: var(--brand); }
    .comment { display: flex; gap: 6px; align-items: center; font-size: 13px; color: var(--brand-ink); background: var(--brand-soft); padding: 8px 10px; border-radius: 10px; }
  `,
})
export class StudentMaintenance {
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  protected readonly categories = CATEGORIES;
  protected readonly priorities: MaintenancePriority[] = ['LOW', 'MEDIUM', 'HIGH'];
  protected readonly icon = CATEGORY_ICON;
  protected readonly flow = ['OPEN', 'IN_PROGRESS', 'RESOLVED'];

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly contracts = signal<Contract[]>([]);
  protected readonly issues = signal<Maintenance[]>([]);
  protected readonly category = signal<MaintenanceCategory>('PLUMBING');
  protected readonly priority = signal<MaintenancePriority>('MEDIUM');
  protected description = '';

  protected readonly contract = computed(() => this.contracts().find(c => c.status === 'ACTIVE'));

  constructor() {
    this.load();
  }

  protected stepOf(m: Maintenance): number {
    return this.flow.indexOf(m.status);
  }

  protected async submit(c: Contract) {
    this.saving.set(true);
    try {
      await this.api.reportProblem({
        roomId: c.roomId, category: this.category(), priority: this.priority(), description: this.description.trim(),
      });
      this.toast.success('Thanks! Your report was sent to the residence team.');
      this.description = '';
      await this.load();
    } catch (e) {
      this.toast.error(e);
    } finally {
      this.saving.set(false);
    }
  }

  private async load() {
    try {
      const [c, m] = await Promise.all([this.api.myContracts(), this.api.myMaintenance()]);
      this.contracts.set(c);
      this.issues.set(m);
    } catch (e) {
      this.toast.error(e);
    } finally {
      this.loading.set(false);
    }
  }
}
