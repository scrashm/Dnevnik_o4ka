import { useMemo, useRef } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { radius, spacing, type ThemeColors } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';
import { joinTaskTimeParts, splitTaskTimeParts } from '@/utils/dates';

interface TimeInputProps {
  value: string;
  onChange: (value: string) => void;
}

function shouldFocusMinutesAfterHours(hours: string): boolean {
  if (hours.length >= 2) return true;
  if (hours.length === 1) {
    const digit = Number(hours);
    return digit >= 3 && digit <= 9;
  }
  return false;
}

export function TimeInput({ value, onChange }: TimeInputProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const hoursRef = useRef<TextInput>(null);
  const minutesRef = useRef<TextInput>(null);

  const { hours, minutes } = splitTaskTimeParts(value);

  const focusMinutes = () => {
    minutesRef.current?.focus();
  };

  const focusHours = () => {
    hoursRef.current?.focus();
  };

  const handleHoursChange = (text: string) => {
    const digits = text.replace(/\D/g, '');

    if (digits.length <= 2) {
      const nextHours = digits;
      onChange(joinTaskTimeParts(nextHours, minutes));
      if (shouldFocusMinutesAfterHours(nextHours)) {
        focusMinutes();
      }
      return;
    }

    const nextHours = digits.slice(0, 2);
    const overflow = digits.slice(2);
    const nextMinutes = (minutes + overflow).slice(0, 2);
    onChange(joinTaskTimeParts(nextHours, nextMinutes));
    focusMinutes();
  };

  const handleMinutesChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, 2);
    onChange(joinTaskTimeParts(hours, digits));
  };

  const handleMinutesKeyPress = (key: string) => {
    if (key === 'Backspace' && minutes.length === 0) {
      const trimmedHours = hours.slice(0, -1);
      onChange(joinTaskTimeParts(trimmedHours, ''));
      focusHours();
    }
  };

  return (
    <View style={styles.wrapper}>
      <Pressable style={styles.field} onPress={focusHours}>
        <TextInput
          ref={hoursRef}
          value={hours}
          onChangeText={handleHoursChange}
          keyboardType="number-pad"
          maxLength={2}
          placeholder="ЧЧ"
          placeholderTextColor={colors.textMuted}
          style={styles.segment}
          selectTextOnFocus
        />
      </Pressable>

      <Text style={styles.separator}>:</Text>

      <Pressable style={styles.field} onPress={focusMinutes}>
        <TextInput
          ref={minutesRef}
          value={minutes}
          onChangeText={handleMinutesChange}
          onKeyPress={({ nativeEvent }) => handleMinutesKeyPress(nativeEvent.key)}
          keyboardType="number-pad"
          maxLength={2}
          placeholder="ММ"
          placeholderTextColor={colors.textMuted}
          style={styles.segment}
          selectTextOnFocus
        />
      </Pressable>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    wrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm + 2,
      marginBottom: spacing.md,
    },
    field: {
      flex: 1,
    },
    segment: {
      fontSize: 20,
      fontWeight: '600',
      color: colors.text,
      textAlign: 'center',
      paddingVertical: spacing.xs,
      minWidth: 48,
    },
    separator: {
      fontSize: 22,
      fontWeight: '700',
      color: colors.textSecondary,
      marginHorizontal: spacing.sm,
    },
  });
}
