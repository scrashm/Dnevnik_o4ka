import type { AudioSource } from 'expo-audio';
import type { ImageSourcePropType } from 'react-native';

export const STARTUP_IMAGE_PIN_KEY = 'startup_image_id';
export const STARTUP_SOUND_PIN_KEY = 'startup_sound_id';

export interface StartupImageAsset {
  id: string;
  label: string;
  source: ImageSourcePropType;
}

export interface StartupSoundAsset {
  id: string;
  label: string;
  source: AudioSource;
}

export const STARTUP_IMAGES: StartupImageAsset[] = [
  { id: 'img-01', label: '22-57-30', source: require('../../assets/startlogo/photo_2026-07-03_22-57-30.jpg') },
  { id: 'img-02', label: '22-57-43', source: require('../../assets/startlogo/photo_2026-07-03_22-57-43.jpg') },
  { id: 'img-03', label: '22-57-45', source: require('../../assets/startlogo/photo_2026-07-03_22-57-45.jpg') },
  { id: 'img-04', label: '22-58-04', source: require('../../assets/startlogo/photo_2026-07-03_22-58-04.jpg') },
  { id: 'img-05', label: '22-58-06', source: require('../../assets/startlogo/photo_2026-07-03_22-58-06.jpg') },
  { id: 'img-06', label: '22-58-08', source: require('../../assets/startlogo/photo_2026-07-03_22-58-08.jpg') },
  { id: 'img-07', label: '22-58-10', source: require('../../assets/startlogo/photo_2026-07-03_22-58-10.jpg') },
  { id: 'img-08', label: '22-58-12', source: require('../../assets/startlogo/photo_2026-07-03_22-58-12.jpg') },
  { id: 'img-09', label: '22-58-17', source: require('../../assets/startlogo/photo_2026-07-03_22-58-17.jpg') },
  { id: 'img-10', label: '22-58-23', source: require('../../assets/startlogo/photo_2026-07-03_22-58-23.jpg') },
  { id: 'img-11', label: '22-58-25', source: require('../../assets/startlogo/photo_2026-07-03_22-58-25.jpg') },
];

export const STARTUP_SOUNDS: StartupSoundAsset[] = [
  { id: 'snd-01', label: 'Baby squeak 2', source: require('../../assets/startsound/floraphonic-baby-squeak-toy-2-183912.mp3') },
  { id: 'snd-02', label: 'Baby squeak 3', source: require('../../assets/startsound/floraphonic-baby-squeak-toy-3-183913.mp3') },
  { id: 'snd-03', label: 'Rubber chicken', source: require('../../assets/startsound/floraphonic-rubber-chicken-squeak-toy-1-181416.mp3') },
  { id: 'snd-04', label: 'Squeak toy 2', source: require('../../assets/startsound/floraphonic-squeak-toy-2-174453.mp3') },
  { id: 'snd-05', label: 'Clown horn', source: require('../../assets/startsound/freesound_community-clown-horn-44595.mp3') },
  { id: 'snd-06', label: 'Bocina FX', source: require('../../assets/startsound/freesound_community-fx_bocina-65210.mp3') },
  { id: 'snd-07', label: 'Squeaky toy 1', source: require('../../assets/startsound/freesound_community-squeaky-toy-1-6059.mp3') },
];

export function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function getStartupImageById(id: string): StartupImageAsset | undefined {
  return STARTUP_IMAGES.find((item) => item.id === id);
}

export function getStartupSoundById(id: string): StartupSoundAsset | undefined {
  return STARTUP_SOUNDS.find((item) => item.id === id);
}

async function getSettingsDb() {
  return import('@/db/database');
}

export async function resolveStartupAssets(): Promise<{
  image: StartupImageAsset;
  sound: StartupSoundAsset;
  pinned: boolean;
}> {
  const { getSetting } = await getSettingsDb();
  const [imageId, soundId] = await Promise.all([
    getSetting(STARTUP_IMAGE_PIN_KEY),
    getSetting(STARTUP_SOUND_PIN_KEY),
  ]);

  const pinnedImage = imageId ? getStartupImageById(imageId) : undefined;
  const pinnedSound = soundId ? getStartupSoundById(soundId) : undefined;
  const pinned = Boolean(pinnedImage && pinnedSound);

  return {
    image: pinnedImage ?? pickRandom(STARTUP_IMAGES),
    sound: pinnedSound ?? pickRandom(STARTUP_SOUNDS),
    pinned,
  };
}

export async function pinStartupAssets(imageId: string, soundId: string): Promise<void> {
  const { setSetting } = await getSettingsDb();
  await setSetting(STARTUP_IMAGE_PIN_KEY, imageId);
  await setSetting(STARTUP_SOUND_PIN_KEY, soundId);
}

export async function clearStartupPins(): Promise<void> {
  const { setSetting } = await getSettingsDb();
  await setSetting(STARTUP_IMAGE_PIN_KEY, '');
  await setSetting(STARTUP_SOUND_PIN_KEY, '');
}

export async function getPinnedStartupAssets(): Promise<{
  image: StartupImageAsset | null;
  sound: StartupSoundAsset | null;
}> {
  const { getSetting } = await getSettingsDb();
  const [imageId, soundId] = await Promise.all([
    getSetting(STARTUP_IMAGE_PIN_KEY),
    getSetting(STARTUP_SOUND_PIN_KEY),
  ]);

  return {
    image: imageId ? getStartupImageById(imageId) ?? null : null,
    sound: soundId ? getStartupSoundById(soundId) ?? null : null,
  };
}
