import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import {
  Building, BuildingRequest, Contract, ContractStatus, DailyJobResult, Maintenance, MaintenanceCreate,
  MaintenanceStatus, Payment, PaymentStatus, Reservation, ReservationRequest, ReservationStatus, Room,
  RoomRequest, RoomStatus, RoomType,
} from './models';

/** All calls go to /api/... on the same origin; the dev server / nginx forwards them to the API Gateway. */
const BASE = '/api/residence';

function params(obj: Record<string, string | number | null | undefined>): HttpParams {
  let p = new HttpParams();
  for (const [k, v] of Object.entries(obj)) {
    if (v !== null && v !== undefined && v !== '') p = p.set(k, String(v));
  }
  return p;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  private get<T>(url: string, p: Record<string, any> = {}): Promise<T> {
    return firstValueFrom(this.http.get<T>(BASE + url, { params: params(p) }));
  }
  private send<T>(method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', url: string, body?: unknown): Promise<T> {
    return firstValueFrom(this.http.request<T>(method, BASE + url, { body }) as Observable<T>);
  }

  // ---- buildings
  buildings = () => this.get<Building[]>('/buildings');
  createBuilding = (b: BuildingRequest) => this.send<Building>('POST', '/buildings', b);
  updateBuilding = (id: number, b: BuildingRequest) => this.send<Building>('PUT', `/buildings/${id}`, b);
  deleteBuilding = (id: number) => this.send<void>('DELETE', `/buildings/${id}`);

  // ---- rooms
  rooms = (f: { buildingId?: number | null; type?: RoomType | null; status?: RoomStatus | null } = {}) =>
    this.get<Room[]>('/rooms', f);
  room = (id: number) => this.get<Room>(`/rooms/${id}`);
  createRoom = (r: RoomRequest) => this.send<Room>('POST', '/rooms', r);
  updateRoom = (id: number, r: RoomRequest) => this.send<Room>('PUT', `/rooms/${id}`, r);
  deleteRoom = (id: number) => this.send<void>('DELETE', `/rooms/${id}`);

  // ---- reservations
  myReservations = () => this.get<Reservation[]>('/reservations/me');
  reservations = (status?: ReservationStatus | null) => this.get<Reservation[]>('/reservations', { status });
  createReservation = (r: ReservationRequest) => this.send<Reservation>('POST', '/reservations', r);
  approve = (id: number, note?: string) => this.send<Reservation>('PATCH', `/reservations/${id}/approve`, { note });
  reject = (id: number, note?: string) => this.send<Reservation>('PATCH', `/reservations/${id}/reject`, { note });
  cancelReservation = (id: number) => this.send<Reservation>('PATCH', `/reservations/${id}/cancel`);

  // ---- contracts
  myContracts = () => this.get<Contract[]>('/contracts/me');
  contracts = (status?: ContractStatus | null) => this.get<Contract[]>('/contracts', { status });
  terminate = (id: number) => this.send<Contract>('PATCH', `/contracts/${id}/terminate`);

  // ---- payments
  myPayments = () => this.get<Payment[]>('/payments/me');
  payments = (status?: PaymentStatus | null) => this.get<Payment[]>('/payments', { status });
  markPaid = (id: number) => this.send<Payment>('PATCH', `/payments/${id}/pay`);
  runDailyJob = () => this.send<DailyJobResult>('POST', '/jobs/daily');

  // ---- maintenance
  myMaintenance = () => this.get<Maintenance[]>('/maintenance/me');
  maintenance = (status?: MaintenanceStatus | null) => this.get<Maintenance[]>('/maintenance', { status });
  reportProblem = (m: MaintenanceCreate) => this.send<Maintenance>('POST', '/maintenance', m);
  updateMaintenance = (id: number, body: { status: MaintenanceStatus; blocksRoom?: boolean; comment?: string }) =>
    this.send<Maintenance>('PATCH', `/maintenance/${id}/status`, body);
}

/** Turns any HTTP error into a sentence a user can read. */
export function errorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    const body = err.error;
    if (body?.fieldErrors) {
      return Object.values(body.fieldErrors as Record<string, string>).join(' · ');
    }
    if (body?.message) return body.message;
    if (err.status === 0) return 'Cannot reach the server. Is the API Gateway running?';
    if (err.status === 401) return 'Your session has expired, please sign in again.';
    if (err.status === 403) return 'You are not allowed to do this.';
    return `Request failed (${err.status})`;
  }
  return 'Something went wrong';
}
