import { View, StyleSheet } from 'react-native';
import { COLORS } from '../../constants/theme';

export default function GyroscopeScreen() {
  return <View style={styles.container} />;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
});
