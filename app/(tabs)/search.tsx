import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card } from '@/components/Card';
import { Input } from '@/components/Input';
import { SwipeableRow } from '@/components/SwipeableRow';
import { deleteDiaryEntry, deleteTask, searchDiaryEntries, searchTasks } from '@/db/database';
import { usePullRefresh } from '@/hooks/usePullRefresh';
import {
  DIARY_TYPE_LABELS,
  DIARY_TYPE_META,
  type CalendarTask,
  type DiaryEntry,
} from '@/types';
import { radius, spacing, type ThemeColors } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';
import { formatDate, formatTaskTime } from '@/utils/dates';

export default function SearchScreen() {
  const router = useRouter();
  const { colors, scheme } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [tasks, setTasks] = useState<CalendarTask[]>([]);
  const [entries, setEntries] = useState<DiaryEntry[]>([]);

  const headerGradient: [string, string, string] =
    scheme === 'dark' ? ['#1A2A1F', '#243528', '#1A2A1F'] : ['#E8F0EA', '#D4E8D8', '#E8F0EA'];

  const runSearch = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (trimmed.length < 2) {
      setTasks([]);
      setEntries([]);
      return;
    }

    setLoading(true);
    try {
      const [taskResults, entryResults] = await Promise.all([
        searchTasks(trimmed),
        searchDiaryEntries(trimmed),
      ]);
      setTasks(taskResults);
      setEntries(entryResults);
    } finally {
      setLoading(false);
    }
  }, []);

  const { refreshControl } = usePullRefresh(() => runSearch(query));

  const handleQueryChange = (text: string) => {
    setQuery(text);
    runSearch(text);
  };

  const handleDeleteTask = (task: CalendarTask) => {
    Alert.alert('Удалить задачу?', task.title, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: async () => {
          await deleteTask(task.id);
          runSearch(query);
        },
      },
    ]);
  };

  const handleDeleteEntry = (entry: DiaryEntry) => {
    Alert.alert('Удалить запись?', entry.title || 'Запись будет удалена', [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: async () => {
          await deleteDiaryEntry(entry.id);
          runSearch(query);
        },
      },
    ]);
  };

  const openTask = (task: CalendarTask) => {
    router.push({
      pathname: '/calendar',
      params: { date: task.date, taskId: String(task.id) },
    });
  };

  const hasQuery = query.trim().length >= 2;
  const isEmpty = hasQuery && !loading && tasks.length === 0 && entries.length === 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <LinearGradient colors={headerGradient} style={styles.header}>
        <Text style={styles.title}>🔍 Поиск</Text>
        <Text style={styles.subtitle}>Задачи и записи дневника</Text>
        <Input
          placeholder="Введите текст для поиска..."
          value={query}
          onChangeText={handleQueryChange}
          autoCorrect={false}
          style={styles.searchInput}
        />
      </LinearGradient>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : !hasQuery ? (
        <ScrollView
          contentContainerStyle={styles.centerScroll}
          refreshControl={refreshControl}
        >
          <Text style={styles.hint}>Минимум 2 символа для поиска</Text>
        </ScrollView>
      ) : isEmpty ? (
        <ScrollView
          contentContainerStyle={styles.centerScroll}
          refreshControl={refreshControl}
        >
          <Text style={styles.hint}>Ничего не найдено</Text>
        </ScrollView>
      ) : (
        <SectionList
          sections={[
            { key: 'tasks', title: '📋 Задачи', data: tasks },
            { key: 'entries', title: '📔 Записи', data: entries },
          ]}
          refreshControl={refreshControl}
          keyExtractor={(item) =>
            'done' in item ? `task-${item.id}` : `entry-${item.id}`
          }
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) =>
            section.data.length > 0 ? (
              <Text style={styles.sectionTitle}>{section.title}</Text>
            ) : null
          }
          renderItem={({ item, section }) => {
            if (section.key === 'tasks') {
              const task = item as CalendarTask;
              return (
                <SwipeableRow onDelete={() => handleDeleteTask(task)}>
                  <Pressable onPress={() => openTask(task)}>
                    <Card style={[styles.taskCard, { borderLeftColor: task.color, borderLeftWidth: 4 }]}>
                      <View style={styles.taskBody}>
                        <Text style={[styles.taskTitle, task.done && styles.taskDone]}>{task.title}</Text>
                        <Text style={styles.taskMeta}>
                          {formatDate(task.date, 'd MMM yyyy')}
                          {task.time ? ` · 🕐 ${formatTaskTime(task.time)}` : ''}
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                    </Card>
                  </Pressable>
                </SwipeableRow>
              );
            }

            const entry = item as DiaryEntry;
            const meta = DIARY_TYPE_META[entry.type];
            return (
              <SwipeableRow onDelete={() => handleDeleteEntry(entry)}>
                <Card style={styles.entryCard}>
                  <View style={styles.entryHeader}>
                    <Text style={styles.entryType}>
                      {meta.emoji} {DIARY_TYPE_LABELS[entry.type]}
                    </Text>
                    <Text style={styles.entryDate}>{formatDate(entry.date, 'd MMM yyyy')}</Text>
                  </View>
                  {entry.title ? <Text style={styles.entryTitle}>{entry.title}</Text> : null}
                  <Text style={styles.entryContent} numberOfLines={3}>
                    {entry.content}
                  </Text>
                </Card>
              </SwipeableRow>
            );
          }}
          renderSectionFooter={({ section }) => {
            if (section.data.length === 0) {
              return (
                <Text style={styles.sectionEmpty}>
                  {section.key === 'tasks' ? 'Задач не найдено' : 'Записей не найдено'}
                </Text>
              );
            }
            return null;
          }}
        />
      )}
    </SafeAreaView>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.lg,
      paddingBottom: spacing.md,
      borderBottomLeftRadius: 28,
      borderBottomRightRadius: 28,
      marginBottom: spacing.sm,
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
      marginBottom: spacing.md,
    },
    searchInput: {
      marginBottom: 0,
    },
    center: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.lg,
    },
    centerScroll: {
      flexGrow: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.lg,
    },
    hint: {
      fontSize: 15,
      color: colors.textMuted,
      textAlign: 'center',
    },
    list: {
      paddingHorizontal: spacing.lg,
      paddingBottom: spacing.xl,
    },
    sectionTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.textSecondary,
      marginTop: spacing.md,
      marginBottom: spacing.sm,
    },
    sectionEmpty: {
      fontSize: 14,
      color: colors.textMuted,
      fontStyle: 'italic',
      marginBottom: spacing.md,
    },
    taskCard: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: spacing.sm,
    },
    taskBody: {
      flex: 1,
    },
    taskTitle: {
      fontSize: 16,
      color: colors.text,
    },
    taskMeta: {
      fontSize: 13,
      color: colors.textSecondary,
      marginTop: 2,
    },
    taskDone: {
      textDecorationLine: 'line-through',
      color: colors.textMuted,
    },
    entryCard: {
      marginBottom: spacing.sm,
    },
    entryHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: spacing.xs,
    },
    entryType: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    entryDate: {
      fontSize: 12,
      color: colors.textMuted,
    },
    entryTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.text,
      marginBottom: spacing.xs,
    },
    entryContent: {
      fontSize: 14,
      color: colors.textSecondary,
      lineHeight: 20,
    },
  });
}
