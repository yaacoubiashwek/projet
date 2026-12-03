import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { AuthService } from './core/auth.service';
import { authGuard, homeFor, roleGuard } from './core/guards';
import { Shell } from './layout/shell';
import { Welcome } from './pages/welcome';

export const routes: Routes = [
  { path: 'welcome', component: Welcome, title: 'SmartCampus · Résidence' },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: () => homeFor(inject(AuthService)) },
      { path: 'no-access', redirectTo: '/welcome' },
      {
        path: 'student',
        canActivate: [roleGuard('STUDENT')],
        children: [
          { path: '', title: 'Home', loadComponent: () => import('./pages/student/student-home').then(m => m.StudentHome) },
          { path: 'rooms', title: 'Find a room', loadComponent: () => import('./pages/student/find-room').then(m => m.FindRoom) },
          { path: 'stay', title: 'My stay', loadComponent: () => import('./pages/student/my-stay').then(m => m.MyStay) },
          { path: 'maintenance', title: 'Maintenance', loadComponent: () => import('./pages/student/student-maintenance').then(m => m.StudentMaintenance) },
        ],
      },
      {
        path: 'manage',
        canActivate: [roleGuard('MANAGER', 'ADMIN')],
        children: [
          { path: '', title: 'Overview', loadComponent: () => import('./pages/manage/overview').then(m => m.Overview) },
          { path: 'reservations', title: 'Reservations', loadComponent: () => import('./pages/manage/reservations').then(m => m.Reservations) },
          { path: 'rooms', title: 'Rooms & buildings', loadComponent: () => import('./pages/manage/rooms-admin').then(m => m.RoomsAdmin) },
          { path: 'finance', title: 'Contracts & rent', loadComponent: () => import('./pages/manage/finance').then(m => m.Finance) },
          { path: 'maintenance', title: 'Maintenance', loadComponent: () => import('./pages/manage/maintenance-board').then(m => m.MaintenanceBoard) },
        ],
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
