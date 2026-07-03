import { LinearGradient } from 'expo-linear-gradient';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, Image, StyleSheet } from 'react-native';
import { pickRandom, STARTUP_IMAGES, STARTUP_SOUNDS } from '@/assets/startupAssets';

const { width, height } = Dimensions.get('window');

interface StartupSplashProps {
  onFinish: () => void;
}

export function StartupSplash({ onFinish }: StartupSplashProps) {
  const [image] = useState(() => pickRandom(STARTUP_IMAGES));
  const scale = useRef(new Animated.Value(0.6)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const finished = useRef(false);

  useEffect(() => {
    let player: AudioPlayer | null = null;

    try {
      setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
      player = createAudioPlayer(pickRandom(STARTUP_SOUNDS));
      player.play();
    } catch (error) {
      console.warn('Startup sound failed:', error);
    }

    const finish = () => {
      if (finished.current) return;
      finished.current = true;
      onFinish();
    };

    Animated.sequence([
      Animated.parallel([
        Animated.spring(scale, {
          toValue: 1,
          friction: 6,
          tension: 40,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 350,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(750),
      Animated.parallel([
        Animated.timing(scale, {
          toValue: 0,
          duration: 650,
          easing: Easing.in(Easing.back(1.4)),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 650,
          easing: Easing.in(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    ]).start(finish);

    const safety = setTimeout(finish, 3500);

    return () => {
      clearTimeout(safety);
      try {
        player?.release();
      } catch {
        // player already disposed
      }
    };
  }, [onFinish, opacity, scale]);

  return (
    <LinearGradient colors={['#2C2A26', '#3D5240', '#2C2A26']} style={styles.container}>
      <Animated.View style={[styles.imageWrapper, { opacity, transform: [{ scale }] }]}>
        <Image source={image} style={styles.image} resizeMode="cover" />
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  imageWrapper: {
    width,
    height,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width,
    height,
  },
});
