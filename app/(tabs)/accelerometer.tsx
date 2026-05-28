import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedSensor,
  SensorType,
  useDerivedValue,
  useAnimatedStyle,
  useFrameCallback,
  useSharedValue,
  withTiming,
  withSpring,
  interpolate,
  interpolateColor,
  runOnJS,
  type SharedValue,
} from 'react-native-reanimated';
import { captureScreen } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { COLORS, SCREEN_W } from '../../constants/theme';
import { SensorReadout } from '../../components/SensorReadout';
import { SensorUnavailable } from '../../components/SensorUnavailable';

const RING_COUNT = 5;
const MAX_RING_SIZE = SCREEN_W * 1.3;
const CALM = COLORS.accelerometer.calm;
const HOT = COLORS.accelerometer.hot;

function Ring({
  progress,
  color,
}: {
  progress: SharedValue<number>;
  color: SharedValue<string>;
}) {
  const style = useAnimatedStyle(() => {
    const p = progress.value;
    const size = interpolate(p, [0, 1], [0, MAX_RING_SIZE]);
    return {
      width: size,
      height: size,
      borderRadius: size / 2,
      borderWidth: 2,
      borderColor: color.value,
      opacity: interpolate(p, [0, 0.15, 1], [0, 0.9, 0]),
      transform: [{ translateX: -size / 2 }, { translateY: -size / 2 }],
    };
  });

  return <Animated.View style={[styles.ring, style]} />;
}

export default function AccelerometerScreen() {
  const sensor = useAnimatedSensor(SensorType.ACCELEROMETER, { interval: 'auto' });
  const [sensorChecked, setSensorChecked] = useState(false);
  const lastScreenshot = useSharedValue(0);

  useEffect(() => { setSensorChecked(true); }, []);

  const takeScreenshot = useCallback(async () => {
    try {
      const uri = await captureScreen({ format: 'jpg', quality: 0.95 });
      const available = await Sharing.isAvailableAsync();
      if (available) await Sharing.shareAsync(uri);
    } catch {}
  }, []);

  const magnitude = useDerivedValue(() => {
    const { x, y, z } = sensor.sensor.value;
    return Math.sqrt(x * x + y * y + z * z);
  });

  // Ring pool — enumerated individually to satisfy rules of hooks
  const p0 = useSharedValue(0);
  const p1 = useSharedValue(0);
  const p2 = useSharedValue(0);
  const p3 = useSharedValue(0);
  const p4 = useSharedValue(0);
  const c0 = useSharedValue(CALM);
  const c1 = useSharedValue(CALM);
  const c2 = useSharedValue(CALM);
  const c3 = useSharedValue(CALM);
  const c4 = useSharedValue(CALM);
  const ringProgress = [p0, p1, p2, p3, p4];
  const ringColor = [c0, c1, c2, c3, c4];

  const nextRing = useSharedValue(0);
  const lastTrigger = useSharedValue(0);

  useFrameCallback(({ timestamp }) => {
    const mag = magnitude.value;
    const ts = timestamp ?? 0;
    if (mag > 12.5 && ts - lastTrigger.value > 200) {
      lastTrigger.value = ts;
      const idx = nextRing.value % RING_COUNT;
      nextRing.value = nextRing.value + 1;
      ringColor[idx].set(interpolateColor(mag, [9.8, 25], [CALM, HOT]));
      ringProgress[idx].set(0);
      ringProgress[idx].set(withTiming(1, { duration: 1200 }));
    }
    if (mag > 20 && ts - lastScreenshot.value > 4000) {
      lastScreenshot.value = ts;
      runOnJS(takeScreenshot)();
    }
  });

  const dotScale = useDerivedValue(() =>
    withSpring(interpolate(magnitude.value, [8, 15], [1, 1.8], 'clamp'), {
      stiffness: 150,
      damping: 15,
    })
  );

  const dotStyle = useAnimatedStyle(() => ({
    transform: [{ scale: dotScale.value }],
  }));

  const readout = useDerivedValue(() => {
    const { x, y, z } = sensor.sensor.value;
    const mag = magnitude.value;
    const fmt = (n: number) => (n >= 0 ? '+' : '') + n.toFixed(2);
    return `x: ${fmt(x)}\ny: ${fmt(y)}\nz: ${fmt(z)}\nmag: ${mag.toFixed(1)} m/s²`;
  });

  if (!sensorChecked) return null;
  if (!sensor.isAvailable) return <SensorUnavailable name="Accelerometer" />;

  return (
    <View style={styles.container}>
      {ringProgress.map((progress, i) => (
        <Ring key={i} progress={progress} color={ringColor[i]} />
      ))}

      <View style={styles.centerGroup}>
        <Animated.View style={[styles.dot, dotStyle]} />
        <Text style={styles.label}>ACCELEROMETER</Text>
        <Text style={styles.sublabel}>shake to ripple</Text>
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
  ring: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    borderWidth: 2,
  },
  centerGroup: {
    alignItems: 'center',
    gap: 10,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: CALM,
    shadowColor: CALM,
    shadowRadius: 12,
    shadowOpacity: 0.8,
    shadowOffset: { width: 0, height: 0 },
  },
  label: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 3,
    fontFamily: 'monospace',
  },
  sublabel: {
    color: 'rgba(17,138,178,0.5)',
    fontSize: 10,
    letterSpacing: 1.5,
    fontFamily: 'monospace',
  },
});
