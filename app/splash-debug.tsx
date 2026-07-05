import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  STARTUP_IMAGES,
  STARTUP_SOUNDS,
  clearStartupPins,
  getPinnedStartupAssets,
  pickRandom,
  pinStartupAssets,
  type StartupImageAsset,
  type StartupSoundAsset,
} from '@/assets/startupAssets';
import { Button } from '@/components/Button';
import { StartupSplash, type StartupPlaybackReport } from '@/components/StartupSplash';
import { playStartupSound, releaseStartupPlayer } from '@/services/startupAudio';
import { spacing, type ThemeColors } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';

export default function SplashDebugScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [selectedImage, setSelectedImage] = useState<StartupImageAsset>(() => STARTUP_IMAGES[0]);
  const [selectedSound, setSelectedSound] = useState<StartupSoundAsset>(() => STARTUP_SOUNDS[0]);
  const [pinnedImage, setPinnedImage] = useState<StartupImageAsset | null>(null);
  const [pinnedSound, setPinnedSound] = useState<StartupSoundAsset | null>(null);
  const [previewKey, setPreviewKey] = useState(0);
  const [showPreview, setShowPreview] = useState(false);
  const [lastReport, setLastReport] = useState<StartupPlaybackReport | null>(null);
  const [soundStatus, setSoundStatus] = useState<string | null>(null);
  const previewPlayer = useRef<Awaited<ReturnType<typeof playStartupSound>>['player']>(null);

  const loadPins = useCallback(async () => {
    const pinned = await getPinnedStartupAssets();
    setPinnedImage(pinned.image);
    setPinnedSound(pinned.sound);
    if (pinned.image) setSelectedImage(pinned.image);
    if (pinned.sound) setSelectedSound(pinned.sound);
  }, []);

  useEffect(() => {
    loadPins();
    return () => releaseStartupPlayer(previewPlayer.current);
  }, [loadPins]);

  const playSoundOnly = async (sound: StartupSoundAsset) => {
    releaseStartupPlayer(previewPlayer.current);
    setSoundStatus('Загрузка…');
    const result = await playStartupSound(sound.source);
    previewPlayer.current = result.player;
    if (result.ok) {
      setSoundStatus(`✓ Играет (${result.loadMs} мс)`);
    } else {
      setSoundStatus(`✗ ${result.error ?? 'Ошибка'}`);
    }
  };

  const pickRandomPair = () => {
    setSelectedImage(pickRandom(STARTUP_IMAGES));
    setSelectedSound(pickRandom(STARTUP_SOUNDS));
  };

  const runPreview = () => {
    setShowPreview(true);
    setPreviewKey((k) => k + 1);
  };

  const handlePin = async () => {
    await pinStartupAssets(selectedImage.id, selectedSound.id);
    await loadPins();
  };

  const handleClearPin = async () => {
    await clearStartupPins();
    await loadPins();
  };

  const handlePreviewFinish = useCallback(() => {
    setShowPreview(false);
  }, []);

  const handlePlaybackReport = useCallback((report: StartupPlaybackReport) => {
    setLastReport(report);
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8} style={styles.back}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.title}>🎬 Заставка</Text>
          <Text style={styles.subtitle}>Отладка картинок и звуков</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {pinnedImage && pinnedSound ? (
          <View style={styles.pinBanner}>
            <Text style={styles.pinText}>
              Закреплено: {pinnedImage.label} + {pinnedSound.label}
            </Text>
          </View>
        ) : (
          <Text style={styles.hint}>Сейчас при запуске — случайная пара</Text>
        )}

        <Text style={styles.sectionTitle}>Картинки ({STARTUP_IMAGES.length})</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imageRow}>
          {STARTUP_IMAGES.map((item) => {
            const active = item.id === selectedImage.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setSelectedImage(item)}
                style={[styles.thumbWrap, active && styles.thumbActive]}
              >
                <Image source={item.source} style={styles.thumb} resizeMode="cover" />
                <Text style={styles.thumbLabel} numberOfLines={1}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={styles.sectionTitle}>Звуки ({STARTUP_SOUNDS.length})</Text>
        {STARTUP_SOUNDS.map((item) => {
          const active = item.id === selectedSound.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => setSelectedSound(item)}
              style={[styles.soundRow, active && styles.soundRowActive]}
            >
              <View style={styles.soundInfo}>
                <Text style={styles.soundLabel}>{item.label}</Text>
                <Text style={styles.soundId}>{item.id}</Text>
              </View>
              <Pressable
                onPress={() => playSoundOnly(item)}
                style={styles.playBtn}
                hitSlop={8}
              >
                <Ionicons name="play" size={18} color={colors.primary} />
              </Pressable>
            </Pressable>
          );
        })}

        {soundStatus ? <Text style={styles.status}>{soundStatus}</Text> : null}

        {lastReport ? (
          <View style={styles.report}>
            <Text style={styles.reportTitle}>Последний прогон</Text>
            <Text style={styles.reportLine}>
              {lastReport.image.label} · {lastReport.sound.label}
            </Text>
            <Text style={[styles.reportLine, lastReport.soundOk ? styles.ok : styles.fail]}>
              Звук: {lastReport.soundOk ? `OK (${lastReport.soundLoadMs} мс)` : lastReport.soundError}
            </Text>
          </View>
        ) : null}

        <View style={styles.actions}>
          <Button title="▶ Показать заставку" onPress={runPreview} />
          <Button title="🎲 Случайная пара" variant="secondary" onPress={pickRandomPair} />
          <Button title="📌 Закрепить для запуска" variant="secondary" onPress={handlePin} />
          {pinnedImage ? (
            <Button title="Сбросить закрепление" variant="ghost" onPress={handleClearPin} />
          ) : null}
        </View>

        <Text style={styles.footerHint}>
          Долгое нажатие «Добрый день» на главной открывает этот экран. Закреплённая пара
          будет показываться при каждом запуске вместо случайной.
        </Text>
      </ScrollView>

      {showPreview ? (
        <StartupSplash
          key={previewKey}
          imageOverride={selectedImage}
          soundOverride={selectedSound}
          showDebugLabel
          onPlaybackReport={handlePlaybackReport}
          onFinish={handlePreviewFinish}
        />
      ) : null}
    </SafeAreaView>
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
      alignItems: 'center',
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      gap: spacing.sm,
    },
    back: {
      padding: spacing.xs,
    },
    headerText: {
      flex: 1,
    },
    title: {
      fontSize: 22,
      fontWeight: '700',
      color: colors.text,
    },
    subtitle: {
      fontSize: 13,
      color: colors.textSecondary,
      marginTop: 2,
    },
    content: {
      paddingHorizontal: spacing.lg,
      paddingBottom: spacing.xl,
    },
    hint: {
      fontSize: 13,
      color: colors.textMuted,
      marginBottom: spacing.md,
    },
    pinBanner: {
      backgroundColor: colors.primaryLight,
      borderRadius: 10,
      padding: spacing.md,
      marginBottom: spacing.md,
    },
    pinText: {
      fontSize: 13,
      color: colors.text,
      fontWeight: '600',
    },
    sectionTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.textSecondary,
      marginTop: spacing.md,
      marginBottom: spacing.sm,
    },
    imageRow: {
      marginBottom: spacing.sm,
    },
    thumbWrap: {
      width: 96,
      marginRight: spacing.sm,
      borderRadius: 10,
      overflow: 'hidden',
      borderWidth: 2,
      borderColor: 'transparent',
    },
    thumbActive: {
      borderColor: colors.primary,
    },
    thumb: {
      width: 96,
      height: 96,
      backgroundColor: colors.surface,
    },
    thumbLabel: {
      fontSize: 10,
      color: colors.textSecondary,
      textAlign: 'center',
      paddingVertical: 4,
      backgroundColor: colors.surfaceElevated,
    },
    soundRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      borderRadius: 10,
      backgroundColor: colors.surfaceElevated,
      marginBottom: spacing.xs,
      borderWidth: 1,
      borderColor: colors.borderLight,
    },
    soundRowActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primaryLight,
    },
    soundInfo: {
      flex: 1,
    },
    soundLabel: {
      fontSize: 15,
      color: colors.text,
      fontWeight: '500',
    },
    soundId: {
      fontSize: 11,
      color: colors.textMuted,
      marginTop: 2,
    },
    playBtn: {
      padding: spacing.sm,
    },
    status: {
      fontSize: 13,
      color: colors.textSecondary,
      marginTop: spacing.sm,
    },
    report: {
      marginTop: spacing.md,
      padding: spacing.md,
      backgroundColor: colors.surface,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.borderLight,
    },
    reportTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.textSecondary,
      marginBottom: spacing.xs,
    },
    reportLine: {
      fontSize: 13,
      color: colors.text,
      marginTop: 2,
    },
    ok: {
      color: colors.success,
    },
    fail: {
      color: colors.danger,
    },
    actions: {
      marginTop: spacing.lg,
      gap: spacing.sm,
    },
    footerHint: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: spacing.lg,
      lineHeight: 18,
    },
  });
}
