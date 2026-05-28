import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import * as Location from 'expo-location';
import Animated, {
  useAnimatedSensor,
  SensorType,
  useDerivedValue,
  useAnimatedStyle,
  useSharedValue,
  useFrameCallback,
  interpolate,
  type DerivedValue,
} from 'react-native-reanimated';
import { COLORS, SCREEN_H } from '../../constants/theme';
import { SensorReadout } from '../../components/SensorReadout';
import { SensorUnavailable } from '../../components/SensorUnavailable';

const RING = COLORS.magnetic.ring;
const NEEDLE = COLORS.magnetic.needle;
const COMPASS_SIZE = 280;
const FIELD_BASELINE = 45;
const LEVEL_THRESHOLD = 0.65;

const RING_SIZES = [80, 140, 200] as const;
const RING_OPACITY = [0.55, 0.4, 0.28] as const;


function CompassTicks() {
  return (
    <>
      {Array.from({ length: 36 }, (_, i) => {
        const isMajor = i % 3 === 0;
        const isCardinal = i % 9 === 0;
        return (
          <View
            key={i}
            style={[styles.tickWrapper, { transform: [{ rotate: `${i * 10}deg` }] }]}
          >
            <View
              style={[
                styles.tick,
                isMajor && styles.tickMajor,
                isCardinal && styles.tickCardinal,
              ]}
            />
          </View>
        );
      })}
    </>
  );
}

function FieldRing({
  size,
  opacityScale,
  strength,
}: {
  size: number;
  opacityScale: number;
  strength: DerivedValue<number>;
}) {
  const style = useAnimatedStyle(() => {
    const b = strength.value;
    const scale = interpolate(b, [20, FIELD_BASELINE, 150], [0.6, 1, 1.6], 'clamp');
    const opacity = interpolate(b, [20, FIELD_BASELINE, 150], [0.2, 0.5, 0.9], 'clamp');
    return {
      width: size,
      height: size,
      borderRadius: size / 2,
      opacity: opacity * opacityScale,
      transform: [{ scale }],
    };
  });

  return <Animated.View style={[styles.fieldRing, style]} />;
}

function fmtSensor(n: number) {
  'worklet';
  return (n >= 0 ? '+' : '') + n.toFixed(1);
}

function getNeedleRotationDeg(
  mx: number,
  my: number,
  mz: number,
  gx: number,
  gy: number,
  gz: number,
) {
  'worklet';
  const gNorm = Math.hypot(gx, gy, gz);
  if (gNorm < 0.5) {
    return null;
  }

  const flat = Math.abs(gz) / gNorm;

  // Flat on a table: B lies in the screen XY plane → simple compass bearing.
  if (flat >= LEVEL_THRESHOLD) {
    const horiz = Math.hypot(mx, my);
    if (horiz > 1) {
      return Math.atan2(mx, my) * (180 / Math.PI);
    }
  }

  // Tilted: tilt-compensated TRIAD (mag × g, then g × east).
  const ex = my * gz - mz * gy;
  const ey = mz * gx - mx * gz;
  const ez = mx * gy - my * gx;
  const eNorm = Math.hypot(ex, ey, ez);
  if (eNorm < 1) {
    return null;
  }

  const hx = ex / eNorm;
  const hy = ey / eNorm;
  const hz = ez / eNorm;
  const ax = gx / gNorm;
  const ay = gy / gNorm;
  const az = gz / gNorm;
  const nx = ay * hz - az * hy;
  const ny = az * hx - ax * hz;

  return Math.atan2(nx, ny) * (180 / Math.PI);
}

function flatnessRatio(gx: number, gy: number, gz: number) {
  'worklet';
  const gNorm = Math.hypot(gx, gy, gz);
  if (gNorm < 0.1) {
    return 0;
  }
  return Math.abs(gz) / gNorm;
}

function MagneticCompass() {
  const magnet = useAnimatedSensor(SensorType.MAGNETIC_FIELD, { interval: 'auto' });
  const accelerometer = useAnimatedSensor(SensorType.ACCELEROMETER, { interval: 'auto' });
  const [sensorChecked, setSensorChecked] = useState(false);

  useEffect(() => {
    setSensorChecked(true);
  }, []);

  const readout = useSharedValue('waiting for sensor…');

  const fieldStrength = useDerivedValue(() => {
    const { x, y, z } = magnet.sensor.value;
    return Math.sqrt(x * x + y * y + z * z);
  });

  const needleStyle = useAnimatedStyle(() => {
    const { x: mx, y: my, z: mz } = magnet.sensor.value;
    const { x: gx, y: gy, z: gz } = accelerometer.sensor.value;

    const flat = flatnessRatio(gx, gy, gz);
    const level = flat >= LEVEL_THRESHOLD;
    const heading = getNeedleRotationDeg(mx, my, mz, gx, gy, gz);

    return {
      transform: [{ rotate: `${heading ?? 0}deg` }],
      opacity: level ? 1 : 0.35,
    };
  });

  useFrameCallback(() => {
    const { x: mx, y: my, z: mz } = magnet.sensor.value;
    const { x: gx, y: gy, z: gz } = accelerometer.sensor.value;

    const flat = flatnessRatio(gx, gy, gz);
    const level = flat >= LEVEL_THRESHOLD;
    const heading = getNeedleRotationDeg(mx, my, mz, gx, gy, gz);
    const b = Math.sqrt(mx * mx + my * my + mz * mz);
    const hdg =
      heading !== null ? `${Math.round(heading)}` : 'n/a';

    readout.value =
      `x: ${fmtSensor(mx)} y: ${fmtSensor(my)} z: ${fmtSensor(mz)} uT\n` +
      `gx: ${fmtSensor(gx)} gy: ${fmtSensor(gy)} gz: ${fmtSensor(gz)}\n` +
      `|B|: ${b.toFixed(1)} uT  hdg: ${hdg} deg\n` +
      `flat: ${Math.round(flat * 100)}% · ${level ? 'level' : 'tilt flat'}`;
  });

  if (!sensorChecked) {
    return null;
  }

  if (!magnet.isAvailable || !accelerometer.isAvailable) {
    return <SensorUnavailable name="Magnetic field" />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.compass}>
        {RING_SIZES.map((size, i) => (
          <FieldRing
            key={size}
            size={size}
            opacityScale={RING_OPACITY[i]!}
            strength={fieldStrength}
          />
        ))}

        <View style={styles.face}>
          <CompassTicks />

          <Text style={[styles.cardinal, styles.north]}>N</Text>
          <Text style={[styles.cardinal, styles.south]}>S</Text>
          <Text style={[styles.cardinal, styles.east]}>E</Text>
          <Text style={[styles.cardinal, styles.west]}>W</Text>

          <Animated.View style={[styles.needle, needleStyle]}>
            <View style={styles.needleNorth} />
            <View style={styles.needleSouth} />
          </Animated.View>

          <View style={styles.pivot} />
        </View>
      </View>

      <View style={styles.labelGroup}>
        <Text style={styles.label}>MAGNETIC</Text>
        <Text style={styles.sublabel}>hold level · needle → north</Text>
      </View>

      <SensorReadout label={readout} />
    </View>
  );
}

export default function MagneticScreen() {
  const [boot, setBoot] = useState<'loading' | 'ready'>('loading');
  const [locationGranted, setLocationGranted] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (cancelled) return;
      setLocationGranted(status === Location.PermissionStatus.GRANTED);
      setBoot('ready');
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  if (boot === 'loading') {
    return (
      <View style={styles.boot}>
        <ActivityIndicator color={RING} />
        <Text style={styles.bootText}>Starting compass sensors…</Text>
      </View>
    );
  }

  return <MagneticCompass key={locationGranted ? 'loc-yes' : 'loc-no'} />;
}

const styles = StyleSheet.create({
  boot: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  bootText: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 12,
    fontFamily: 'monospace',
    letterSpacing: 1,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compass: {
    width: COMPASS_SIZE,
    height: COMPASS_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldRing: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: RING,
  },
  face: {
    width: COMPASS_SIZE - 40,
    height: COMPASS_SIZE - 40,
    borderRadius: (COMPASS_SIZE - 40) / 2,
    backgroundColor: '#0D0D18',
    borderWidth: 1,
    borderColor: 'rgba(76,201,240,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowRadius: 24,
    shadowOpacity: 0.6,
    shadowOffset: { width: 0, height: 8 },
    zIndex: 1,
  },
  tickWrapper: {
    position: 'absolute',
    width: COMPASS_SIZE - 40,
    height: (COMPASS_SIZE - 40) / 2,
    top: 0,
    alignItems: 'center',
    transformOrigin: 'bottom center',
  },
  tick: {
    width: 1,
    height: 6,
    marginTop: 6,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  tickMajor: {
    height: 10,
    width: 1.5,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  tickCardinal: {
    height: 14,
    width: 2,
    backgroundColor: 'rgba(255,255,255,0.38)',
  },
  cardinal: {
    position: 'absolute',
    fontSize: 13,
    fontWeight: '700',
    fontFamily: 'monospace',
    letterSpacing: 1,
    color: 'rgba(255,255,255,0.45)',
  },
  north: {
    top: 10,
    color: NEEDLE,
    fontSize: 15,
    textShadowColor: NEEDLE,
    textShadowRadius: 8,
  },
  south: { bottom: 10 },
  east: { right: 12 },
  west: { left: 12 },
  needle: {
    position: 'absolute',
    width: 8,
    height: 110,
    top: '50%',
    left: '50%',
    marginTop: -55,
    marginLeft: -4,
    alignItems: 'center',
  },
  needleNorth: {
    width: 8,
    height: 55,
    backgroundColor: NEEDLE,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    shadowColor: NEEDLE,
    shadowRadius: 10,
    shadowOpacity: 0.9,
    shadowOffset: { width: 0, height: 0 },
  },
  needleSouth: {
    width: 6,
    height: 50,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
  },
  pivot: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: RING,
    borderWidth: 2,
    borderColor: '#0A0A0F',
    zIndex: 2,
  },
  labelGroup: {
    position: 'absolute',
    bottom: SCREEN_H * 0.14,
    alignItems: 'center',
    gap: 8,
  },
  label: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 3,
    fontFamily: 'monospace',
  },
  sublabel: {
    color: 'rgba(76,201,240,0.45)',
    fontSize: 10,
    letterSpacing: 1.5,
    fontFamily: 'monospace',
  },
});
