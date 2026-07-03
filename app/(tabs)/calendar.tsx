import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Calendar, DateData, MarkedDates } from 'react-native-calendars';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ColorPicker } from '@/components/ColorPicker';
import { Input } from '@/components/Input';
import { ModalSheet } from '@/components/ModalSheet';
import { TimePicker } from '@/components/TimePicker';
import {
  addTask,
  deleteTask,
  getTaskMarkersInMonth,
  getTasksByDate,
  toggleTask,
} from '@/db/database';
import type { CalendarTask } from '@/types';
import { DEFAULT_TASK_COLOR } from '@/types';
import { radius, spacing, type ThemeColors } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';
import { formatDate, formatTaskTime, toDateString } from '@/utils/dates';

export default function CalendarScreen() {
  const { colors, calendarTheme } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [selectedDate, setSelectedDate] = useState(toDateString());
  const [tasks, setTasks] = useState<CalendarTask[]>([]);
  const [markedDates, setMarkedDates] = useState<MarkedDates>({});
  const [modalVisible, setModalVisible] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [taskColor, setTaskColor] = useState<string>(DEFAULT_TASK_COLOR);
  const [hasTime, setHasTime] = useState(false);
  const [taskTime, setTaskTime] = useState<string | null>(null);
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1 };
  });

  const buildMarkedDates = useCallback(
    (markers: Record<string, { color: string }[]>, selected: string): MarkedDates => {
      const marked: MarkedDates = {};

      Object.entries(markers).forEach(([date, dots]) => {
        marked[date] = {
          dots: dots.map((dot, index) => ({
            key: `${date}-${index}`,
            color: dot.color,
          })),
        };
      });

      marked[selected] = {
        ...(marked[selected] || {}),
        selected: true,
        selectedColor: colors.primary,
      };

      return marked;
    },
    [colors.primary]
  );

  const loadTasks = useCallback(async (date: string) => {
    const data = await getTasksByDate(date);
    setTasks(data);
  }, []);

  const loadMarkedDates = useCallback(
    async (year: number, month: number, selected: string) => {
      const markers = await getTaskMarkersInMonth(year, month);
      setMarkedDates(buildMarkedDates(markers, selected));
    },
    [buildMarkedDates]
  );

  const refresh = useCallback(async () => {
    await loadTasks(selectedDate);
    await loadMarkedDates(currentMonth.year, currentMonth.month, selectedDate);
  }, [selectedDate, currentMonth, loadTasks, loadMarkedDates]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const resetTaskForm = () => {
    setNewTaskTitle('');
    setTaskColor(DEFAULT_TASK_COLOR);
    setHasTime(false);
    setTaskTime(null);
  };

  const onDayPress = (day: DateData) => {
    setSelectedDate(day.dateString);
    loadTasks(day.dateString);
    setMarkedDates((prev) => buildMarkedDates(stripSelection(prev), day.dateString));
  };

  const onMonthChange = (month: DateData) => {
    setCurrentMonth({ year: month.year, month: month.month });
    loadMarkedDates(month.year, month.month, selectedDate);
  };

  const handleAddTask = async () => {
    if (!newTaskTitle.trim()) return;
    await addTask(selectedDate, newTaskTitle, taskColor, hasTime ? taskTime : null);
    resetTaskForm();
    setModalVisible(false);
    await refresh();
  };

  const handleToggle = async (task: CalendarTask) => {
    await toggleTask(task.id, !task.done);
    await loadTasks(selectedDate);
  };

  const handleDelete = (task: CalendarTask) => {
    Alert.alert('Удалить задачу?', task.title, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: async () => {
          await deleteTask(task.id);
          await refresh();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <LinearGradient
        colors={['#5B7FA6', '#7B9EB8', '#9BB8CC']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <Text style={styles.title}>📅 Календарь</Text>
      </LinearGradient>

      <Calendar
        key={colors.background}
        current={selectedDate}
        onDayPress={onDayPress}
        onMonthChange={onMonthChange}
        markedDates={markedDates}
        markingType="multi-dot"
        theme={calendarTheme}
        style={styles.calendar}
        firstDay={1}
      />

      <View style={styles.tasksSection}>
        <View style={styles.tasksHeader}>
          <Text style={styles.tasksTitle}>{formatDate(selectedDate)}</Text>
          <Pressable style={styles.addButton} onPress={() => setModalVisible(true)}>
            <Ionicons name="add" size={22} color={colors.surfaceElevated} />
          </Pressable>
        </View>

        <ScrollView style={styles.tasksList} showsVerticalScrollIndicator={false}>
          {tasks.length === 0 ? (
            <Card>
              <Text style={styles.emptyText}>Нет задач на этот день</Text>
              <Button
                title="Добавить задачу"
                variant="secondary"
                size="sm"
                onPress={() => setModalVisible(true)}
                style={styles.emptyButton}
              />
            </Card>
          ) : (
            tasks.map((task) => (
              <Pressable key={task.id} onLongPress={() => handleDelete(task)}>
                <Card style={[styles.taskCard, { borderLeftColor: task.color, borderLeftWidth: 4 }]}>
                  <Pressable onPress={() => handleToggle(task)} style={styles.taskCheck}>
                    <Ionicons
                      name={task.done ? 'checkmark-circle' : 'ellipse-outline'}
                      size={24}
                      color={task.done ? colors.success : task.color}
                    />
                  </Pressable>
                  <View style={styles.taskBody}>
                    <Text style={[styles.taskTitle, task.done && styles.taskDone]}>{task.title}</Text>
                    <Text style={styles.taskMeta}>
                      {task.time ? `🕐 ${formatTaskTime(task.time)}` : '🌙 Весь день'}
                    </Text>
                  </View>
                </Card>
              </Pressable>
            ))
          )}
        </ScrollView>
      </View>

      <ModalSheet
        visible={modalVisible}
        onClose={() => {
          resetTaskForm();
          setModalVisible(false);
        }}
        title="Новая задача"
        onSave={handleAddTask}
        saveDisabled={!newTaskTitle.trim()}
      >
        <Text style={styles.modalDate}>{formatDate(selectedDate)}</Text>
        <Input
          label="Задача"
          placeholder="Что нужно сделать?"
          value={newTaskTitle}
          onChangeText={setNewTaskTitle}
          autoFocus
        />
        <ColorPicker label="Цвет" selected={taskColor} onSelect={setTaskColor} />
        <TimePicker
          hasTime={hasTime}
          time={taskTime}
          onToggleHasTime={setHasTime}
          onSelectTime={setTaskTime}
        />
      </ModalSheet>
    </SafeAreaView>
  );
}

function stripSelection(marked: MarkedDates): Record<string, { color: string }[]> {
  const markers: Record<string, { color: string }[]> = {};
  Object.entries(marked).forEach(([date, value]) => {
    if (value.dots?.length) {
      markers[date] = value.dots.map((dot) => ({ color: dot.color }));
    }
  });
  return markers;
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
      marginBottom: spacing.md,
    },
    title: {
      fontSize: 28,
      fontWeight: '700',
      color: '#fff',
    },
    calendar: {
      marginHorizontal: spacing.md,
      borderRadius: radius.lg,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: colors.borderLight,
    },
    tasksSection: {
      flex: 1,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
    },
    tasksHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: spacing.md,
    },
    tasksTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: colors.text,
      textTransform: 'capitalize',
    },
    addButton: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    tasksList: {
      flex: 1,
    },
    taskCard: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: spacing.sm,
      paddingVertical: spacing.sm + 4,
    },
    taskCheck: {
      marginRight: spacing.sm,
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
    emptyText: {
      fontSize: 15,
      color: colors.textSecondary,
      textAlign: 'center',
    },
    emptyButton: {
      marginTop: spacing.md,
    },
    modalDate: {
      fontSize: 14,
      color: colors.textSecondary,
      marginBottom: spacing.md,
      textTransform: 'capitalize',
    },
  });
}
