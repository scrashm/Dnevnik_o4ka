import {
  createAudioPlayer,
  setAudioModeAsync,
  setIsAudioActiveAsync,
  type AudioPlayer,
  type AudioSource,
} from 'expo-audio';

const LOAD_TIMEOUT_MS = 2000;
const AUDIO_SETUP_TIMEOUT_MS = 1500;

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      promise,
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function waitForPlayerReady(player: AudioPlayer, timeoutMs: number): Promise<boolean> {
  if (player.isLoaded) return Promise.resolve(true);

  return new Promise((resolve) => {
    let settled = false;

    const finish = (ready: boolean) => {
      if (settled) return;
      settled = true;
      subscription.remove();
      clearTimeout(timer);
      resolve(ready);
    };

    const subscription = player.addListener('playbackStatusUpdate', (status) => {
      if (status.isLoaded) finish(true);
    });

    const timer = setTimeout(() => finish(player.isLoaded), timeoutMs);
  });
}

export interface StartupSoundResult {
  ok: boolean;
  player: AudioPlayer | null;
  error?: string;
  loadMs?: number;
}

export async function playStartupSound(source: AudioSource): Promise<StartupSoundResult> {
  const startedAt = Date.now();

  try {
    const audioReady = await withTimeout(
      (async () => {
        await setIsAudioActiveAsync(true);
        await setAudioModeAsync({
          playsInSilentMode: true,
          shouldPlayInBackground: false,
          interruptionMode: 'mixWithOthers',
        });
        return true;
      })(),
      AUDIO_SETUP_TIMEOUT_MS
    );

    if (!audioReady) {
      return {
        ok: false,
        player: null,
        error: 'Аудио не активировалось вовремя',
        loadMs: Date.now() - startedAt,
      };
    }

    const player = createAudioPlayer(source);
    const loaded = await waitForPlayerReady(player, LOAD_TIMEOUT_MS);

    if (!loaded) {
      player.release();
      return {
        ok: false,
        player: null,
        error: `Звук не загрузился за ${LOAD_TIMEOUT_MS / 1000} с`,
        loadMs: Date.now() - startedAt,
      };
    }

    player.play();

    return {
      ok: true,
      player,
      loadMs: Date.now() - startedAt,
    };
  } catch (error) {
    return {
      ok: false,
      player: null,
      error: error instanceof Error ? error.message : String(error),
      loadMs: Date.now() - startedAt,
    };
  }
}

export function releaseStartupPlayer(player: AudioPlayer | null | undefined): void {
  if (!player) return;
  try {
    player.release();
  } catch {
    // already disposed
  }
}
