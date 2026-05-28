import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import {
  Canvas,
  Circle,
  RadialGradient,
  BlurMask,
  Group,
  Picture,
  Skia,
} from '@shopify/react-native-skia';
import {
  useAnimatedSensor,
  SensorType,
  useSharedValue,
  useDerivedValue,
  useFrameCallback,
  withSpring,
} from 'react-native-reanimated';
import { COLORS, SCREEN_W, SCREEN_H } from '../../constants/theme';
import { SensorReadout } from '../../components/SensorReadout';
import { SensorUnavailable } from '../../components/SensorUnavailable';

const TRAIL_LEN = 12;
const SCALE = SCREEN_W / 20;
const CENTER_X = SCREEN_W / 2;
const CENTER_Y = SCREEN_H / 2;
const ORB_R = 18;

const trailPaint = Skia.Paint();
const recorder = Skia.PictureRecorder();

export default function GravityScreen() {
  const sensor = useAnimatedSensor(SensorType.GRAVITY, { interval: 'auto' });
  // useAnimatedSensor replaces ref.current in useEffect; first render holds a stale object.
  const [sensorChecked, setSensorChecked] = useState(false);

  useEffect(() => {
    setSensorChecked(true);
  }, []);

  const ballX = useDerivedValue(() =>
    withSpring(-sensor.sensor.value.x * SCALE + CENTER_X, { mass: 0.6, stiffness: 80, damping: 12 })
  );
  const ballY = useDerivedValue(() =>
    withSpring(sensor.sensor.value.y * SCALE + CENTER_Y, { mass: 0.6, stiffness: 80, damping: 12 })
  );

  const gradientCenter = useDerivedValue(() => ({ x: ballX.value, y: ballY.value }));

  const trail = useSharedValue<{ x: number; y: number }[]>(
    Array.from({ length: TRAIL_LEN }, () => ({ x: CENTER_X, y: CENTER_Y }))
  );

  useFrameCallback(() => {
    const newTrail = trail.value.slice();
    newTrail.unshift({ x: ballX.value, y: ballY.value });
    newTrail.pop();
    trail.value = newTrail;
  });

  const trailPicture = useDerivedValue(() => {
    const canvas = recorder.beginRecording(Skia.XYWHRect(0, 0, SCREEN_W, SCREEN_H));
    const pts = trail.value;
    for (let i = pts.length - 1; i >= 0; i--) {
      const r = 14 - i;
      if (r <= 0) continue;
      const opacity = (TRAIL_LEN - i) * 0.05;
      trailPaint.setColor(Skia.Color(COLORS.gravity.trail));
      trailPaint.setAlphaf(opacity);
      canvas.drawCircle(pts[i].x, pts[i].y, r, trailPaint);
    }
    return recorder.finishRecordingAsPicture();
  });

  const readout = useDerivedValue(() => {
    const { x, y, z } = sensor.sensor.value;
    const fmt = (n: number) => (n >= 0 ? '+' : '') + n.toFixed(2);
    return `x: ${fmt(x)}\ny: ${fmt(y)}\nz: ${fmt(z)}`;
  });

  if (!sensorChecked) {
    return null;
  }

  if (!sensor.isAvailable) {
    return <SensorUnavailable name="Gravity" />;
  }

  return (
    <>
      <Canvas style={styles.canvas}>
        <Picture picture={trailPicture} />
        <Group>
          <BlurMask blur={8} style="solid" />
          <Circle cx={ballX} cy={ballY} r={ORB_R}>
            <RadialGradient
              c={gradientCenter}
              r={ORB_R}
              colors={['white', COLORS.gravity.orb]}
            />
          </Circle>
        </Group>
      </Canvas>
      <SensorReadout label={readout} />
    </>
  );
}

const styles = StyleSheet.create({
  canvas: { flex: 1, backgroundColor: COLORS.bg },
});
