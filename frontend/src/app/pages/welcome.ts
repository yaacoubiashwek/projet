import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-welcome',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="wrap">
      <section class="hero">
        <div class="brand">
          <img src="favicon.svg" alt="" width="40" height="40">
          <span>SmartCampus <em>Résidence</em></span>
        </div>

        <div class="copy fade-in">
          <p class="eyebrow light">University housing, simplified</p>
          <h1>Your room on campus,<br>handled in a few clicks.</h1>
          <p class="lead">
            Browse available rooms, request a bed, follow your contract and rent, and report any problem
            in your room. Managers approve requests and keep the residence running.
          </p>

          @if (auth.unavailable()) {
            <div class="warn">
              <app-icon name="alert" />
              The sign-in service (Keycloak) is not reachable yet. Wait a few seconds and reload the page.
            </div>
          } @else if (auth.authenticated()) {
            <div class="warn">
              <app-icon name="alert" />
              Your account has no residence role (STUDENT, MANAGER or ADMIN).
            </div>
            <button class="btn lg light" type="button" (click)="auth.logout()">Sign out</button>
          } @else {
            <button class="btn lg cta" type="button" (click)="auth.login()">
              Sign in with your campus account <app-icon name="arrow" />
            </button>
            <p class="hint">Secured by Keycloak single sign-on</p>
          }
        </div>

        <ul class="features">
          <li><app-icon name="search" /> Live room availability</li>
          <li><app-icon name="file" /> Automatic contracts & rent schedule</li>
          <li><app-icon name="wrench" /> Maintenance tracking</li>
        </ul>
      </section>

      <aside class="art" aria-hidden="true">
        <div class="tile t1">
          <span class="eyebrow">Bloc A · Room A102</span>
          <strong>Double room</strong>
          <div class="beds"><i class="on"></i><i></i></div>
          <span class="badge success">1 bed free</span>
        </div>
        <div class="tile t2">
          <app-icon name="check" [size]="20" />
          <div><strong>Reservation approved</strong><small>Contract created · 7 installments</small></div>
        </div>
        <div class="tile t3">
          <span class="eyebrow">Next rent</span>
          <strong class="big">120 TND</strong>
          <small>due 5 January</small>
        </div>
      </aside>
    </div>
  `,
  styles: `
    .wrap { min-height: 100vh; display: grid; grid-template-columns: 1.1fr 1fr; }
    .hero {
      background: var(--side); color: #e9f2f0; padding: 40px 64px; display: flex; flex-direction: column;
      background-image: radial-gradient(90% 60% at 0% 0%, rgba(240,162,94,.16), transparent 60%),
                        radial-gradient(70% 50% at 100% 100%, rgba(18,112,102,.45), transparent 70%);
    }
    .brand { display: flex; align-items: center; gap: 12px; font: 600 20px var(--font-display); color: #fff; }
    .brand em { font-style: italic; color: #f0a25e; font-weight: 500; }
    .copy { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 20px; max-width: 560px; }
    .eyebrow.light { color: #f0a25e; }
    h1 { font-size: 50px; line-height: 1.05; color: #fff; letter-spacing: -.02em; }
    .lead { color: #b5cbc6; font-size: 16.5px; line-height: 1.6; }
    .cta { align-self: flex-start; background: #f0a25e; border-color: #f0a25e; color: var(--side); box-shadow: 0 14px 30px -12px rgba(240,162,94,.7); }
    .cta:hover { background: #f5b47a; border-color: #f5b47a; }
    .light { align-self: flex-start; }
    .hint { color: #7fa29c; font-size: 12.5px; }
    .warn { display: flex; gap: 10px; align-items: center; padding: 12px 14px; border-radius: 12px; background: rgba(240,162,94,.14); color: #f6c79c; }
    .features { list-style: none; padding: 0; margin: 0; display: flex; gap: 26px; flex-wrap: wrap; color: #9fbcb6; font-weight: 600; font-size: 13px; }
    .features li { display: flex; align-items: center; gap: 8px; }
    .art { position: relative; overflow: hidden; background: var(--bg);
      background-image: linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px);
      background-size: 44px 44px; }
    .tile { position: absolute; background: var(--surface); border: 1px solid var(--line); border-radius: 18px; box-shadow: var(--shadow-lg); padding: 18px 20px; display: flex; flex-direction: column; gap: 8px; animation: float 6s ease-in-out infinite; }
    .t1 { top: 18%; left: 14%; width: 240px; }
    .t1 strong { font: 600 22px var(--font-display); }
    .beds { display: flex; gap: 6px; }
    .beds i { width: 34px; height: 10px; border-radius: 99px; background: var(--muted-soft); }
    .beds i.on { background: var(--brand); }
    .t2 { top: 47%; left: 36%; flex-direction: row; align-items: center; gap: 14px; animation-delay: -2s; }
    .t2 app-icon { width: 40px; height: 40px; border-radius: 12px; background: var(--success-soft); color: var(--success); display: grid; place-items: center; }
    .t2 div { display: flex; flex-direction: column; }
    .t3 { top: 70%; left: 12%; width: 200px; animation-delay: -4s; }
    .t3 .big { font: 600 30px var(--font-display); color: var(--brand); }
    @keyframes float { 50% { transform: translateY(-10px); } }
    @media (max-width: 960px) { .wrap { grid-template-columns: 1fr; } .art { display: none; } .hero { padding: 32px 24px; } h1 { font-size: 38px; } }
  `,
})
export class Welcome {
  protected readonly auth = inject(AuthService);

  constructor() {
    if (this.auth.authenticated() && (this.auth.isStaff() || this.auth.isStudent())) {
      inject(Router).navigateByUrl('/');
    }
  }
}
