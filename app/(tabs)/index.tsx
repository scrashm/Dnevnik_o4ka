import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AdBanner } from '@/components/AdBanner';
import { Card } from '@/components/Card';
import { useCounters, useDiaryEntries, useTodayTasks } from '@/hooks/useData';
import { DIARY_TYPE_META } from '@/types';
import { spacing, type ThemeColors } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';
import { countCounterDays, formatDate, formatTaskTime, pluralDays, toDateString } from '@/utils/dates';

export default function HomeScreen() {
  const router = useRouter();
  const { colors, scheme, toggle } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { counters, excludedMap, refresh: refreshCounters } = useCounters();
  const { entries, refresh: refreshDiary } = useDiaryEntries();
  const { tasks, refresh: refreshTasks } = useTodayTasks();

  useFocusEffect(
    useCallback(() => {
      refreshCounters();
      refreshDiary();
      refreshTasks();
    }, [refreshCounters, refreshDiary, refreshTasks])
  );

  const today = toDateString();
  const todayTasks = tasks.filter((t) => !t.done);
  const recentThought = entries.find((e) => e.type === 'thought');

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={['#5C8A6B', '#7BA88B', '#8BB8A8']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <View style={styles.greetingRow}>
            <View style={styles.greetingText}>
              <Text style={styles.greeting}>👋 Добрый день</Text>
              <Text style={styles.date}>{formatDate(today)}</Text>
            </View>
            <Pressable style={styles.themeToggle} onPress={toggle} hitSlop={8}>
              <Ionicons
                name={scheme === 'dark' ? 'sunny' : 'moon'}
                size={20}
                color="#fff"
              />
            </Pressable>
          </View>

          <View style={styles.adWrap}>
            <AdBanner />
          </View>
        </LinearGradient>

        {counters.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>⏱️ СЧЁТЧИКИ</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.counterScroll}>
              {counters.slice(0, 4).map((counter) => {
                const excluded = excludedMap[counter.id] ?? [];
                const days = countCounterDays(counter.startDate, excluded);
                return (
                  <Pressable
                    key={counter.id}
                    onPress={() => router.push('/counters')}
                    style={[styles.counterChip, { borderColor: counter.color }]}
                  >
                    <Text style={[styles.counterDays, { color: counter.color }]}>{days}</Text>
                    <Text style={styles.counterTitle} numberOfLines={1}>
                      {counter.title}
                    </Text>
                    <Text style={styles.counterSub}>{pluralDays(days)}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        ) : null}

        <View style={styles.section}>
          <View style={styles.sectionRow}>
            <Text style={styles.sectionLabel}>📋 ЗАДАЧИ НА СЕГОДНЯ</Text>
            <Pressable onPress={() => router.push('/calendar')}>
              <Text style={styles.link}>Календарь →</Text>
            </Pressable>
          </View>
          <Card>
            {tasks.length === 0 ? (
              <Text style={styles.emptyText}>Нет задач на сегодня</Text>
            ) : (
              tasks.map((task) => (
                <View key={task.id} style={styles.taskRow}>
                  <View style={[styles.taskDot, { backgroundColor: task.color }]} />
                  <Ionicons
                    name={task.done ? 'checkmark-circle' : 'ellipse-outline'}
                    size={20}
                    color={task.done ? colors.success : task.color}
                  />
                  <View style={styles.taskTextWrap}>
                    <Text style={[styles.taskText, task.done && styles.taskDone]}>{task.title}</Text>
                    <Text style={styles.taskTime}>
                      {task.time ? `🕐 ${formatTaskTime(task.time)}` : '🌙 Весь день'}
                    </Text>
                  </View>
                </View>
              ))
            )}
            {todayTasks.length > 0 ? (
              <Text style={styles.taskHint}>
                Осталось: {todayTasks.length} из {tasks.length}
              </Text>
            ) : null}
          </Card>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionRow}>
            <Text style={styles.sectionLabel}>📔 ДНЕВНИК</Text>
            <Pressable onPress={() => router.push('/diary')}>
              <Text style={styles.link}>Открыть →</Text>
            </Pressable>
          </View>
          <Card>
            {recentThought ? (
              <>
                <View style={styles.diaryBadge}>
                  <Text style={styles.diaryBadgeText}>
                    {DIARY_TYPE_META.thought.emoji} Последняя мысль
                  </Text>
                </View>
                <Text style={styles.diaryTitle} numberOfLines={1}>
                  {recentThought.title || 'Без названия'}
                </Text>
                <Text style={styles.diaryContent} numberOfLines={3}>
                  {recentThought.content}
                </Text>
              </>
            ) : (
              <Text style={styles.emptyText}>Запишите первую мысль или день ✨</Text>
            )}
          </Card>
        </View>

        <View style={styles.quickActions}>
          <QuickAction
            icon="add-circle-outline"
            label="Задача"
            color="#6B8F71"
            styles={styles}
            onPress={() => router.push('/calendar')}
          />
          <QuickAction
            icon="timer-outline"
            label="Счётчик"
            color="#7B9EB8"
            styles={styles}
            onPress={() => router.push('/counters')}
          />
          <QuickAction
            icon="create-outline"
            label="Запись"
            color="#9B8BB8"
            styles={styles}
            onPress={() => router.push('/diary')}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function QuickAction({
  icon,
  label,
  color,
  styles,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  color: string;
  styles: ReturnType<typeof createStyles>;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.quickAction} onPress={onPress}>
      <View style={[styles.quickActionIcon, { backgroundColor: color + '22' }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={styles.quickActionLabel}>{label}</Text>
    </Pressable>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: spacing.lg,
      paddingBottom: spacing.xxl,
    },
    header: {
      marginBottom: spacing.xl,
      marginHorizontal: -spacing.lg,
      marginTop: -spacing.lg,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.xl,
      paddingBottom: spacing.lg,
      borderBottomLeftRadius: 28,
      borderBottomRightRadius: 28,
    },
    greetingRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
    },
    greetingText: {
      flex: 1,
    },
    greeting: {
      fontSize: 28,
      fontWeight: '700',
      color: '#fff',
    },
    date: {
      fontSize: 16,
      color: 'rgba(255,255,255,0.9)',
      marginTop: spacing.xs,
      textTransform: 'capitalize',
    },
    themeToggle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: 'rgba(255,255,255,0.2)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    adWrap: {
      marginTop: spacing.md,
    },
    section: {
      marginBottom: spacing.lg,
    },
    sectionRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.sm,
    },
    sectionLabel: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.textMuted,
      letterSpacing: 1,
      marginBottom: spacing.sm,
    },
    link: {
      fontSize: 14,
      color: colors.primary,
      fontWeight: '500',
      marginBottom: spacing.sm,
    },
    counterScroll: {
      marginHorizontal: -spacing.lg,
      paddingHorizontal: spacing.lg,
    },
    counterChip: {
      backgroundColor: colors.surfaceElevated,
      borderRadius: 16,
      padding: spacing.md,
      marginRight: spacing.sm,
      minWidth: 120,
      borderWidth: 2,
    },
    counterDays: {
      fontSize: 32,
      fontWeight: '700',
    },
    counterTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
      marginTop: spacing.xs,
    },
    counterSub: {
      fontSize: 12,
      color: colors.textSecondary,
    },
    taskRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.xs,
    },
    taskDot: {
      width: 4,
      height: 28,
      borderRadius: 2,
    },
    taskTextWrap: {
      flex: 1,
    },
    taskText: {
      fontSize: 16,
      color: colors.text,
    },
    taskTime: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 1,
    },
    taskDone: {
      textDecorationLine: 'line-through',
      color: colors.textMuted,
    },
    taskHint: {
      fontSize: 13,
      color: colors.textSecondary,
      marginTop: spacing.sm,
    },
    emptyText: {
      fontSize: 15,
      color: colors.textSecondary,
      textAlign: 'center',
      paddingVertical: spacing.sm,
    },
    diaryBadge: {
      alignSelf: 'flex-start',
      backgroundColor: colors.primaryLight,
      paddingHorizontal: spacing.sm,
      paddingVertical: 2,
      borderRadius: 8,
      marginBottom: spacing.xs,
    },
    diaryBadgeText: {
      fontSize: 12,
      color: colors.primary,
      fontWeight: '600',
    },
    diaryTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.text,
      marginBottom: spacing.xs,
    },
    diaryContent: {
      fontSize: 14,
      color: colors.textSecondary,
      lineHeight: 20,
    },
    quickActions: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      marginTop: spacing.md,
      paddingTop: spacing.lg,
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
    },
    quickAction: {
      alignItems: 'center',
      gap: spacing.xs,
    },
    quickActionIcon: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },
    quickActionLabel: {
      fontSize: 13,
      color: colors.textSecondary,
      fontWeight: '500',
    },
  });
}
