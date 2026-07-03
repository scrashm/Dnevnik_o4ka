import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { TIME_PRESETS } from '@/types';
import { radius, spacing, type ThemeColors } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';

interface TimePickerProps {
  hasTime: boolean;
  time: string | null;
  onToggleHasTime: (value: boolean) => void;
  onSelectTime: (time: string | null) => void;
}

export function TimePicker({ hasTime, time, onToggleHasTime, onSelectTime }: TimePickerProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>Время</Text>
      <View style={styles.toggleRow}>
        <Pressable
          onPress={() => {
            onToggleHasTime(false);
            onSelectTime(null);
          }}
          style={[styles.toggleChip, !hasTime && styles.toggleChipActive]}
        >
          <Text style={[styles.toggleText, !hasTime && styles.toggleTextActive]}>Весь день</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            onToggleHasTime(true);
            if (!time) onSelectTime(TIME_PRESETS[2]);
          }}
          style={[styles.toggleChip, hasTime && styles.toggleChipActive]}
        >
          <Text style={[styles.toggleText, hasTime && styles.toggleTextActive]}>Указать время</Text>
        </Pressable>
      </View>

      {hasTime ? (
        <View style={styles.timeRow}>
          {TIME_PRESETS.map((preset) => (
            <Pressable
              key={preset}
              onPress={() => onSelectTime(preset)}
              style={[styles.timeChip, time === preset && styles.timeChipActive]}
            >
              <Text style={[styles.timeText, time === preset && styles.timeTextActive]}>{preset}</Text>
            </Pressable>
          ))}
        </View>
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
    timeRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    timeChip: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: radius.full,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    timeChipActive: {
      backgroundColor: colors.primaryLight,
      borderColor: colors.primary,
    },
    timeText: {
      fontSize: 14,
      color: colors.textSecondary,
    },
    timeTextActive: {
      color: colors.primary,
      fontWeight: '600',
    },
  });
}
