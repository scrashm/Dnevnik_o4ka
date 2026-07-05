import { useCallback, useState } from 'react';
import { RefreshControl } from 'react-native';
import { useTheme } from '@/theme/ThemeContext';

export function usePullRefresh(refreshFn: () => void | Promise<void>) {
  const { colors } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshFn();
    } finally {
      setRefreshing(false);
    }
  }, [refreshFn]);

  const refreshControl = (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      colors={[colors.primary]}
      tintColor={colors.primary}
      progressBackgroundColor={colors.surfaceElevated}
    />
  );

  return { refreshing, onRefresh, refreshControl };
}
