import { eachDayOfInterval, format, parseISO } from 'date-fns';
import { ru } from 'date-fns/locale';

export function formatDate(date: string | Date, pattern = 'd MMMM yyyy'): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, pattern, { locale: ru });
}

export function formatShortDate(date: string | Date): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, 'd MMM', { locale: ru });
}

export function toDateString(date: Date = new Date()): string {
  return format(date, 'yyyy-MM-dd');
}

export function formatTaskTime(time: string | null): string | null {
  if (!time) return null;
  return time;
}

/** Inclusive day count from startDate to today, minus excluded dates in range. */
export function countCounterDays(startDate: string, excludedDates: string[] = []): number {
  const start = parseISO(startDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  start.setHours(0, 0, 0, 0);

  if (start > today) return 0;

  const excluded = new Set(excludedDates);
  const days = eachDayOfInterval({ start, end: today });
  return days.filter((day) => !excluded.has(format(day, 'yyyy-MM-dd'))).length;
}

export function daysSince(startDate: string, excludedDates: string[] = []): number {
  return countCounterDays(startDate, excludedDates);
}

export function pluralDays(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod100 >= 11 && mod100 <= 19) return `${count} дней`;
  if (mod10 === 1) return `${count} день`;
  if (mod10 >= 2 && mod10 <= 4) return `${count} дня`;
  return `${count} дней`;
}

export function datesInRange(startDate: string, endDate: string): string[] {
  const start = parseISO(startDate);
  const end = parseISO(endDate);
  if (start > end) return [];
  return eachDayOfInterval({ start, end }).map((d) => format(d, 'yyyy-MM-dd'));
}
