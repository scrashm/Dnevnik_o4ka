import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  STARTUP_IMAGES,
  STARTUP_SOUNDS,
  pickRandom,
  resolveStartupAssets,
  type StartupImageAsset,
  type StartupSoundAsset,
} from '@/assets/startupAssets';

const { width, height } = Dimensions.get('window');
const SPLASH_HOLD_MS = 900;
const SPLASH_EXIT_MS = 650;
const SPLASH_MAX_MS = SPLASH_HOLD_MS + SPLASH_EXIT_MS + 400;

export interface StartupPlaybackReport {
  image: StartupImageAsset;
  sound: StartupSoundAsset;
  soundOk: boolean;
  soundError?: string;
  soundLoadMs?: number;
  pinned: boolean;
}

interface StartupAssetsBundle {
  image: StartupImageAsset;
  sound: StartupSoundAsset;
  pinned: boolean;
}

interface StartupSplashProps {
  onFinish: () => void;
  imageOverride?: StartupImageAsset;
  soundOverride?: StartupSoundAsset;
  onPlaybackReport?: (report: StartupPlaybackReport) => void;
  showDebugLabel?: boolean;
}

function pickStartupBundle(): StartupAssetsBundle {
  return {
    image: pickRandom(STARTUP_IMAGES),
    sound: pickRandom(STARTUP_SOUNDS),
    pinned: false,
  };
}

export function StartupSplash({
  onFinish,
  imageOverride,
  soundOverride,
  onPlaybackReport,
  showDebugLabel = false,
}: StartupSplashProps) {
  const [bundle, setBundle] = useState<StartupAssetsBundle | null>(() => {
    if (imageOverride && soundOverride) {
      return { image: imageOverride, sound: soundOverride, pinned: false };
    }
    return pickStartupBundle();
  });

  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const onFinishRef = useRef(onFinish);
  const onPlaybackReportRef = useRef(onPlaybackReport);
  const runIdRef = useRef(0);

  onFinishRef.current = onFinish;
  onPlaybackReportRef.current = onPlaybackReport;

  useEffect(() => {
    if (imageOverride && soundOverride) {
      setBundle({ image: imageOverride, sound: soundOverride, pinned: false });
      return;
    }

    const timer = setTimeout(() => {
      resolveStartupAssets()
        .then(({ image, sound, pinned }) => {
          if (pinned) {
            setBundle({ image, sound, pinned: true });
          }
        })
        .catch(() => {});
    }, 300);

    return () => clearTimeout(timer);
  }, [imageOverride, soundOverride]);

  useEffect(() => {
    if (!bundle) return;

    const runId = ++runIdRef.current;
    let player: { release?: () => void } | null = null;
    let cancelled = false;

    const finish = () => {
      if (cancelled || runId !== runIdRef.current) return;
      onFinishRef.current();
    };

    const soundTimer = setTimeout(() => {
      void import('@/services/startupAudio').then(({ playStartupSound, releaseStartupPlayer }) => {
        void playStartupSound(bundle.sound.source).then((soundResult) => {
          if (cancelled || runId !== runIdRef.current) {
            releaseStartupPlayer(soundResult.player);
            return;
          }

          player = soundResult.player;

          onPlaybackReportRef.current?.({
            image: bundle.image,
            sound: bundle.sound,
            soundOk: soundResult.ok,
            soundError: soundResult.error,
            soundLoadMs: soundResult.loadMs,
            pinned: bundle.pinned,
          });

          if (!soundResult.ok) {
            console.warn('Startup sound failed:', bundle.sound.label, soundResult.error);
          }
        });
      });
    }, 500);

    scale.setValue(1);
    opacity.setValue(1);

    const animation = Animated.sequence([
      Animated.delay(SPLASH_HOLD_MS),
      Animated.parallel([
        Animated.timing(scale, {
          toValue: 0,
          duration: SPLASH_EXIT_MS,
          easing: Easing.in(Easing.back(1.4)),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: SPLASH_EXIT_MS,
          easing: Easing.in(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    ]);

    animation.start(({ finished: completed }) => {
      if (completed) finish();
    });

    const safety = setTimeout(finish, SPLASH_MAX_MS);

    return () => {
      cancelled = true;
      clearTimeout(soundTimer);
      animation.stop();
      clearTimeout(safety);
      try {
        player?.release?.();
      } catch {
        // already disposed
      }
    };
  }, [bundle, opacity, scale]);

  return (
    <View style={styles.container}>
      {bundle ? (
        <Animated.View style={[styles.imageWrapper, { opacity, transform: [{ scale }] }]}>
          <Image source={bundle.image.source} style={styles.image} resizeMode="cover" />
        </Animated.View>
      ) : (
        <LinearGradient colors={['#2C2A26', '#3D5240', '#2C2A26']} style={styles.fallback} />
      )}
      {showDebugLabel && bundle ? (
        <View style={styles.debugLabel} pointerEvents="none">
          <Text style={styles.debugText}>
            {bundle.image.label} · {bundle.sound.label}
            {bundle.pinned ? ' · закреплено' : ''}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#2C2A26',
    zIndex: 9999,
    elevation: 9999,
  },
  fallback: {
    ...StyleSheet.absoluteFillObject,
  },
  imageWrapper: {
    ...StyleSheet.absoluteFillObject,
  },
  image: {
    width,
    height,
  },
  debugLabel: {
    position: 'absolute',
    bottom: 48,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  debugText: {
    color: '#fff',
    fontSize: 12,
    textAlign: 'center',
  },
});
