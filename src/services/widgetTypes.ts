export const TODAY_TASKS_WIDGET_NAME = 'TodayTasks';

export interface WidgetTaskItem {
  title: string;
  done: boolean;
  time: string | null;
}

export interface WidgetSnapshot {
  updatedAt: string;
  today: string;
  tasks: WidgetTaskItem[];
  counters: { title: string; days: number; color: string; icon: string }[];
}

export const EMPTY_WIDGET_SNAPSHOT: WidgetSnapshot = {
  updatedAt: '',
  today: '',
  tasks: [],
  counters: [],
};
