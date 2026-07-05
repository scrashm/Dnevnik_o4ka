import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { AD_ITEMS } from '@/assets/adAssets';
import { radius, spacing, type ThemeColors } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';

const ROTATE_INTERVAL = 8000;

export function AdBanner() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [index, setIndex] = useState(() => Math.floor(Math.random() * AD_ITEMS.length));
  const enterAnim = useRef(new Animated.Value(0)).current;
  const swapAnim = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  const goToNext = useCallback(() => {
    if (AD_ITEMS.length < 2) return;

    Animated.timing(swapAnim, {
      toValue: 0,
      duration: 280,
      easing: Easing.in(Easing.ease),
      useNativeDriver: true,
    }).start(() => {
      setIndex((prev) => (prev + 1) % AD_ITEMS.length);
      Animated.timing(swapAnim, {
        toValue: 1,
        duration: 320,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start();
    });
  }, [swapAnim]);

  useEffect(() => {
    Animated.timing(enterAnim, {
      toValue: 1,
      duration: 500,
      easing: Easing.out(Easing.back(1.2)),
      useNativeDriver: true,
    }).start();
  }, [enterAnim]);

  useEffect(() => {
    if (AD_ITEMS.length < 2) return;

    progressAnim.setValue(0);
    const progress = Animated.timing(progressAnim, {
      toValue: 1,
      duration: ROTATE_INTERVAL,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    progress.start();

    const timer = setTimeout(goToNext, ROTATE_INTERVAL);

    return () => {
      clearTimeout(timer);
      progress.stop();
    };
  }, [index, goToNext, progressAnim]);

  const ad = AD_ITEMS[index];

  const handlePress = () => {
    if (!ad.url) return;
    Linking.openURL(ad.url).catch(() => {});
  };

  const enterStyle = {
    opacity: enterAnim,
    transform: [
      {
        translateX: enterAnim.interpolate({ inputRange: [0, 1], outputRange: [50, 0] }),
      },
    ],
  };

  const swapStyle = {
    opacity: swapAnim,
    transform: [
      {
        scale: swapAnim.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }),
      },
    ],
  };

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View style={enterStyle}>
      <Pressable onPress={handlePress}>
        <Animated.View style={[styles.card, swapStyle]}>
          <Image source={ad.image} style={styles.image} resizeMode="cover" />
          <View style={styles.body}>
            <View style={styles.labelRow}>
              <Ionicons name="megaphone-outline" size={12} color={colors.textMuted} />
              <Text style={styles.label}>Реклама</Text>
            </View>
            <Text style={styles.caption} numberOfLines={5}>
              {ad.caption}
            </Text>
            <View style={styles.linkRow}>
              {ad.url ? (
                <>
                  <Text style={styles.linkText}>Открыть</Text>
                  <Ionicons name="arrow-forward" size={13} color={colors.primary} />
                </>
              ) : null}
            </View>
          </View>

          <View style={styles.progressTrack}>
            <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surfaceElevated,
      borderRadius: radius.lg,
      padding: spacing.sm,
      paddingBottom: spacing.sm + 4,
      borderWidth: 1,
      borderColor: colors.borderLight,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 1,
      shadowRadius: 8,
      elevation: 3,
      overflow: 'hidden',
    },
    image: {
      width: 84,
      height: 84,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
    },
    body: {
      flex: 1,
      marginLeft: spacing.sm + 2,
      paddingRight: spacing.xs,
    },
    labelRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      marginBottom: 2,
    },
    label: {
      fontSize: 10,
      color: colors.textMuted,
      fontWeight: '600',
      letterSpacing: 0.5,
      textTransform: 'uppercase',
    },
    caption: {
      fontSize: 13,
      color: colors.text,
      fontWeight: '600',
      lineHeight: 17,
    },
    linkRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      marginTop: 4,
    },
    linkText: {
      fontSize: 12,
      color: colors.primary,
      fontWeight: '600',
    },
    progressTrack: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      height: 2,
      backgroundColor: colors.borderLight,
    },
    progressFill: {
      height: 2,
      backgroundColor: colors.primary,
      borderRadius: 1,
    },
  });
}
