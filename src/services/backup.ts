import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { importBackupPayload, buildBackupPayload, type DnevnikBackup } from '@/db/database';

export async function exportBackupToFile(): Promise<void> {
  const payload = await buildBackupPayload();
  const json = JSON.stringify(payload, null, 2);
  const filename = `dnevnik-backup-${formatStamp(new Date())}.json`;
  const path = `${FileSystem.cacheDirectory}${filename}`;
  await FileSystem.writeAsStringAsync(path, json);

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(path, {
      mimeType: 'application/json',
      dialogTitle: 'Экспорт Дневника',
      UTI: 'public.json',
    });
  } else {
    throw new Error('Sharing недоступен на этом устройстве');
  }
}

export async function importBackupFromFile(replace = false): Promise<void> {
  const result = await DocumentPicker.getDocumentAsync({
    type: 'application/json',
    copyToCacheDirectory: true,
  });

  if (result.canceled || !result.assets?.[0]?.uri) return;

  const json = await FileSystem.readAsStringAsync(result.assets[0].uri);
  const data = JSON.parse(json) as DnevnikBackup;
  await importBackupPayload(data, replace);
}

function formatStamp(date: Date): string {
  return date.toISOString().slice(0, 19).replace(/[:T]/g, '-');
}
