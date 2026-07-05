import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/Card';
import type { WidgetSnapshot } from '@/services/widgetTypes';
import { radius, spacing, type ThemeColors } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';
import { formatDate } from '@/utils/dates';

interface WidgetPreviewProps {
  snapshot: WidgetSnapshot | null;
}

export function WidgetPreview({ snapshot }: WidgetPreviewProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const tasks = snapshot?.tasks.filter((task) => !task.done).slice(0, 4) ?? [];
  const doneCount = snapshot?.tasks.filter((task) => task.done).length ?? 0;
  const todayLabel = snapshot?.today ? formatDate(snapshot.today, 'd MMMM') : 'Сегодня';

  return (
    <View style={styles.previewFrame}>
      <View style={styles.widget}>
        <View style={styles.header}>
          <Text style={styles.brand}>📋 Дневник</Text>
          <Text style={styles.date}>{todayLabel}</Text>
        </View>

        {tasks.length === 0 ? (
          <Text style={styles.empty}>
            {(snapshot?.tasks.length ?? 0) > 0 ? 'Все задачи выполнены 🎉' : 'Нет задач на сегодня'}
          </Text>
        ) : (
          tasks.map((task, index) => (
            <View key={`${task.title}-${index}`} style={styles.row}>
              <Text style={styles.dot}>●</Text>
              <View style={styles.rowBody}>
                <Text style={styles.title} numberOfLines={1}>
                  {task.title}
                </Text>
                {task.time ? <Text style={styles.time}>🕐 {task.time}</Text> : null}
              </View>
            </View>
          ))
        )}

        {doneCount > 0 ? <Text style={styles.done}>✓ Выполнено: {doneCount}</Text> : null}
      </View>
      <Text style={styles.caption}>Так виджет выглядит на рабочем столе</Text>
    </View>
  );
}

export function WidgetInstructions() {
  const { colors } = useTheme();
  const styles = useMemo(() => createInstructionStyles(colors), [colors]);

  const steps = [
    'Установите приложение на телефон (APK, не Expo Go)',
    'Долго нажмите на пустое место рабочего стола Android',
    'Выберите «Виджеты» → найдите «Дневник»',
    'Перетащите «Задачи на сегодня» на экран',
    'Откройте приложение — виджет обновится автоматически',
  ];

  return (
    <Card style={styles.card}>
      <Text style={styles.title}>Как добавить виджет</Text>
      {steps.map((step, index) => (
        <View key={step} style={styles.stepRow}>
          <View style={styles.stepNum}>
            <Text style={styles.stepNumText}>{index + 1}</Text>
          </View>
          <Text style={styles.stepText}>{step}</Text>
        </View>
      ))}
      <Text style={styles.note}>
        Виджет доступен только в установленной сборке (APK). В Expo Go его нет.
      </Text>
    </Card>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    previewFrame: {
      marginHorizontal: spacing.lg,
      marginTop: spacing.md,
    },
    widget: {
      backgroundColor: '#2C2A26',
      borderRadius: radius.lg,
      padding: spacing.md,
      minHeight: 140,
      borderWidth: 1,
      borderColor: colors.border,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.sm,
    },
    brand: {
      color: '#5C8A6B',
      fontSize: 13,
      fontWeight: '700',
    },
    date: {
      color: '#A8A29E',
      fontSize: 12,
    },
    empty: {
      color: '#A8A29E',
      fontSize: 14,
      marginTop: spacing.sm,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.sm,
      marginBottom: 6,
    },
    dot: {
      color: '#5C8A6B',
      fontSize: 10,
      marginTop: 4,
    },
    rowBody: {
      flex: 1,
    },
    title: {
      color: '#F5F0E8',
      fontSize: 14,
      fontWeight: '600',
    },
    time: {
      color: '#A8A29E',
      fontSize: 11,
      marginTop: 1,
    },
    done: {
      color: '#A8A29E',
      fontSize: 11,
      marginTop: spacing.sm,
    },
    caption: {
      fontSize: 12,
      color: colors.textMuted,
      textAlign: 'center',
      marginTop: spacing.sm,
    },
  });
}

function createInstructionStyles(colors: ThemeColors) {
  return StyleSheet.create({
    card: {
      marginHorizontal: spacing.lg,
      marginTop: spacing.md,
    },
    title: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.text,
      marginBottom: spacing.sm,
    },
    stepRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.sm,
      marginBottom: spacing.sm,
    },
    stepNum: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: colors.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepNumText: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.primary,
    },
    stepText: {
      flex: 1,
      fontSize: 14,
      color: colors.textSecondary,
      lineHeight: 20,
    },
    note: {
      fontSize: 12,
      color: colors.textMuted,
      fontStyle: 'italic',
      marginTop: spacing.xs,
    },
  });
}
