import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../constants/theme';

export function SensorUnavailable({ name }: { name: string }) {
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>⚠️</Text>
      <Text style={styles.text}>{name} sensor not available on this device.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center', padding: 24 },
  icon: { fontSize: 40, marginBottom: 12 },
  text: { color: '#888', fontSize: 14, textAlign: 'center', fontFamily: 'monospace' },
});
