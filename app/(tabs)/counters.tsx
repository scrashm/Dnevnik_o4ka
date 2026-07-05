import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Calendar, DateData, MarkedDates } from 'react-native-calendars';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Card, EmptyState } from '@/components/Card';
import { ColorPicker } from '@/components/ColorPicker';
import { Input } from '@/components/Input';
import { ModalSheet } from '@/components/ModalSheet';
import {
  addCounter,
  deleteCounter,
  getExcludedDaysForCounter,
  resetCounter,
  toggleCounterExcludedDay,
} from '@/db/database';
import { useCounters } from '@/hooks/useData';
import { usePullRefresh } from '@/hooks/usePullRefresh';
import { COUNTER_COLORS, COUNTER_ICONS, type DayCounter } from '@/types';
import { radius, spacing, type ThemeColors } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';
import { countCounterDays, datesInRange, formatDate, pluralDays, toDateString } from '@/utils/dates';

const ICON_MAP: Record<string, keyof typeof Ionicons.glyphMap> = {
  fitness: 'fitness-outline',
  water: 'water-outline',
  book: 'book-outline',
  leaf: 'leaf-outline',
  heart: 'heart-outline',
  sunny: 'sunny-outline',
  moon: 'moon-outline',
  star: 'star-outline',
  flame: 'flame-outline',
  bicycle: 'bicycle-outline',
  cafe: 'cafe-outline',
  'musical-notes': 'musical-notes-outline',
  paw: 'paw-outline',
  rocket: 'rocket-outline',
  trophy: 'trophy-outline',
  medkit: 'medkit-outline',
};

export default function CountersScreen() {
  const { colors, calendarTheme } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { counters, excludedMap, refresh } = useCounters();
  const [createVisible, setCreateVisible] = useState(false);
  const [detailCounter, setDetailCounter] = useState<DayCounter | null>(null);
  const [excludedDates, setExcludedDates] = useState<string[]>([]);

  const [title, setTitle] = useState('');
  const [startDate, setStartDate] = useState(toDateString());
  const [selectedColor, setSelectedColor] = useState<string>(COUNTER_COLORS[0]);
  const [selectedIcon, setSelectedIcon] = useState<string>(COUNTER_ICONS[0]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const { refreshControl } = usePullRefresh(refresh);

  const resetForm = () => {
    setTitle('');
    setStartDate(toDateString());
    setSelectedColor(COUNTER_COLORS[0]);
    setSelectedIcon(COUNTER_ICONS[0]);
  };

  const handleAdd = async () => {
    if (!title.trim()) return;
    await addCounter(title, startDate, selectedColor, selectedIcon);
    resetForm();
    setCreateVisible(false);
    await refresh();
  };

  const openDetail = async (counter: DayCounter) => {
    const excluded = await getExcludedDaysForCounter(counter.id);
    setExcludedDates(excluded);
    setDetailCounter(counter);
  };

  const handleToggleExcluded = async (date: string) => {
    if (!detailCounter) return;
    const nowExcluded = await toggleCounterExcludedDay(detailCounter.id, date);
    setExcludedDates((prev) =>
      nowExcluded ? [...prev, date] : prev.filter((d) => d !== date)
    );
    await refresh();
  };

  const handleReset = (counter: DayCounter) => {
    Alert.alert('Сбросить счётчик?', `«${counter.title}» начнётся заново с сегодня`, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Сбросить',
        onPress: async () => {
          await resetCounter(counter.id, toDateString());
          if (detailCounter?.id === counter.id) {
            setExcludedDates([]);
            setDetailCounter({ ...counter, startDate: toDateString() });
          }
          await refresh();
        },
      },
    ]);
  };

  const handleDelete = (counter: DayCounter) => {
    Alert.alert('Удалить счётчик?', counter.title, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: async () => {
          await deleteCounter(counter.id);
          if (detailCounter?.id === counter.id) setDetailCounter(null);
          await refresh();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <LinearGradient
        colors={['#C4894A', '#D4A56C', '#E8C99A']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View>
          <Text style={styles.title}>⏱️ Счётчики</Text>
          <Text style={styles.subtitle}>Дни от выбранной даты до сегодня</Text>
        </View>
        <Pressable style={styles.addButton} onPress={() => setCreateVisible(true)}>
          <Ionicons name="add" size={24} color="#C4894A" />
        </Pressable>
      </LinearGradient>

      <FlatList
        data={counters}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        ListEmptyComponent={
          <EmptyState
            icon="🏃"
            title="Пока нет счётчиков"
            subtitle="Бегал, занимался в зале, работал"
          />
        }
        renderItem={({ item }) => (
          <CounterCard
            counter={item}
            excludedDates={excludedMap[item.id] ?? []}
            onPress={() => openDetail(item)}
            onReset={() => handleReset(item)}
            onDelete={() => handleDelete(item)}
          />
        )}
      />

      {counters.length === 0 ? (
        <View style={styles.footer}>
          <Button title="Создать счётчик" onPress={() => setCreateVisible(true)} />
        </View>
      ) : null}

      <ModalSheet
        visible={createVisible}
        onClose={() => {
          resetForm();
          setCreateVisible(false);
        }}
        title="Новый счётчик"
        onSave={handleAdd}
        saveDisabled={!title.trim()}
      >
        <Input
          label="Название"
          placeholder="Бегал, занимался в зале, работал"
          value={title}
          onChangeText={setTitle}
          autoFocus
        />

        <Text style={styles.pickerLabel}>Дата начала</Text>
        <Text style={styles.startHint}>Выберите день, с которого начинается отсчёт</Text>
        <Calendar
          current={startDate}
          onDayPress={(day: DateData) => setStartDate(day.dateString)}
          markedDates={{
            [startDate]: { selected: true, selectedColor: selectedColor },
          }}
          maxDate={toDateString()}
          theme={calendarTheme}
          style={styles.miniCalendar}
          firstDay={1}
        />
        <Text style={styles.selectedStart}>С {formatDate(startDate, 'd MMMM yyyy')}</Text>

        <ColorPicker label="Цвет" selected={selectedColor} onSelect={setSelectedColor} />

        <Text style={styles.pickerLabel}>Иконка</Text>
        <View style={styles.iconRow}>
          {COUNTER_ICONS.map((icon) => (
            <Pressable
              key={icon}
              onPress={() => setSelectedIcon(icon)}
              style={[styles.iconButton, selectedIcon === icon && styles.iconButtonSelected]}
            >
              <Ionicons
                name={ICON_MAP[icon]}
                size={22}
                color={selectedIcon === icon ? colors.primary : colors.textSecondary}
              />
            </Pressable>
          ))}
        </View>
      </ModalSheet>

      {detailCounter ? (
        <CounterDetailModal
          counter={detailCounter}
          excludedDates={excludedDates}
          onClose={() => setDetailCounter(null)}
          onToggleDay={handleToggleExcluded}
          onReset={() => handleReset(detailCounter)}
        />
      ) : null}
    </SafeAreaView>
  );
}

function CounterCard({
  counter,
  excludedDates,
  onPress,
  onReset,
  onDelete,
}: {
  counter: DayCounter;
  excludedDates: string[];
  onPress: () => void;
  onReset: () => void;
  onDelete: () => void;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const days = countCounterDays(counter.startDate, excludedDates);
  const iconName = ICON_MAP[counter.icon] || 'timer-outline';

  return (
    <Card style={[styles.counterCard, { borderLeftColor: counter.color, borderLeftWidth: 4 }]}>
      <Pressable onPress={onPress}>
        <View style={styles.counterTop}>
          <View style={[styles.counterIcon, { backgroundColor: counter.color + '22' }]}>
            <Ionicons name={iconName} size={24} color={counter.color} />
          </View>
          <View style={styles.counterInfo}>
            <Text style={styles.counterTitle}>{counter.title}</Text>
            <Text style={styles.counterSince}>
              с {formatDate(counter.startDate, 'd MMM yyyy')}
              {excludedDates.length > 0 ? ` · пропущено ${excludedDates.length}` : ''}
            </Text>
          </View>
          <View style={styles.counterDaysBlock}>
            <Text style={[styles.counterDays, { color: counter.color }]}>{days}</Text>
            <Text style={styles.counterDaysLabel}>{pluralDays(days)}</Text>
          </View>
        </View>
      </Pressable>
      <View style={styles.counterActions}>
        <Pressable onPress={onReset} style={styles.actionButton}>
          <Ionicons name="refresh-outline" size={18} color={colors.textSecondary} />
          <Text style={styles.actionText}>Сбросить</Text>
        </Pressable>
        <Pressable onPress={onDelete} style={styles.actionButton}>
          <Ionicons name="trash-outline" size={18} color={colors.danger} />
          <Text style={[styles.actionText, { color: colors.danger }]}>Удалить</Text>
        </Pressable>
      </View>
    </Card>
  );
}

function CounterDetailModal({
  counter,
  excludedDates,
  onClose,
  onToggleDay,
  onReset,
}: {
  counter: DayCounter;
  excludedDates: string[];
  onClose: () => void;
  onToggleDay: (date: string) => void;
  onReset: () => void;
}) {
  const { colors, calendarTheme } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const today = toDateString();
  const days = countCounterDays(counter.startDate, excludedDates);
  const excludedSet = useMemo(() => new Set(excludedDates), [excludedDates]);

  const markedDates: MarkedDates = useMemo(() => {
    const marked: MarkedDates = {};
    const rangeDates = datesInRange(counter.startDate, today);

    for (const dateStr of rangeDates) {
      if (excludedSet.has(dateStr)) {
        marked[dateStr] = {
          customStyles: {
            container: { backgroundColor: colors.danger + '33', borderRadius: 8 },
            text: { color: colors.danger, textDecorationLine: 'line-through' },
          },
        };
      } else {
        marked[dateStr] = {
          customStyles: {
            container: { backgroundColor: counter.color + '33', borderRadius: 8 },
            text: { color: counter.color, fontWeight: '600' },
          },
        };
      }
    }

    return marked;
  }, [counter.startDate, counter.color, today, excludedSet, colors.danger]);

  const onDayPress = (day: DateData) => {
    if (day.dateString < counter.startDate || day.dateString > today) return;
    onToggleDay(day.dateString);
  };

  return (
    <ModalSheet visible title={counter.title} onClose={onClose} saveLabel="Готово" onSave={onClose}>
      <View style={styles.detailHeader}>
        <Text style={[styles.detailDays, { color: counter.color }]}>{days}</Text>
        <Text style={styles.detailDaysLabel}>{pluralDays(days)}</Text>
      </View>

      <Text style={styles.detailHint}>
        Нажмите на день, чтобы исключить его из счётчика (например, пропустили тренировку)
      </Text>

      <Calendar
        current={counter.startDate}
        onDayPress={onDayPress}
        markedDates={markedDates}
        markingType="custom"
        minDate={counter.startDate}
        maxDate={today}
        theme={calendarTheme}
        style={styles.miniCalendar}
        firstDay={1}
      />

      <Pressable onPress={onReset} style={styles.resetLink}>
        <Ionicons name="refresh-outline" size={18} color={colors.textSecondary} />
        <Text style={styles.resetLinkText}>Сбросить с сегодня</Text>
      </Pressable>
    </ModalSheet>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.lg,
      paddingBottom: spacing.lg,
      borderBottomLeftRadius: 28,
      borderBottomRightRadius: 28,
      marginBottom: spacing.md,
    },
    title: {
      fontSize: 28,
      fontWeight: '700',
      color: '#fff',
    },
    subtitle: {
      fontSize: 14,
      color: 'rgba(255,255,255,0.9)',
      marginTop: spacing.xs,
    },
    addButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: '#fff',
      alignItems: 'center',
      justifyContent: 'center',
    },
    list: {
      paddingHorizontal: spacing.lg,
      paddingBottom: spacing.xxl,
      flexGrow: 1,
    },
    footer: {
      paddingHorizontal: spacing.lg,
      paddingBottom: spacing.lg,
    },
    counterCard: {
      marginBottom: spacing.md,
    },
    counterTop: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    counterIcon: {
      width: 48,
      height: 48,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: spacing.md,
    },
    counterInfo: {
      flex: 1,
    },
    counterTitle: {
      fontSize: 17,
      fontWeight: '600',
      color: colors.text,
    },
    counterSince: {
      fontSize: 13,
      color: colors.textSecondary,
      marginTop: 2,
    },
    counterDaysBlock: {
      alignItems: 'flex-end',
    },
    counterDays: {
      fontSize: 36,
      fontWeight: '700',
      lineHeight: 40,
    },
    counterDaysLabel: {
      fontSize: 12,
      color: colors.textSecondary,
    },
    counterActions: {
      flexDirection: 'row',
      marginTop: spacing.md,
      paddingTop: spacing.md,
      borderTopWidth: 1,
      borderTopColor: colors.borderLight,
      gap: spacing.lg,
    },
    actionButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
    actionText: {
      fontSize: 14,
      color: colors.textSecondary,
    },
    pickerLabel: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.textSecondary,
      marginBottom: spacing.sm,
      letterSpacing: 0.3,
    },
    startHint: {
      fontSize: 13,
      color: colors.textMuted,
      marginBottom: spacing.sm,
    },
    selectedStart: {
      fontSize: 14,
      color: colors.primary,
      fontWeight: '600',
      marginBottom: spacing.md,
      textTransform: 'capitalize',
    },
    miniCalendar: {
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.borderLight,
      marginBottom: spacing.md,
      overflow: 'hidden',
    },
    iconRow: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginBottom: spacing.lg,
    },
    iconButton: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconButtonSelected: {
      borderColor: colors.primary,
      backgroundColor: colors.primaryLight,
    },
    detailHeader: {
      alignItems: 'center',
      marginBottom: spacing.md,
    },
    detailDays: {
      fontSize: 48,
      fontWeight: '700',
    },
    detailDaysLabel: {
      fontSize: 14,
      color: colors.textSecondary,
    },
    detailHint: {
      fontSize: 13,
      color: colors.textSecondary,
      textAlign: 'center',
      marginBottom: spacing.md,
      lineHeight: 18,
    },
    resetLink: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.xs,
      paddingVertical: spacing.md,
    },
    resetLinkText: {
      fontSize: 14,
      color: colors.textSecondary,
    },
  });
}
