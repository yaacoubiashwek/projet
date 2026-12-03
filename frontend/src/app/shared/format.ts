import { Pipe, PipeTransform } from '@angular/core';

/** Visual style + label for every status the API returns. */
const STATUS: Record<string, [string, string]> = {
  AVAILABLE: ['success', 'Available'],
  FULL: ['', 'Full'],
  MAINTENANCE: ['warn', 'Maintenance'],
  PENDING: ['warn', 'Pending'],
  APPROVED: ['success', 'Approved'],
  REJECTED: ['danger', 'Rejected'],
  CANCELLED: ['', 'Cancelled'],
  COMPLETED: ['info', 'Completed'],
  ACTIVE: ['success', 'Active'],
  TERMINATED: ['', 'Terminated'],
  EXPIRED: ['info', 'Expired'],
  UNPAID: ['info', 'Unpaid'],
  PAID: ['success', 'Paid'],
  LATE: ['danger', 'Late'],
  OPEN: ['accent', 'Open'],
  IN_PROGRESS: ['info', 'In progress'],
  RESOLVED: ['success', 'Resolved'],
  LOW: ['', 'Low'],
  MEDIUM: ['warn', 'Medium'],
  HIGH: ['danger', 'High'],
};

@Pipe({ name: 'badgeClass' })
export class BadgeClassPipe implements PipeTransform {
  transform(status: string | null | undefined): string {
    return 'badge ' + (STATUS[status ?? '']?.[0] ?? '');
  }
}

@Pipe({ name: 'label' })
export class LabelPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) return '';
    return STATUS[value]?.[1] ?? value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, ' ');
  }
}

@Pipe({ name: 'tnd' })
export class TndPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    if (value === null || value === undefined) return '—';
    return new Intl.NumberFormat('fr-TN', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(value) + ' TND';
  }
}

@Pipe({ name: 'day' })
export class DayPipe implements PipeTransform {
  transform(value: string | null | undefined, withYear = true): string {
    if (!value) return '—';
    const d = new Date(value.length === 10 ? value + 'T00:00:00' : value);
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}) });
  }
}

@Pipe({ name: 'period' })
export class PeriodPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) return '—';
    const [y, m] = value.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  }
}

@Pipe({ name: 'ago' })
export class AgoPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) return '';
    const s = (Date.now() - new Date(value).getTime()) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return `${Math.floor(s / 60)} min ago`;
    if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
    const days = Math.floor(s / 86400);
    return days === 1 ? 'yesterday' : `${days} days ago`;
  }
}

export const FORMAT = [BadgeClassPipe, LabelPipe, TndPipe, DayPipe, PeriodPipe, AgoPipe] as const;

export const CATEGORY_ICON: Record<string, string> = {
  PLUMBING: 'drop', ELECTRICITY: 'bolt', FURNITURE: 'sofa', HEATING: 'flame',
  INTERNET: 'wifi', CLEANING: 'broom', OTHER: 'dots',
};

export function isoDate(d: Date): string {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
}

export function monthsBetween(start: string, end: string): number {
  if (!start || !end) return 0;
  const [ys, ms] = start.split('-').map(Number);
  const [ye, me] = end.split('-').map(Number);
  return Math.max(0, (ye - ys) * 12 + (me - ms) + 1);
}
