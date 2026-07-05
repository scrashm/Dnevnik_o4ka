import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, EmptyState } from '@/components/Card';
import { Input, TextArea } from '@/components/Input';
import { ModalSheet } from '@/components/ModalSheet';
import { MonthPicker } from '@/components/MonthPicker';
import { SwipeableRow } from '@/components/SwipeableRow';
import { deleteDiaryEntry, getTasksInMonth, saveDiaryEntry } from '@/db/database';
import { useDiaryEntries } from '@/hooks/useData';
import { usePullRefresh } from '@/hooks/usePullRefresh';
import {
  DIARY_TYPE_LABELS,
  DIARY_TYPE_META,
  type CalendarTask,
  type DiaryEntry,
  type DiaryEntryType,
} from '@/types';
import { radius, spacing, type ThemeColors } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';
import { formatDate, formatTaskTime, toDateString } from '@/utils/dates';

const TABS: { key: DiaryEntryType | 'all'; label: string; emoji: string }[] = [
  { key: 'all', label: 'Все', emoji: '✨' },
  { key: 'daily', label: 'Дни', emoji: '☀️' },
  { key: 'monthly', label: 'Месяцы', emoji: '📅' },
  { key: 'thought', label: 'Мысли', emoji: '💭' },
];

const MOOD_EMOJIS = ['😔', '😐', '🙂', '😊', '🤩'];

export default function DiaryScreen() {
  const router = useRouter();
  const { colors, scheme } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [activeTab, setActiveTab] = useState<DiaryEntryType | 'all'>('all');
  const filterType = activeTab === 'all' ? undefined : activeTab;
  const { entries, refresh } = useDiaryEntries(filterType);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingEntry, setEditingEntry] = useState<DiaryEntry | null>(null);
  const [entryType, setEntryType] = useState<DiaryEntryType>('daily');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState<number | undefined>(3);
  const [monthTasks, setMonthTasks] = useState<CalendarTask[]>([]);

  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
  });

  const monthPrefix = `${selectedMonth.year}-${String(selectedMonth.month).padStart(2, '0')}`;

  const monthlyEntries = useMemo(
    () => entries.filter((e) => e.type === 'monthly' && e.date.startsWith(monthPrefix)),
    [entries, monthPrefix]
  );

  const taskGroups = useMemo(() => {
    const map = new Map<string, CalendarTask[]>();
    for (const task of monthTasks) {
      if (task.done) continue;
      const list = map.get(task.date) ?? [];
      list.push(task);
      map.set(task.date, list);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, tasks]) => ({ date, tasks }));
  }, [monthTasks]);

  const loadMonthTasks = useCallback(async () => {
    const tasks = await getTasksInMonth(selectedMonth.year, selectedMonth.month);
    setMonthTasks(tasks);
  }, [selectedMonth.year, selectedMonth.month]);

  const reloadAll = useCallback(async () => {
    await refresh();
    if (activeTab === 'monthly') {
      await loadMonthTasks();
    }
  }, [refresh, activeTab, loadMonthTasks]);

  const { refreshControl } = usePullRefresh(reloadAll);

  const headerGradient: [string, string, string] =
    scheme === 'dark' ? ['#1F1B2E', '#2A2440', '#1F1B2E'] : ['#F5F0E8', '#EDE8F5', '#F5F0E8'];

  useFocusEffect(
    useCallback(() => {
      reloadAll();
    }, [reloadAll])
  );

  const handleMonthChange = (year: number, month: number) => {
    setSelectedMonth({ year, month });
  };

  const openCreate = (type: DiaryEntryType = 'daily') => {
    setEditingEntry(null);
    setEntryType(type);
    setTitle('');
    setContent('');
    setMood(3);
    setModalVisible(true);
  };

  const openEdit = (entry: DiaryEntry) => {
    setEditingEntry(entry);
    setEntryType(entry.type);
    setTitle(entry.title);
    setContent(entry.content);
    setMood(entry.mood ?? 3);
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!content.trim()) return;

    const date =
      entryType === 'monthly'
        ? `${monthPrefix}-01`
        : editingEntry?.date ?? toDateString();

    await saveDiaryEntry({
      id: editingEntry?.id,
      date,
      type: entryType,
      title: title.trim(),
      content: content.trim(),
      mood: entryType === 'daily' ? mood : undefined,
    });

    setModalVisible(false);
    await refresh();
    if (activeTab === 'monthly') {
      await loadMonthTasks();
    }
  };

  const handleDelete = (entry: DiaryEntry) => {
    Alert.alert('Удалить запись?', entry.title || 'Запись будет удалена', [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: async () => {
          await deleteDiaryEntry(entry.id);
          await refresh();
        },
      },
    ]);
  };

  const openTaskInCalendar = (task: CalendarTask) => {
    router.push({
      pathname: '/calendar',
      params: { date: task.date, taskId: String(task.id) },
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <LinearGradient colors={headerGradient} style={styles.headerGradient}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>📔 Дневник</Text>
            <Text style={styles.subtitle}>Мысли, дни и планы ✨</Text>
          </View>
          <Pressable style={styles.addButton} onPress={() => openCreate('daily')}>
            <Ionicons name="add" size={24} color="#fff" />
          </Pressable>
        </View>

        <View style={styles.tabs}>
          {TABS.map((tab) => (
            <Pressable
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            >
              <Text style={styles.tabEmoji}>{tab.emoji}</Text>
              <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </LinearGradient>

      {activeTab === 'monthly' ? (
        <SectionList
          sections={[
            { key: 'plans', title: '📅 Планы на месяц', data: monthlyEntries },
            { key: 'tasks', title: '📋 Задачи из календаря', data: taskGroups },
          ]}
          refreshControl={refreshControl}
          keyExtractor={(item, index) => {
            if ('id' in item) return `plan-${item.id}`;
            return `tasks-${item.date}-${index}`;
          }}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
          ListHeaderComponent={
            <>
              <MonthPicker
                year={selectedMonth.year}
                month={selectedMonth.month}
                onChange={(year, month) => {
                  handleMonthChange(year, month);
                  getTasksInMonth(year, month).then(setMonthTasks);
                }}
              />
              {monthlyEntries.length === 0 && taskGroups.length === 0 ? (
                <EmptyState
                  icon="📅"
                  title="Пока пусто"
                  subtitle="Добавьте план на месяц или задачи в календаре"
                />
              ) : null}
            </>
          }
          renderSectionHeader={({ section }) => (
            <Text style={styles.monthSectionTitle}>{section.title}</Text>
          )}
          renderItem={({ item, section }) => {
            if (section.key === 'plans') {
              const entry = item as DiaryEntry;
              return (
                <SwipeableRow onDelete={() => handleDelete(entry)}>
                  <Pressable onPress={() => openEdit(entry)}>
                    <DiaryCard entry={entry} />
                  </Pressable>
                </SwipeableRow>
              );
            }
            const group = item as { date: string; tasks: CalendarTask[] };
            if (group.tasks.length === 0) return null;
            return (
              <CalendarTaskGroup
                date={group.date}
                tasks={group.tasks}
                onTaskPress={openTaskInCalendar}
              />
            );
          }}
          renderSectionFooter={({ section }) => {
            if (section.key === 'plans' && section.data.length === 0) {
              return <Text style={styles.monthEmptyHint}>Нет общих планов на этот месяц</Text>;
            }
            if (section.key === 'tasks' && section.data.length === 0) {
              return (
                <Text style={styles.monthEmptyHint}>Нет задач в календаре на этот месяц</Text>
              );
            }
            return null;
          }}
        />
      ) : (
        <FlatList
          data={entries}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={refreshControl}
          ListEmptyComponent={
            <EmptyState
              icon="📝"
              title="Пока пусто"
              subtitle="Начните с записи за сегодня или выпишите мысль 💡"
            />
          }
          renderItem={({ item }) => (
            <SwipeableRow onDelete={() => handleDelete(item)}>
              <Pressable onPress={() => openEdit(item)}>
                <DiaryCard entry={item} />
              </Pressable>
            </SwipeableRow>
          )}
        />
      )}

      <View style={styles.quickTypes}>
        {(['daily', 'monthly', 'thought'] as DiaryEntryType[]).map((type) => {
          const meta = DIARY_TYPE_META[type];
          return (
            <Pressable key={type} style={styles.quickType} onPress={() => openCreate(type)}>
              <LinearGradient colors={meta.gradient} style={styles.quickTypeGradient}>
                <Text style={styles.quickTypeEmoji}>{meta.emoji}</Text>
              </LinearGradient>
              <Text style={styles.quickTypeLabel}>{DIARY_TYPE_LABELS[type]}</Text>
            </Pressable>
          );
        })}
      </View>

      <ModalSheet
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title={editingEntry ? '✏️ Редактировать' : '✨ Новая запись'}
        onSave={handleSave}
        saveDisabled={!content.trim()}
      >
        <View style={styles.typePicker}>
          {(['daily', 'monthly', 'thought'] as DiaryEntryType[]).map((type) => {
            const meta = DIARY_TYPE_META[type];
            const active = entryType === type;
            return (
              <Pressable key={type} onPress={() => setEntryType(type)} style={styles.typeChipWrap}>
                {active ? (
                  <LinearGradient colors={meta.gradient} style={styles.typeChip}>
                    <Text style={styles.typeChipEmoji}>{meta.emoji}</Text>
                    <Text style={styles.typeChipTextActive}>{DIARY_TYPE_LABELS[type]}</Text>
                  </LinearGradient>
                ) : (
                  <View style={[styles.typeChip, styles.typeChipInactive]}>
                    <Text style={styles.typeChipEmoji}>{meta.emoji}</Text>
                    <Text style={styles.typeChipText}>{DIARY_TYPE_LABELS[type]}</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>

        <Input
          label="Заголовок"
          placeholder={
            entryType === 'thought'
              ? 'О чём мысль? 💭'
              : entryType === 'monthly'
                ? 'Планы на месяц 📅'
                : 'Как прошёл день? ☀️'
          }
          value={title}
          onChangeText={setTitle}
        />

        <TextArea
          label="Текст"
          placeholder="Пишите свободно..."
          value={content}
          onChangeText={setContent}
        />

        {entryType === 'daily' ? (
          <View>
            <Text style={styles.moodLabel}>Настроение</Text>
            <View style={styles.moodRow}>
              {MOOD_EMOJIS.map((emoji, index) => (
                <Pressable
                  key={emoji}
                  onPress={() => setMood(index + 1)}
                  style={[styles.moodButton, mood === index + 1 && styles.moodButtonActive]}
                >
                  <Text style={styles.moodEmoji}>{emoji}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
      </ModalSheet>
    </SafeAreaView>
  );
}

function CalendarTaskGroup({
  date,
  tasks,
  onTaskPress,
}: {
  date: string;
  tasks: CalendarTask[];
  onTaskPress: (task: CalendarTask) => void;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <Card style={styles.taskGroupCard}>
      <Text style={styles.taskGroupDate}>{formatDate(date, 'd MMMM, EEEE')}</Text>
      {tasks.map((task) => (
        <Pressable key={task.id} onPress={() => onTaskPress(task)} style={styles.taskGroupRow}>
          <View style={[styles.taskGroupDot, { backgroundColor: task.color }]} />
          <Ionicons
            name={task.done ? 'checkmark-circle' : 'ellipse-outline'}
            size={18}
            color={task.done ? colors.success : task.color}
          />
          <View style={styles.taskGroupText}>
            <Text style={[styles.taskGroupTitle, task.done && styles.taskGroupDone]}>
              {task.title}
            </Text>
            <Text style={styles.taskGroupMeta}>
              {task.time ? `🕐 ${formatTaskTime(task.time)}` : '🌙 Весь день'}
              {' · нажмите для редактирования'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
        </Pressable>
      ))}
    </Card>
  );
}

function DiaryCard({ entry }: { entry: DiaryEntry }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const meta = DIARY_TYPE_META[entry.type];

  return (
    <View style={styles.diaryCardWrap}>
      <LinearGradient
        colors={[meta.gradient[0] + '22', meta.gradient[1] + '0A']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.diaryCardGradient}
      >
        <Card style={styles.diaryCard}>
          <View style={styles.diaryHeader}>
            <LinearGradient colors={meta.gradient} style={styles.typeBadge}>
              <Text style={styles.typeBadgeEmoji}>{meta.emoji}</Text>
              <Text style={styles.typeBadgeText}>{DIARY_TYPE_LABELS[entry.type]}</Text>
            </LinearGradient>
            <Text style={styles.diaryDate}>{formatDate(entry.date, 'd MMM yyyy')}</Text>
          </View>
          {entry.title ? (
            <View style={styles.titleRow}>
              <Ionicons
                name={meta.icon as keyof typeof Ionicons.glyphMap}
                size={16}
                color={meta.gradient[0]}
              />
              <Text style={[styles.diaryTitle, { color: meta.gradient[0] }]}>{entry.title}</Text>
            </View>
          ) : null}
          <Text style={styles.diaryContent} numberOfLines={4}>
            {entry.content}
          </Text>
          {entry.mood ? (
            <View style={styles.moodBadge}>
              <Text style={styles.diaryMood}>{MOOD_EMOJIS[entry.mood - 1]}</Text>
            </View>
          ) : null}
        </Card>
      </LinearGradient>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    headerGradient: {
      paddingBottom: spacing.sm,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.sm,
      paddingBottom: spacing.sm,
    },
    title: {
      fontSize: 28,
      fontWeight: '700',
      color: colors.text,
    },
    subtitle: {
      fontSize: 14,
      color: colors.textSecondary,
      marginTop: spacing.xs,
    },
    addButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: '#7B6BB8',
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#7B6BB8',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 4,
    },
    tabs: {
      flexDirection: 'row',
      paddingHorizontal: spacing.lg,
      gap: spacing.sm,
      marginBottom: spacing.sm,
    },
    tab: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    tabActive: {
      backgroundColor: colors.surfaceElevated,
      borderColor: '#9B8BB8',
      shadowColor: '#9B8BB8',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: 4,
      elevation: 2,
    },
    tabEmoji: {
      fontSize: 14,
    },
    tabText: {
      fontSize: 13,
      color: colors.textSecondary,
      fontWeight: '500',
    },
    tabTextActive: {
      color: '#9B8BB8',
      fontWeight: '600',
    },
    list: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.sm,
      paddingBottom: 110,
      flexGrow: 1,
    },
    monthSectionTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.textSecondary,
      letterSpacing: 0.5,
      marginTop: spacing.md,
      marginBottom: spacing.sm,
    },
    monthEmptyHint: {
      fontSize: 14,
      color: colors.textMuted,
      fontStyle: 'italic',
      marginBottom: spacing.md,
    },
    taskGroupCard: {
      marginBottom: spacing.md,
    },
    taskGroupDate: {
      fontSize: 15,
      fontWeight: '600',
      color: colors.text,
      marginBottom: spacing.sm,
      textTransform: 'capitalize',
    },
    taskGroupRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.xs,
    },
    taskGroupDot: {
      width: 4,
      height: 24,
      borderRadius: 2,
    },
    taskGroupText: {
      flex: 1,
    },
    taskGroupTitle: {
      fontSize: 15,
      color: colors.text,
    },
    taskGroupMeta: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 1,
    },
    taskGroupDone: {
      textDecorationLine: 'line-through',
      color: colors.textMuted,
    },
    diaryCardWrap: {
      marginBottom: spacing.md,
      borderRadius: radius.lg,
      overflow: 'hidden',
    },
    diaryCardGradient: {
      borderRadius: radius.lg,
    },
    diaryCard: {
      backgroundColor: colors.surfaceElevated,
      borderWidth: 0,
    },
    diaryHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.sm,
    },
    typeBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: spacing.sm + 2,
      paddingVertical: 4,
      borderRadius: radius.full,
    },
    typeBadgeEmoji: {
      fontSize: 12,
    },
    typeBadgeText: {
      fontSize: 12,
      fontWeight: '600',
      color: '#fff',
    },
    diaryDate: {
      fontSize: 13,
      color: colors.textMuted,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      marginBottom: spacing.xs,
    },
    diaryTitle: {
      fontSize: 17,
      fontWeight: '600',
      flex: 1,
    },
    diaryContent: {
      fontSize: 15,
      color: colors.textSecondary,
      lineHeight: 22,
    },
    moodBadge: {
      alignSelf: 'flex-start',
      marginTop: spacing.sm,
      backgroundColor: colors.surface,
      borderRadius: radius.full,
      paddingHorizontal: spacing.sm,
      paddingVertical: 2,
    },
    diaryMood: {
      fontSize: 22,
    },
    quickTypes: {
      position: 'absolute',
      bottom: spacing.lg,
      left: spacing.lg,
      right: spacing.lg,
      flexDirection: 'row',
      backgroundColor: colors.surfaceElevated,
      borderRadius: 20,
      padding: spacing.sm + 4,
      borderWidth: 1,
      borderColor: colors.borderLight,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 1,
      shadowRadius: 12,
      elevation: 4,
      justifyContent: 'space-around',
    },
    quickType: {
      alignItems: 'center',
      gap: 6,
    },
    quickTypeGradient: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
    },
    quickTypeEmoji: {
      fontSize: 20,
    },
    quickTypeLabel: {
      fontSize: 11,
      color: colors.textSecondary,
      fontWeight: '600',
    },
    typePicker: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginBottom: spacing.md,
    },
    typeChipWrap: {
      flex: 1,
    },
    typeChip: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      paddingVertical: spacing.sm + 2,
      borderRadius: radius.md,
    },
    typeChipInactive: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    typeChipEmoji: {
      fontSize: 14,
    },
    typeChipText: {
      fontSize: 13,
      color: colors.textSecondary,
    },
    typeChipTextActive: {
      fontSize: 13,
      color: '#fff',
      fontWeight: '600',
    },
    moodLabel: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.textSecondary,
      marginBottom: spacing.sm,
    },
    moodRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: spacing.lg,
    },
    moodButton: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    moodButtonActive: {
      borderColor: '#9B8BB8',
      backgroundColor: colors.primaryLight,
      transform: [{ scale: 1.1 }],
    },
    moodEmoji: {
      fontSize: 24,
    },
  });
}
