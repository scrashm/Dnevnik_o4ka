import React from 'react';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { loadWidgetSnapshotFromFile } from '@/services/widgetStorage';
import { TODAY_TASKS_WIDGET_NAME } from '@/services/widgetTypes';
import { TodayTasksWidget } from '@/widgets/TodayTasksWidget';

export async function widgetTaskHandler(props: WidgetTaskHandlerProps): Promise<void> {
  if (props.widgetInfo.widgetName !== TODAY_TASKS_WIDGET_NAME) return;

  const snapshot = await loadWidgetSnapshotFromFile();

  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED':
      props.renderWidget(<TodayTasksWidget snapshot={snapshot} />);
      break;
    default:
      break;
  }
}
