import { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedSensor,
  SensorType,
  useDerivedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { COLORS } from '../../constants/theme';
import { SensorReadout } from '../../components/SensorReadout';
import { SensorUnavailable } from '../../components/SensorUnavailable';

const CARD_W = 300;
const CARD_H = 190;
const SCALE = 28;
const SPRING = { mass: 0.6, damping: 12, stiffness: 100 };
const ACCENT = COLORS.gyroscope.sparks[0]; // #FF4D6D

function GyroIcon() {
  return (
    <View style={iconStyles.container}>
      {([22, 15, 8] as const).map((r, i) => (
        <View
          key={i}
          style={[
            iconStyles.ring,
            {
              width: r * 2,
              height: r * 2,
              borderRadius: r,
              borderColor: `rgba(255,77,109,${0.25 + i * 0.3})`,
            },
          ]}
        />
      ))}
      <View style={iconStyles.dot} />
    </View>
  );
}

const iconStyles = StyleSheet.create({
  container: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', borderWidth: 1.2 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: ACCENT },
});

export default function GyroscopeScreen() {
  const sensor = useAnimatedSensor(SensorType.GYROSCOPE, { interval: 'auto' });
  const [sensorChecked, setSensorChecked] = useState(false);

  useEffect(() => { setSensorChecked(true); }, []);

  // Gyroscope gives angular velocity (rad/s). Drive card tilt toward the current
  // velocity — when the phone stops, velocity hits 0 and withSpring snaps to flat.
  const rotX = useDerivedValue(() =>
    withSpring(sensor.sensor.value.x * SCALE, SPRING)
  );
  const rotY = useDerivedValue(() =>
    withSpring(-sensor.sensor.value.y * SCALE, SPRING)
  );

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { rotateX: `${rotX.value}deg` },
      { rotateY: `${rotY.value}deg` },
    ],
    shadowOffset: {
      width: rotY.value * 0.45,
      height: -rotX.value * 0.45 + 14,
    },
    shadowOpacity: 0.5 + Math.min(0.3, (Math.abs(rotX.value) + Math.abs(rotY.value)) * 0.005),
  }));

  const glareStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: rotY.value * 2.5 },
      { translateY: rotX.value * 2.5 },
    ],
    opacity: Math.min(0.22, (Math.abs(rotX.value) + Math.abs(rotY.value)) * 0.005),
  }));

  const readout = useDerivedValue(() => {
    const { x, y, z } = sensor.sensor.value;
    const fmt = (n: number) => (n >= 0 ? '+' : '') + n.toFixed(2);
    return `ω.x: ${fmt(x)}\nω.y: ${fmt(y)}\nω.z: ${fmt(z)} rad/s`;
  });

  if (!sensorChecked) return null;
  if (!sensor.isAvailable) return <SensorUnavailable name="Gyroscope" />;

  return (
    <View style={styles.container}>
      <View style={styles.stage}>
        <Animated.View style={[styles.card, cardStyle]}>
          <View style={styles.accentBar} />

          <Animated.View style={[styles.glare, glareStyle]} pointerEvents="none" />

          <View style={styles.content}>
            <View style={styles.topRow}>
              <GyroIcon />
              <Text style={styles.brandText}>SENSORLAB</Text>
            </View>

            <Text style={styles.headline}>{'ELASTIC\nSWAY'}</Text>

            <View style={styles.footer}>
              <Text style={styles.subLabel}>angular velocity → 3D tilt</Text>
            </View>
          </View>
        </Animated.View>
      </View>

      <SensorReadout label={readout} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stage: {
    width: CARD_W + 80,
    height: CARD_H + 80,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ perspective: 900 }],
  },
  card: {
    width: CARD_W,
    height: CARD_H,
    backgroundColor: '#0E0C1A',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,77,109,0.22)',
    overflow: 'hidden',
    shadowColor: ACCENT,
    shadowRadius: 28,
    elevation: 20,
  },
  accentBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: ACCENT,
  },
  glare: {
    position: 'absolute',
    width: 200,
    height: 80,
    borderRadius: 9999,
    backgroundColor: 'white',
    alignSelf: 'center',
    top: 45,
  },
  content: {
    flex: 1,
    padding: 22,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandText: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 3,
    fontFamily: 'monospace',
  },
  headline: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: 2,
    marginTop: 10,
    lineHeight: 34,
  },
  footer: {
    position: 'absolute',
    bottom: 22,
    left: 22,
    right: 22,
  },
  subLabel: {
    color: 'rgba(255,77,109,0.65)',
    fontSize: 10,
    letterSpacing: 1.5,
    fontFamily: 'monospace',
  },
});
