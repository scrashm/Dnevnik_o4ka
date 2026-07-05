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

/** Parses "H:MM" or "HH:MM" into normalized "HH:MM", or null if invalid. */
export function parseTaskTimeInput(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const match = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function isValidTaskTimeInput(input: string): boolean {
  return parseTaskTimeInput(input) !== null;
}

export function splitTaskTimeParts(value: string): { hours: string; minutes: string } {
  const trimmed = value.trim();
  if (!trimmed) return { hours: '', minutes: '' };

  if (trimmed.includes(':')) {
    const [hoursPart, minutesPart = ''] = trimmed.split(':');
    return {
      hours: hoursPart.replace(/\D/g, '').slice(0, 2),
      minutes: minutesPart.replace(/\D/g, '').slice(0, 2),
    };
  }

  const digits = trimmed.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) {
    return { hours: digits, minutes: '' };
  }

  return {
    hours: digits.slice(0, 2),
    minutes: digits.slice(2, 4),
  };
}

export function joinTaskTimeParts(hours: string, minutes: string): string {
  if (!hours && !minutes) return '';
  if (!minutes) return hours;
  return `${hours}:${minutes}`;
}

/** Formats raw digit input into HH:MM as the user types. */
export function formatTaskTimeDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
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
