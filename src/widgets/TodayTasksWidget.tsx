import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import type { WidgetSnapshot } from '@/services/widgetTypes';
import { formatDate } from '@/utils/dates';

const WIDGET_BG = '#2C2A26';
const WIDGET_TEXT = '#F5F0E8';
const WIDGET_MUTED = '#A8A29E';
const WIDGET_ACCENT = '#5C8A6B';

function formatTodayLabel(today: string): string {
  if (!today) return 'Сегодня';
  try {
    return formatDate(today, 'd MMMM');
  } catch {
    return 'Сегодня';
  }
}

export function TodayTasksWidget({ snapshot }: { snapshot: WidgetSnapshot }) {
  const activeTasks = snapshot.tasks.filter((task) => !task.done).slice(0, 4);
  const doneCount = snapshot.tasks.filter((task) => task.done).length;

  return (
    <FlexWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: WIDGET_BG,
        borderRadius: 16,
        padding: 16,
        flexDirection: 'column',
      }}
    >
      <FlexWidget
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 10,
        }}
      >
        <TextWidget
          text="📋 Дневник"
          style={{ fontSize: 13, fontWeight: '700', color: WIDGET_ACCENT }}
        />
        <TextWidget
          text={formatTodayLabel(snapshot.today)}
          style={{ fontSize: 12, color: WIDGET_MUTED }}
        />
      </FlexWidget>

      {activeTasks.length === 0 ? (
        <FlexWidget style={{ flex: 1, justifyContent: 'center' }}>
          <TextWidget
            text={snapshot.tasks.length > 0 ? 'Все задачи выполнены 🎉' : 'Нет задач на сегодня'}
            style={{ fontSize: 14, color: WIDGET_MUTED }}
          />
        </FlexWidget>
      ) : (
        <FlexWidget style={{ flexDirection: 'column', flexGap: 6 }}>
          {activeTasks.map((task, index) => (
            <FlexWidget
              key={`${task.title}-${index}`}
              style={{ flexDirection: 'row', alignItems: 'center', flexGap: 8 }}
            >
              <TextWidget text="●" style={{ fontSize: 10, color: WIDGET_ACCENT }} />
              <FlexWidget style={{ flex: 1, flexDirection: 'column' }}>
                <TextWidget
                  text={task.title}
                  style={{ fontSize: 14, color: WIDGET_TEXT, fontWeight: '600' }}
                  maxLines={1}
                />
                {task.time ? (
                  <TextWidget
                    text={`🕐 ${task.time}`}
                    style={{ fontSize: 11, color: WIDGET_MUTED }}
                  />
                ) : null}
              </FlexWidget>
            </FlexWidget>
          ))}
        </FlexWidget>
      )}

      {doneCount > 0 ? (
        <TextWidget
          text={`✓ Выполнено: ${doneCount}`}
          style={{ fontSize: 11, color: WIDGET_MUTED, marginTop: 8 }}
        />
      ) : null}
    </FlexWidget>
  );
}
