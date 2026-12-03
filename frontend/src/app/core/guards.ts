import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.authenticated() ? true : inject(Router).parseUrl('/welcome');
};

export const roleGuard = (...roles: string[]): CanActivateFn => () => {
  const auth = inject(AuthService);
  return auth.roles().some(r => roles.includes(r)) ? true : inject(Router).parseUrl('/');
};

/** Where "/" leads, depending on who signed in. */
export const homeFor = (auth: AuthService): string =>
  auth.isStaff() ? 'manage' : auth.isStudent() ? 'student' : 'no-access';
