import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { WEEKDAY_LABELS } from '@/types';
import { radius, spacing, type ThemeColors } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';

interface RecurrencePickerProps {
  selected: number[];
  onChange: (days: number[]) => void;
}

export function RecurrencePicker({ selected, onChange }: RecurrencePickerProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const selectedSet = useMemo(() => new Set(selected), [selected]);

  const toggle = (day: number) => {
    if (selectedSet.has(day)) {
      onChange(selected.filter((d) => d !== day));
    } else {
      onChange([...selected, day].sort((a, b) => a - b));
    }
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Повторять по дням</Text>
      <View style={styles.row}>
        {WEEKDAY_LABELS.map((label, index) => {
          const day = index + 1;
          const active = selectedSet.has(day);
          return (
            <Pressable
              key={label}
              onPress={() => toggle(day)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
      {selected.length > 0 ? (
        <Text style={styles.hint}>🔁 Задача появится каждую выбранную неделю</Text>
      ) : (
        <Text style={styles.hint}>Без выбора — только на выбранную дату</Text>
      )}
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    wrap: {
      marginBottom: spacing.md,
    },
    label: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.textSecondary,
      marginBottom: spacing.sm,
    },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 4,
    },
    chip: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: spacing.sm,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    chipActive: {
      backgroundColor: colors.primaryLight,
      borderColor: colors.primary,
    },
    chipText: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    chipTextActive: {
      color: colors.primary,
    },
    hint: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: spacing.sm,
    },
  });
}
