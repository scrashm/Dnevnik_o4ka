import { Platform } from 'react-native';

let bootstrapped = false;

/** Heavy native/DB work — only after the splash is visible and dismissed. */
export async function runPostSplashBootstrap(): Promise<void> {
  if (bootstrapped) return;
  bootstrapped = true;

  const [{ getDatabase, syncTaskNotifications }, { initNotifications }, { refreshWidgetSnapshot }] =
    await Promise.all([
      import('@/db/database'),
      import('@/services/notifications'),
      import('@/services/widgetData'),
    ]);

  await getDatabase();

  try {
    await initNotifications();
    await syncTaskNotifications();
    await refreshWidgetSnapshot();
  } catch (error) {
    console.warn('Post-splash bootstrap skipped:', error);
  }

  if (Platform.OS === 'android') {
    try {
      const NavigationBar = await import('expo-navigation-bar');
      // Style is applied again from ThemeProvider once scheme is known.
      NavigationBar.setStyle('light');
    } catch {
      // non-fatal
    }

    try {
      const { registerWidgetTaskHandler } = await import('react-native-android-widget');
      const { widgetTaskHandler } = await import('@/widgets/widgetTaskHandler');
      registerWidgetTaskHandler(widgetTaskHandler);
    } catch (error) {
      console.warn('Widget handler registration skipped:', error);
    }
  }
}
