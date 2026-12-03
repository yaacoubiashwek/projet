import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { Icon } from '../shared/icon';

interface NavItem { path: string; label: string; icon: string; exact?: boolean }

const STUDENT_NAV: NavItem[] = [
  { path: '/student', label: 'Home', icon: 'home', exact: true },
  { path: '/student/rooms', label: 'Find a room', icon: 'search' },
  { path: '/student/stay', label: 'My stay', icon: 'key' },
  { path: '/student/maintenance', label: 'Maintenance', icon: 'wrench' },
];

const STAFF_NAV: NavItem[] = [
  { path: '/manage', label: 'Overview', icon: 'layers', exact: true },
  { path: '/manage/reservations', label: 'Reservations', icon: 'inbox' },
  { path: '/manage/rooms', label: 'Rooms & buildings', icon: 'building' },
  { path: '/manage/finance', label: 'Contracts & rent', icon: 'wallet' },
  { path: '/manage/maintenance', label: 'Maintenance', icon: 'wrench' },
];

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside class="side">
      <a class="brand" routerLink="/">
        <span class="logo"><img src="favicon.svg" alt="" width="34" height="34"></span>
        <span>
          <strong>SmartCampus</strong>
          <small>Résidence universitaire</small>
        </span>
      </a>

      <nav>
        <p class="nav-label">{{ auth.isStaff() ? 'Management' : 'My residence' }}</p>
        @for (item of nav(); track item.path) {
          <a [routerLink]="item.path" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: !!item.exact }">
            <app-icon [name]="item.icon" />
            <span>{{ item.label }}</span>
          </a>
        }
      </nav>

      <div class="me">
        <span class="avatar">{{ auth.initials() }}</span>
        <span class="who">
          <strong>{{ auth.displayName() }}</strong>
          <small>{{ auth.roleLabel() }}</small>
        </span>
        <button class="out" type="button" (click)="auth.logout()" title="Sign out" aria-label="Sign out">
          <app-icon name="logout" />
        </button>
      </div>
    </aside>

    <main>
      <router-outlet />
    </main>
  `,
  styles: `
    :host { display: grid; grid-template-columns: 264px 1fr; min-height: 100vh; }
    .side {
      position: sticky; top: 0; height: 100vh; display: flex; flex-direction: column; gap: 26px;
      padding: 22px 16px; background: var(--side); color: var(--side-ink);
      background-image: radial-gradient(120% 60% at 0% 0%, rgba(240, 162, 94, .10), transparent 60%);
    }
    .brand { display: flex; align-items: center; gap: 12px; color: #fff; padding: 4px 8px; }
    .brand strong { display: block; font: 600 18px/1.1 var(--font-display); }
    .brand small { color: #8fb0aa; font-size: 12px; }
    .logo { display: grid; filter: drop-shadow(0 6px 12px rgba(0,0,0,.25)); }
    nav { display: flex; flex-direction: column; gap: 3px; flex: 1; }
    .nav-label { font-size: 11px; letter-spacing: .1em; text-transform: uppercase; color: #6f918b; font-weight: 700; padding: 0 12px 8px; }
    nav a {
      display: flex; align-items: center; gap: 12px; height: 42px; padding: 0 12px; border-radius: 11px;
      color: var(--side-ink); font-weight: 600; transition: background .15s, color .15s;
    }
    nav a:hover { background: var(--side-2); color: #fff; }
    nav a.on { background: #fff; color: var(--side); box-shadow: 0 8px 20px -10px rgba(0,0,0,.5); }
    nav a.on app-icon { color: var(--accent); }
    .me { display: flex; align-items: center; gap: 10px; padding: 12px; border-radius: 14px; background: var(--side-2); }
    .me .avatar { background: #f0a25e; color: var(--side); }
    .who { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .who strong { color: #fff; font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .who small { color: #8fb0aa; font-size: 12px; }
    .out { border: 0; background: transparent; color: var(--side-ink); cursor: pointer; padding: 6px; border-radius: 8px; }
    .out:hover { background: rgba(255,255,255,.08); color: #fff; }
    main { padding: 34px 40px 60px; min-width: 0; max-width: 1320px; }
    @media (max-width: 900px) {
      :host { grid-template-columns: 1fr; }
      .side { position: static; height: auto; }
      main { padding: 24px 18px; }
    }
  `,
})
export class Shell {
  protected readonly auth = inject(AuthService);
  protected readonly nav = computed(() => (this.auth.isStaff() ? STAFF_NAV : STUDENT_NAV));
}
