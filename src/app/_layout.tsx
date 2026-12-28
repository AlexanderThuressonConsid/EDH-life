import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { PaperProvider } from 'react-native-paper';

import { SyncProvider } from '@/sync/SyncProvider';
import { firebaseGameSync } from '@/sync/firebase/config';
import { themeFor } from '@/theme/theme';

export default function RootLayout() {
  const theme = themeFor(useColorScheme());

  return (
    <PaperProvider theme={theme}>
      <StatusBar style="auto" />
      <SyncProvider sync={firebaseGameSync}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: theme.colors.background },
          }}
        />
      </SyncProvider>
    </PaperProvider>
  );
}
