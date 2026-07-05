import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { TimeInput } from '@/components/TimeInput';
import { radius, spacing, type ThemeColors } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';
import { isValidTaskTimeInput } from '@/utils/dates';

interface TimePickerProps {
  hasTime: boolean;
  timeInput: string;
  onToggleHasTime: (value: boolean) => void;
  onChangeTimeInput: (value: string) => void;
}

export function TimePicker({
  hasTime,
  timeInput,
  onToggleHasTime,
  onChangeTimeInput,
}: TimePickerProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const timeError =
    hasTime && timeInput.trim().length > 0 && !isValidTaskTimeInput(timeInput)
      ? 'Формат: ЧЧ:ММ (00:00–23:59)'
      : hasTime && timeInput.trim().length === 0
        ? 'Укажите время'
        : null;

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>Время</Text>
      <View style={styles.toggleRow}>
        <Pressable
          onPress={() => {
            onToggleHasTime(false);
            onChangeTimeInput('');
          }}
          style={[styles.toggleChip, !hasTime && styles.toggleChipActive]}
        >
          <Text style={[styles.toggleText, !hasTime && styles.toggleTextActive]}>Весь день</Text>
        </Pressable>
        <Pressable
          onPress={() => onToggleHasTime(true)}
          style={[styles.toggleChip, hasTime && styles.toggleChipActive]}
        >
          <Text style={[styles.toggleText, hasTime && styles.toggleTextActive]}>Указать время</Text>
        </Pressable>
      </View>

      {hasTime ? (
        <>
          <TimeInput value={timeInput} onChange={onChangeTimeInput} />
          {timeError ? <Text style={styles.error}>{timeError}</Text> : null}
        </>
      ) : null}
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    wrapper: {
      marginBottom: spacing.md,
    },
    label: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.textSecondary,
      marginBottom: spacing.sm,
      letterSpacing: 0.3,
    },
    toggleRow: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginBottom: spacing.sm,
    },
    toggleChip: {
      flex: 1,
      paddingVertical: spacing.sm + 2,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
    },
    toggleChipActive: {
      backgroundColor: colors.primaryLight,
      borderColor: colors.primary,
    },
    toggleText: {
      fontSize: 14,
      color: colors.textSecondary,
      fontWeight: '500',
    },
    toggleTextActive: {
      color: colors.primary,
      fontWeight: '600',
    },
    error: {
      fontSize: 13,
      color: colors.danger,
      marginTop: -spacing.sm,
      marginBottom: spacing.sm,
    },
  });
}
