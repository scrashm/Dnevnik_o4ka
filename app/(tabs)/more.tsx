import { LinearGradient } from 'expo-linear-gradient';
import { useMemo } from 'react';
import { Platform, ScrollView, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card } from '@/components/Card';
import { WidgetInstructions } from '@/components/WidgetPreview';
import { spacing, type ThemeColors, type ThemeScheme } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';

export default function MoreScreen() {
  const { colors, scheme, setScheme } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const headerGradient: [string, string, string] =
    scheme === 'dark' ? ['#2A2438', '#3D3450', '#2A2438'] : ['#EDE8F5', '#F5F0E8', '#EDE8F5'];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={headerGradient} style={styles.header}>
          <Text style={styles.title}>⚙️ Ещё</Text>
          <Text style={styles.subtitle}>Оформление и виджет</Text>
        </LinearGradient>

        <Card style={styles.sectionCard}>
          <Text style={styles.cardTitle}>🎨 Оформление</Text>
          <View style={styles.themeRow}>
            {(['light', 'dark'] as ThemeScheme[]).map((option) => {
              const active = scheme === option;
              const label = option === 'light' ? '☀️ Светлая' : '🌙 Тёмная';
              return (
                <Pressable
                  key={option}
                  onPress={() => setScheme(option)}
                  style={[styles.themeChip, active && styles.themeChipActive]}
                >
                  <Text style={[styles.themeChipText, active && styles.themeChipTextActive]}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        {Platform.OS === 'android' ? (
          <View style={styles.widgetSection}>
            <Text style={styles.sectionTitle}>📱 Виджет «Задачи на сегодня»</Text>
            <WidgetInstructions />
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      paddingBottom: spacing.xl,
    },
    header: {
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
      color: colors.text,
    },
    subtitle: {
      fontSize: 14,
      color: colors.textSecondary,
      marginTop: spacing.xs,
    },
    sectionCard: {
      marginHorizontal: spacing.lg,
      marginTop: spacing.md,
    },
    cardTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.text,
      marginBottom: spacing.sm,
    },
    themeRow: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
    themeChip: {
      flex: 1,
      paddingVertical: spacing.sm + 2,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
    },
    themeChipActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primaryLight,
    },
    themeChipText: {
      fontSize: 14,
      fontWeight: '500',
      color: colors.textSecondary,
    },
    themeChipTextActive: {
      color: colors.primary,
      fontWeight: '600',
    },
    widgetSection: {
      marginTop: spacing.lg,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: colors.text,
      paddingHorizontal: spacing.lg,
      marginBottom: spacing.xs,
    },
  });
}
