export type DiaryEntryType = 'daily' | 'monthly' | 'thought';

export interface CalendarTask {
  id: number;
  date: string;
  title: string;
  done: boolean;
  color: string;
  time: string | null;
  notificationId?: string | null;
  recurrenceId?: number | null;
  createdAt: string;
}

export interface RecurringTask {
  id: number;
  title: string;
  color: string;
  time: string | null;
  weekdays: number[];
  createdAt: string;
}

export interface DayCounter {
  id: number;
  title: string;
  startDate: string;
  color: string;
  icon: string;
  createdAt: string;
}

export interface DiaryEntry {
  id: number;
  date: string;
  type: DiaryEntryType;
  title: string;
  content: string;
  mood?: number;
  createdAt: string;
  updatedAt: string;
}

export const DIARY_TYPE_LABELS: Record<DiaryEntryType, string> = {
  daily: 'День',
  monthly: 'Месяц',
  thought: 'Мысль',
};

export const DIARY_TYPE_META: Record<
  DiaryEntryType,
  { emoji: string; gradient: [string, string]; icon: string }
> = {
  daily: { emoji: '☀️', gradient: ['#5C8A6B', '#8BB8A8'], icon: 'sunny-outline' },
  monthly: { emoji: '📅', gradient: ['#C49A6C', '#E8C99A'], icon: 'calendar-outline' },
  thought: { emoji: '💭', gradient: ['#8B7BB8', '#B8A8D8'], icon: 'bulb-outline' },
};

export const ITEM_COLORS = [
  '#6B8F71',
  '#7B9EB8',
  '#B88B7B',
  '#9B8BB8',
  '#B8A87B',
  '#8BB8A8',
  '#D4849A',
  '#6BA8B8',
] as const;

export const COUNTER_COLORS = ITEM_COLORS;
export const TASK_COLORS = ITEM_COLORS;

export const COUNTER_ICONS = [
  'fitness',
  'water',
  'book',
  'leaf',
  'heart',
  'sunny',
  'moon',
  'star',
  'flame',
  'bicycle',
  'cafe',
  'musical-notes',
  'paw',
  'rocket',
  'trophy',
  'medkit',
] as const;

export const WEEKDAY_LABELS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] as const;

export const DEFAULT_TASK_COLOR = ITEM_COLORS[0];
