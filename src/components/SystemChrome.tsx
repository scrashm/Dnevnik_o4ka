import { Platform, View, StyleSheet } from 'react-native';
import { NavigationBar } from 'expo-navigation-bar';
import { useTheme } from '@/theme/ThemeContext';

interface SystemChromeProps {
  children: React.ReactNode;
}

/** Applies Android nav bar style and fills the system inset area with theme background. */
export function SystemChrome({ children }: SystemChromeProps) {
  const { colors, scheme } = useTheme();

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {Platform.OS === 'android' ? (
        <NavigationBar style={scheme === 'dark' ? 'dark' : 'light'} hidden={false} />
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
