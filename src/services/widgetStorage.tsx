import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import {
  EMPTY_WIDGET_SNAPSHOT,
  TODAY_TASKS_WIDGET_NAME,
  type WidgetSnapshot,
} from '@/services/widgetTypes';
import { TodayTasksWidget } from '@/widgets/TodayTasksWidget';

export const WIDGET_SNAPSHOT_FILE = 'widget-snapshot.json';

export function getWidgetSnapshotPath(): string {
  return `${FileSystem.documentDirectory}${WIDGET_SNAPSHOT_FILE}`;
}

export async function persistWidgetSnapshotFile(snapshot: WidgetSnapshot): Promise<void> {
  await FileSystem.writeAsStringAsync(getWidgetSnapshotPath(), JSON.stringify(snapshot));
}

export async function loadWidgetSnapshotFromFile(): Promise<WidgetSnapshot> {
  try {
    const path = getWidgetSnapshotPath();
    const info = await FileSystem.getInfoAsync(path);
    if (!info.exists) return EMPTY_WIDGET_SNAPSHOT;

    const raw = await FileSystem.readAsStringAsync(path);
    return JSON.parse(raw) as WidgetSnapshot;
  } catch {
    return EMPTY_WIDGET_SNAPSHOT;
  }
}

export async function requestTodayTasksWidgetUpdate(snapshot?: WidgetSnapshot): Promise<void> {
  if (Platform.OS !== 'android') return;

  try {
    const { requestWidgetUpdate } = await import('react-native-android-widget');
    const data = snapshot ?? (await loadWidgetSnapshotFromFile());

    await requestWidgetUpdate({
      widgetName: TODAY_TASKS_WIDGET_NAME,
      renderWidget: () => <TodayTasksWidget snapshot={data} />,
    });
  } catch (error) {
    console.warn('Widget update skipped:', error);
  }
}
