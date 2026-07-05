import { Ionicons } from '@expo/vector-icons';
import { useMemo, type ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView, Swipeable } from 'react-native-gesture-handler';
import { radius, spacing, type ThemeColors } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';

interface SwipeableRowProps {
  children: ReactNode;
  onDelete: () => void;
  enabled?: boolean;
}

export function SwipeableRow({ children, onDelete, enabled = true }: SwipeableRowProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  if (!enabled) return <>{children}</>;

  const renderRightActions = (
    _progress: Animated.AnimatedInterpolation<number>,
    dragX: Animated.AnimatedInterpolation<number>
  ) => {
    const scale = dragX.interpolate({
      inputRange: [-80, 0],
      outputRange: [1, 0.6],
      extrapolate: 'clamp',
    });

    return (
      <Pressable style={styles.deleteAction} onPress={onDelete}>
        <Animated.View style={[styles.deleteInner, { transform: [{ scale }] }]}>
          <Ionicons name="trash-outline" size={22} color="#fff" />
          <Text style={styles.deleteText}>Удалить</Text>
        </Animated.View>
      </Pressable>
    );
  };

  return (
    <GestureHandlerRootView style={styles.rowRoot}>
      <Swipeable renderRightActions={renderRightActions} overshootRight={false} friction={2}>
        {children}
      </Swipeable>
    </GestureHandlerRootView>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    rowRoot: {
      width: '100%',
    },
    deleteAction: {
      justifyContent: 'center',
      marginBottom: spacing.sm,
    },
    deleteInner: {
      backgroundColor: colors.danger,
      justifyContent: 'center',
      alignItems: 'center',
      width: 88,
      height: '100%',
      borderRadius: radius.lg,
      marginLeft: spacing.sm,
      gap: 4,
    },
    deleteText: {
      color: '#fff',
      fontSize: 11,
      fontWeight: '600',
    },
  });
}
