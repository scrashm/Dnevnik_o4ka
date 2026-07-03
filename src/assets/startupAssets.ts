import type { AudioSource } from 'expo-audio';
import type { ImageSourcePropType } from 'react-native';

export const STARTUP_IMAGES: ImageSourcePropType[] = [
  require('../../assets/startlogo/photo_2026-07-03_22-57-30.jpg'),
  require('../../assets/startlogo/photo_2026-07-03_22-57-43.jpg'),
  require('../../assets/startlogo/photo_2026-07-03_22-57-45.jpg'),
  require('../../assets/startlogo/photo_2026-07-03_22-58-04.jpg'),
  require('../../assets/startlogo/photo_2026-07-03_22-58-06.jpg'),
  require('../../assets/startlogo/photo_2026-07-03_22-58-08.jpg'),
  require('../../assets/startlogo/photo_2026-07-03_22-58-10.jpg'),
  require('../../assets/startlogo/photo_2026-07-03_22-58-12.jpg'),
  require('../../assets/startlogo/photo_2026-07-03_22-58-17.jpg'),
  require('../../assets/startlogo/photo_2026-07-03_22-58-23.jpg'),
  require('../../assets/startlogo/photo_2026-07-03_22-58-25.jpg'),
];

export const STARTUP_SOUNDS: AudioSource[] = [
  require('../../assets/startsound/floraphonic-baby-squeak-toy-2-183912.mp3'),
  require('../../assets/startsound/floraphonic-baby-squeak-toy-3-183913.mp3'),
  require('../../assets/startsound/floraphonic-rubber-chicken-squeak-toy-1-181416.mp3'),
  require('../../assets/startsound/floraphonic-squeak-toy-2-174453.mp3'),
  require('../../assets/startsound/freesound_community-clown-horn-44595.mp3'),
  require('../../assets/startsound/freesound_community-fx_bocina-65210.mp3'),
  require('../../assets/startsound/freesound_community-squeaky-toy-1-6059.mp3'),
];

export function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}
