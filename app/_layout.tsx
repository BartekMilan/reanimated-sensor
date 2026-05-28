import { requireOptionalNativeModule } from 'expo';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { COLORS } from '../constants/theme';

if (__DEV__) {
  requireOptionalNativeModule('DevMenuPreferences')?.setPreferencesAsync({
    motionGestureEnabled: false,
  });
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <StatusBar style="light" />
      <Slot />
    </GestureHandlerRootView>
  );
}
