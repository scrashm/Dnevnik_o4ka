import Constants from 'expo-constants';
import { Platform } from 'react-native';
import type { CalendarTask } from '@/types';

type NotificationsModule = typeof import('expo-notifications');

let notificationsModule: NotificationsModule | null | undefined;

function canUseNotifications(): boolean {
  if (Platform.OS === 'web') return false;
  // В Expo Go на Android expo-notifications недоступен с SDK 53+
  if (Constants.appOwnership === 'expo' && Platform.OS === 'android') return false;
  return true;
}

async function getNotifications(): Promise<NotificationsModule | null> {
  if (!canUseNotifications()) return null;
  if (notificationsModule !== undefined) return notificationsModule;

  try {
    const mod = await import('expo-notifications');
    mod.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
    notificationsModule = mod;
    return mod;
  } catch (error) {
    console.warn('Notifications unavailable:', error);
    notificationsModule = null;
    return null;
  }
}

export function isNotificationsSupported(): boolean {
  return canUseNotifications();
}

export async function initNotifications(): Promise<boolean> {
  const Notifications = await getNotifications();
  if (!Notifications) return false;

  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;

  if (existing !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('tasks', {
      name: 'Задачи',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }

  return finalStatus === 'granted';
}

function buildTriggerDate(date: string, time: string): Date | null {
  const [hours, minutes] = time.split(':').map(Number);
  const [year, month, day] = date.split('-').map(Number);
  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    Number.isNaN(year) ||
    Number.isNaN(month) ||
    Number.isNaN(day)
  ) {
    return null;
  }

  const trigger = new Date(year, month - 1, day, hours, minutes, 0, 0);
  if (trigger.getTime() <= Date.now()) return null;
  return trigger;
}

export async function scheduleTaskNotification(task: CalendarTask): Promise<string | null> {
  if (!task.time || task.done) return null;

  const triggerDate = buildTriggerDate(task.date, task.time);
  if (!triggerDate) return null;

  const Notifications = await getNotifications();
  if (!Notifications) return null;

  const granted = await initNotifications();
  if (!granted) return null;

  return Notifications.scheduleNotificationAsync({
    content: {
      title: '📋 ' + task.title,
      body: `Напоминание · ${task.time}`,
      data: { taskId: task.id, date: task.date },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
      channelId: Platform.OS === 'android' ? 'tasks' : undefined,
    },
  });
}

export async function cancelTaskNotification(notificationId: string | null | undefined): Promise<void> {
  if (!notificationId) return;

  const Notifications = await getNotifications();
  if (!Notifications) return;

  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // already fired or missing
  }
}

export async function rescheduleTaskNotification(
  task: CalendarTask,
  previousNotificationId?: string | null
): Promise<string | null> {
  await cancelTaskNotification(previousNotificationId);
  return scheduleTaskNotification(task);
}

export async function getScheduledNotificationsCount(): Promise<number | null> {
  const Notifications = await getNotifications();
  if (!Notifications) return null;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  return scheduled.length;
}

export async function scheduleTestNotification(secondsFromNow = 10): Promise<boolean> {
  const Notifications = await getNotifications();
  if (!Notifications) return false;

  const granted = await initNotifications();
  if (!granted) return false;

  const triggerDate = new Date(Date.now() + secondsFromNow * 1000);

  await Notifications.scheduleNotificationAsync({
    content: {
      title: '📋 Тестовое напоминание',
      body: `Дневник · сработает через ${secondsFromNow} сек`,
      data: { test: true },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
      channelId: Platform.OS === 'android' ? 'tasks' : undefined,
    },
  });

  return true;
}
