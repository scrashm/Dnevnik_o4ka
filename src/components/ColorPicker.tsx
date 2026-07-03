import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ITEM_COLORS } from '@/types';
import { spacing, type ThemeColors } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';

interface ColorPickerProps {
  label?: string;
  selected: string;
  onSelect: (color: string) => void;
  colors?: readonly string[];
}

export function ColorPicker({
  label,
  selected,
  onSelect,
  colors: palette = ITEM_COLORS,
}: ColorPickerProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.row}>
        {palette.map((color) => (
          <Pressable
            key={color}
            onPress={() => onSelect(color)}
            style={[
              styles.dot,
              { backgroundColor: color },
              selected === color && styles.dotSelected,
            ]}
          />
        ))}
      </View>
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
    row: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    dot: {
      width: 36,
      height: 36,
      borderRadius: 18,
    },
    dotSelected: {
      borderWidth: 3,
      borderColor: colors.text,
    },
  });
}
