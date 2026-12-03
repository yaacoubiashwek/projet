// Mirrors the residence-service DTOs.

export type RoomType = 'SINGLE' | 'DOUBLE' | 'TRIPLE';
export type RoomStatus = 'AVAILABLE' | 'FULL' | 'MAINTENANCE';
export type ReservationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';
export type ContractStatus = 'ACTIVE' | 'TERMINATED' | 'EXPIRED';
export type PaymentStatus = 'UNPAID' | 'PAID' | 'LATE' | 'CANCELLED';
export type MaintenanceCategory =
  'PLUMBING' | 'ELECTRICITY' | 'FURNITURE' | 'HEATING' | 'INTERNET' | 'CLEANING' | 'OTHER';
export type MaintenancePriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type MaintenanceStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';

export interface Building {
  id: number;
  name: string;
  address: string | null;
  description: string | null;
}

export interface BuildingRequest {
  name: string;
  address?: string | null;
  description?: string | null;
}

export interface Room {
  id: number;
  buildingId: number;
  buildingName: string;
  number: string;
  floor: number;
  type: RoomType;
  capacity: number;
  occupants: number;
  freeBeds: number;
  monthlyPrice: number;
  status: RoomStatus;
}

export interface RoomRequest {
  buildingId: number;
  number: string;
  floor: number;
  type: RoomType;
  capacity: number;
  monthlyPrice: number;
}

export interface Reservation {
  id: number;
  studentId: string;
  studentUsername: string;
  roomId: number;
  roomNumber: string;
  buildingName: string;
  startDate: string;
  endDate: string;
  status: ReservationStatus;
  studentNote: string | null;
  decisionNote: string | null;
  decidedBy: string | null;
  createdAt: string;
  decidedAt: string | null;
}

export interface ReservationRequest {
  roomId: number;
  startDate: string;
  endDate: string;
  note?: string;
}

export interface Contract {
  id: number;
  reservationId: number;
  studentId: string;
  studentUsername: string;
  roomId: number;
  roomNumber: string;
  buildingName: string;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  status: ContractStatus;
  createdAt: string;
  closedAt: string | null;
}

export interface Payment {
  id: number;
  contractId: number;
  studentId: string;
  period: string;
  amount: number;
  dueDate: string;
  paidAt: string | null;
  status: PaymentStatus;
}

export interface Maintenance {
  id: number;
  roomId: number;
  roomNumber: string;
  buildingName: string;
  reportedBy: string;
  reportedByUsername: string;
  category: MaintenanceCategory;
  priority: MaintenancePriority;
  description: string;
  status: MaintenanceStatus;
  blocksRoom: boolean;
  managerComment: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
}

export interface MaintenanceCreate {
  roomId: number;
  category: MaintenanceCategory;
  priority: MaintenancePriority;
  description: string;
}

export interface DailyJobResult {
  paymentsFlaggedLate: number;
  contractsExpired: number;
}
