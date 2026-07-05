import { getAllCounters, getExcludedDaysMap, getSetting, getTasksByDate, setSetting } from '@/db/database';
import { persistWidgetSnapshotFile, requestTodayTasksWidgetUpdate } from '@/services/widgetStorage';
import type { WidgetSnapshot } from '@/services/widgetTypes';
import { countCounterDays, toDateString } from '@/utils/dates';

export const WIDGET_SNAPSHOT_KEY = 'widget_snapshot';

export type { WidgetSnapshot } from '@/services/widgetTypes';

export async function refreshWidgetSnapshot(): Promise<WidgetSnapshot> {
  const today = toDateString();
  const [tasks, counters, excludedMap] = await Promise.all([
    getTasksByDate(today),
    getAllCounters(),
    getExcludedDaysMap(),
  ]);

  const snapshot: WidgetSnapshot = {
    updatedAt: new Date().toISOString(),
    today,
    tasks: tasks.map((t) => ({ title: t.title, done: t.done, time: t.time })),
    counters: counters.slice(0, 3).map((c) => ({
      title: c.title,
      days: countCounterDays(c.startDate, excludedMap[c.id] ?? []),
      color: c.color,
      icon: c.icon,
    })),
  };

  await setSetting(WIDGET_SNAPSHOT_KEY, JSON.stringify(snapshot));
  await persistWidgetSnapshotFile(snapshot);
  await requestTodayTasksWidgetUpdate(snapshot);
  return snapshot;
}

export async function getWidgetSnapshot(): Promise<WidgetSnapshot | null> {
  const raw = await getSetting(WIDGET_SNAPSHOT_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as WidgetSnapshot;
  } catch {
    return null;
  }
}
