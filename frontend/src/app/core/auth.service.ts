import { Injectable, computed, signal } from '@angular/core';
import Keycloak from 'keycloak-js';

export interface UserProfile {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  email: string;
  roles: string[];
}

/** Keycloak lives on port 8180 of the same host the app is opened from. */
const KEYCLOAK_URL = `${location.protocol}//${location.hostname}:8180`;

/**
 * Wraps keycloak-js. Login happens on Keycloak's own page (Authorization Code + PKCE);
 * the app never sees the password, it only receives a JWT.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly kc = new Keycloak({ url: KEYCLOAK_URL, realm: 'smartcampus', clientId: 'smartcampus-client' });

  readonly authenticated = signal(false);
  readonly unavailable = signal(false);
  readonly profile = signal<UserProfile | null>(null);

  readonly roles = computed(() => this.profile()?.roles ?? []);
  readonly isStudent = computed(() => this.roles().includes('STUDENT'));
  readonly isStaff = computed(() => this.roles().some(r => r === 'MANAGER' || r === 'ADMIN'));
  readonly displayName = computed(() => {
    const p = this.profile();
    if (!p) return '';
    return [p.firstName, p.lastName].filter(Boolean).join(' ') || p.username;
  });
  readonly initials = computed(() => {
    const p = this.profile();
    if (!p) return '?';
    const s = (p.firstName?.[0] ?? '') + (p.lastName?.[0] ?? '');
    return (s || p.username.slice(0, 2)).toUpperCase();
  });
  readonly roleLabel = computed(() =>
    this.roles().includes('ADMIN') ? 'Administrator' : this.roles().includes('MANAGER') ? 'Residence manager' : 'Student');

  async init(): Promise<void> {
    try {
      const ok = await this.kc.init({
        onLoad: 'check-sso',
        pkceMethod: 'S256',
        silentCheckSsoRedirectUri: `${location.origin}/silent-check-sso.html`,
        checkLoginIframe: false,
      });
      this.kc.onTokenExpired = () => this.kc.updateToken(30).catch(() => this.login());
      this.setSession(ok);
    } catch (e) {
      console.error('Keycloak is not reachable', e);
      this.unavailable.set(true);
    }
  }

  login(): Promise<void> {
    return this.kc.login({ redirectUri: `${location.origin}/` });
  }

  logout(): Promise<void> {
    return this.kc.logout({ redirectUri: `${location.origin}/welcome` });
  }

  /** Returns a token valid for at least 30 more seconds (refreshing it if needed). */
  async freshToken(): Promise<string | undefined> {
    if (!this.kc.authenticated) return undefined;
    try {
      await this.kc.updateToken(30);
    } catch {
      await this.login();
    }
    return this.kc.token;
  }

  private setSession(ok: boolean): void {
    this.authenticated.set(ok);
    if (!ok || !this.kc.tokenParsed) {
      this.profile.set(null);
      return;
    }
    const t = this.kc.tokenParsed as Record<string, any>;
    this.profile.set({
      id: t['sub'],
      username: t['preferred_username'],
      firstName: t['given_name'] ?? '',
      lastName: t['family_name'] ?? '',
      email: t['email'] ?? '',
      roles: t['realm_access']?.['roles'] ?? [],
    });
  }
}
