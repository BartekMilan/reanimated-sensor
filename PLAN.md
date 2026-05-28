# SensorLab — Implementation Plan

## What This App Is

A dark-themed React Native showcase app with 5 screens, each demonstrating one `useAnimatedSensor` sensor type from Reanimated 4. Goal: record a polished Twitter/X demo video. Visual quality and smooth 60fps are the primary success criteria.

---

## Current State of the Repo

The project is **bootstrapped but has no screens yet**. Here is exactly what exists:

- `package.json` — dependencies installed, `"main": "expo-router/entry"`
- `app.json` — name=SensorLab, slug=sensorlab, scheme=sensorlab, plugins=[expo-router, expo-dev-client]
- `babel.config.js` — already has `react-native-reanimated/plugin`
- `App.tsx` — placeholder (will be unused; expo-router takes over via `index.ts`)
- `index.ts` — expo-router entry
- **No `app/` directory** — this is where you start

## Exact Installed Versions

```
expo                      ~56.0.6
react-native              0.85.3
react-native-reanimated   4.3.1
@shopify/react-native-skia 2.6.2
react-native-gesture-handler ~2.31.1
expo-router               ~56.2.7
expo-dev-client           ~56.0.16
expo-system-ui            ~56.0.5
```

## What Still Needs to Be Done Before Running

Patch `ios/SensorLab/Info.plist` (or whatever path prebuild creates) — add inside `<dict>`:
   ```xml
   <key>CADisableMinimumFrameDurationOnPhone</key>
   <true/>
   <key>NSMotionUsageDescription</key>
   <string>SensorLab uses motion sensors to drive live animations.</string>
   ```
---

## Files to Create

```
app/
├── _layout.tsx              # Root layout: GestureHandlerRootView + dark background
└── (tabs)/
    ├── _layout.tsx          # Tab navigator: 5 dark tabs with accent icons
    ├── gravity.tsx          # Screen 1: Rolling Ball
    ├── rotation.tsx         # Screen 2: Holographic Card
    ├── gyroscope.tsx        # Screen 3: Particle Burst
    ├── accelerometer.tsx    # Screen 4: Ripple Rings
    └── magnetic.tsx         # Screen 5: Compass
components/
├── SensorReadout.tsx        # Shared live x/y/z overlay text
└── SensorUnavailable.tsx    # Fallback when sensor not available
constants/
└── theme.ts                 # Dark color palette
```

---

## Theme (`constants/theme.ts`)

```ts
import { Dimensions } from 'react-native';

export const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

export const COLORS = {
  bg: '#0A0A0F',
  gravity:      { orb: '#60EFFF', trail: '#1A8FAA' },
  rotation:     { card: '#1C1C2E', shimmerA: '#FF6BF8', shimmerB: '#6BE8FF', shimmerC: '#FFE96B' },
  gyroscope:    { sparks: ['#FF4D6D', '#FF9F1C', '#06D6A0', '#118AB2', '#A020F0'] },
  accelerometer:{ calm: '#118AB2', hot: '#FF6B35' },
  magnetic:     { needle: '#E63946', ring: '#4CC9F0' },
};
```

---

## Root Layout (`app/_layout.tsx`)

```tsx
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { COLORS } from '../constants/theme';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <StatusBar style="light" />
      <Slot />
    </GestureHandlerRootView>
  );
}
```

---

## Tab Layout (`app/(tabs)/_layout.tsx`)

Use `expo-router`'s `Tabs` component. Custom dark tab bar:
- Background: `#0A0A0F`
- Active tint per screen: gravity=`#60EFFF`, rotation=`#FF6BF8`, gyroscope=`#FF4D6D`, accelerometer=`#FF6B35`, magnetic=`#4CC9F0`
- Icons from `@expo/vector-icons` (Ionicons):
  - gravity → `"planet-outline"`
  - rotation → `"card-outline"`
  - gyroscope → `"flash-outline"`
  - accelerometer → `"radio-outline"`
  - magnetic → `"compass-outline"`
- Labels: Gravity / Rotation / Gyro / Accel / Magnetic
- `tabBarStyle`: `{ backgroundColor: '#0A0A0F', borderTopColor: '#1A1A2E', height: 60 }`

---

## Shared: `SensorUnavailable.tsx`

```tsx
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
```

---

## Shared: `SensorReadout.tsx`

Renders a semi-transparent monospace overlay in the bottom-left corner showing live sensor values. Update text using `useAnimatedProps` on `Animated.Text` — all on the UI thread.

```tsx
import Animated, { useAnimatedProps, SharedValue } from 'react-native-reanimated';
import { StyleSheet } from 'react-native';
import { Text } from 'react-native';

// Animated.Text needs animatedProps for text content
const AnimatedText = Animated.createAnimatedComponent(Text);

type Props = {
  lines: SharedValue<string>[]; // up to 3 lines
};

// Alternative: just pass a single SharedValue<string> for the whole readout string
```

**Simpler approach** — pass a `useDerivedValue<string>` that formats the string, then use a standard `useAnimatedProps` → `text` prop on `Animated.Text`. This avoids any JS-thread reads.

Full pattern:
```tsx
import Animated, { useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import { StyleSheet, TextInput } from 'react-native';

// TextInput works better than Text for animatedProps-based text updates
const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

export function SensorReadout({ label }: { label: SharedValue<string> }) {
  const animatedProps = useAnimatedProps(() => ({ value: label.value }));
  return (
    <AnimatedTextInput
      style={styles.text}
      animatedProps={animatedProps}
      editable={false}
      underlineColorAndroid="transparent"
    />
  );
}

const styles = StyleSheet.create({
  text: {
    position: 'absolute', bottom: 16, left: 16,
    color: 'rgba(255,255,255,0.35)', fontSize: 11,
    fontFamily: 'monospace', lineHeight: 17,
  },
});
```

---

## Screen 1 — Gravity → Rolling Ball (`app/(tabs)/gravity.tsx`)

**Sensor:** `useAnimatedSensor(SensorType.GRAVITY, { interval: 'auto' })`

Values: `.x`, `.y`, `.z` in m/s² (gravity component along each axis, range ±9.8)

**Ball position:**
```ts
const SCALE = SCREEN_W / 20; // maps ±9.8 → ±(screenWidth/2 roughly)
const CENTER_X = SCREEN_W / 2;
const CENTER_Y = SCREEN_H / 2;

const ballX = useDerivedValue(() =>
  withSpring(-sensor.sensor.value.x * SCALE + CENTER_X, { mass: 0.6, stiffness: 80, damping: 12 })
);
const ballY = useDerivedValue(() =>
  withSpring(sensor.sensor.value.y * SCALE + CENTER_Y, { mass: 0.6, stiffness: 80, damping: 12 })
);
```

**Trail (Skia Canvas):**
- `trailBuffer`: `useSharedValue<{x:number,y:number}[]>(Array(12).fill({x: CENTER_X, y: CENTER_Y}))`
- `useFrameCallback` each frame: read `ballX.value`, `ballY.value`, shift buffer by 1, prepend new pos
- Skia `Canvas` fills entire screen
- Draw 12 circles at buffer positions: `r = 14 - i`, `opacity = (12-i) * 0.05`, color = `COLORS.gravity.trail`
- Draw the main orb: `Circle r=18` with `RadialGradient` center=white, outer=`COLORS.gravity.orb` + `BlurMask(8, 'solid')` for glow

**Readout:** show `x`, `y`, `z` of raw sensor, formatted `x: +0.00\ny: +0.00\nz: +0.00`

---

## Screen 2 — Rotation → Holographic Card (`app/(tabs)/rotation.tsx`)

**Sensor:** `useAnimatedSensor(SensorType.ROTATION, { interval: 'auto' })`

Values: `.pitch` (±π/2), `.roll` (±π), `.yaw` (±π) in radians

**Card 3D tilt:**
```ts
const cardStyle = useAnimatedStyle(() => ({
  transform: [
    { perspective: 900 },
    { rotateX: `${-sensor.sensor.value.pitch * 25}deg` },
    { rotateY: `${sensor.sensor.value.roll * 25}deg` },
  ],
}));
```

**Shimmer overlays (3 `Animated.View` layers inside the card):**

Each overlay: position `absolute`, full card size, `borderRadius` matching card, `overflow: 'hidden'`

```ts
// Overlay A — pink/magenta
const shimmerA = useAnimatedStyle(() => ({
  backgroundColor: COLORS.rotation.shimmerA,
  opacity: interpolate(sensor.sensor.value.pitch, [-1.2, 0, 1.2], [0.3, 0, 0.3]),
  transform: [{ translateX: sensor.sensor.value.roll * 60 }],
}));

// Overlay B — cyan
const shimmerB = useAnimatedStyle(() => ({
  backgroundColor: COLORS.rotation.shimmerB,
  opacity: interpolate(sensor.sensor.value.roll, [-1.5, 0, 1.5], [0.3, 0, 0.3]),
  transform: [{ translateY: sensor.sensor.value.pitch * 40 }],
}));

// Overlay C — gold, diagonal shift
const shimmerC = useAnimatedStyle(() => {
  const combo = sensor.sensor.value.pitch + sensor.sensor.value.roll;
  return {
    backgroundColor: COLORS.rotation.shimmerC,
    opacity: interpolate(combo, [-2, 0, 2], [0, 0.25, 0]),
    transform: [
      { translateX: sensor.sensor.value.roll * 30 },
      { translateY: -sensor.sensor.value.pitch * 30 },
    ],
  };
});
```

**Card content (static inner View):**
- Black background `#0D0D1A`, border `1px #333`, borderRadius 16, size ~300×180, shadow
- White "SENSORLAB" text (letter-spaced, 18px bold)
- 4 small rounded rectangles simulating a chip + magnetic stripe
- Bottom-right: "•••• 4219" text

**Readout:** pitch, roll, yaw in radians

---

## Screen 3 — Gyroscope → Particle Burst (`app/(tabs)/gyroscope.tsx`)

**Sensor:** `useAnimatedSensor(SensorType.GYROSCOPE, { interval: 'auto' })`

Values: `.x`, `.y`, `.z` in rad/s (rotation rate around each axis)

**Particle data structure:**
```ts
type Particle = {
  x: number; y: number;
  vx: number; vy: number;
  life: number;   // 1.0 → 0.0
  color: string;  // one of COLORS.gyroscope.sparks
  size: number;   // initial radius
};

const POOL = 60;
const CX = SCREEN_W / 2, CY = SCREEN_H / 2;
const particles = useSharedValue<Particle[]>(
  Array.from({ length: POOL }, () => ({ x: CX, y: CY, vx: 0, vy: 0, life: 0, color: '#000', size: 0 }))
);
let emitIdx = 0; // worklet-local cursor for round-robin emission
```

**`useFrameCallback` (UI thread, all worklet):**
```ts
useFrameCallback(({ timeSincePreviousFrame }) => {
  const dt = (timeSincePreviousFrame ?? 16) / 1000;
  const { x, y, z } = sensor.sensor.value;
  const mag = Math.sqrt(x * x + y * y + z * z);

  // How many particles to emit this frame
  const emitCount = mag < 0.5 ? 0 : Math.min(3, Math.floor(mag / 2));

  const arr = particles.value.slice(); // copy for mutation

  // Emit new particles
  for (let i = 0; i < emitCount; i++) {
    const idx = emitIdx % POOL;
    emitIdx++;
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * mag * 30;
    arr[idx] = {
      x: CX + (Math.random() - 0.5) * 20,
      y: CY + (Math.random() - 0.5) * 20,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.8 + Math.random() * 0.7,
      color: COLORS.gyroscope.sparks[Math.floor(Math.random() * 5)],
      size: 3 + Math.random() * 4,
    };
  }

  // Update living particles
  for (let i = 0; i < POOL; i++) {
    const p = arr[i];
    if (p.life <= 0) continue;
    arr[i] = {
      ...p,
      x: p.x + p.vx * dt,
      y: p.y + p.vy * dt,
      vx: p.vx * 0.97,
      vy: p.vy * 0.97 + 20 * dt, // slight gravity
      life: p.life - dt * 0.8,
    };
  }

  particles.set(arr);
});
```

**Skia Canvas:**
```tsx
import { Canvas, Circle, BlurMask, Group } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';

// Use Skia's useAnimatedImageFilter or draw each particle as a Circle
// Wrap in <Group> with BlurMask for glow
```

Use `useDerivedValue` to pass `particles` into a Skia paint/draw function. Each living particle (`life > 0`) → `<Circle cx={p.x} cy={p.y} r={p.size * p.life} color={p.color} opacity={p.life} />`.

Add a `BlurMask(4, 'solid')` on a wrapping `Group` for the glow effect.

**Center visual:** Static dim circle at screen center as the "emitter core." Label "GYROSCOPE" above.

**Readout:** x, y, z rad/s + `mag: X.XX rad/s`

---

## Screen 4 — Accelerometer → Ripple Rings (`app/(tabs)/accelerometer.tsx`)

**Sensor:** `useAnimatedSensor(SensorType.ACCELEROMETER, { interval: 'auto' })`

Values: `.x`, `.y`, `.z` m/s² (total acceleration; includes gravity ≈9.8 at rest)

**Magnitude:**
```ts
const magnitude = useDerivedValue(() => {
  const { x, y, z } = sensor.sensor.value;
  return Math.sqrt(x * x + y * y + z * z);
});
```
At rest ≈ 9.8. Shake triggers magnitude > 12–15.

**Ripple pool — 5 rings:**
```ts
const RING_COUNT = 5;
// Each ring: progress 0=idle, animates 0→1 when triggered
const ringProgress = Array.from({ length: RING_COUNT }, () => useSharedValue(0));
const ringColor = Array.from({ length: RING_COUNT }, () => useSharedValue(COLORS.accelerometer.calm));
let nextRing = 0; // round-robin cursor (worklet-local)
let lastTrigger = 0; // throttle
```

**`useFrameCallback`:**
```ts
useFrameCallback(({ timestamp }) => {
  const mag = magnitude.value;
  if (mag > 12.5 && timestamp - lastTrigger > 200) {
    lastTrigger = timestamp;
    const idx = nextRing % RING_COUNT;
    nextRing++;
    ringProgress[idx].set(0);
    ringColor[idx].set(
      interpolateColor(mag, [9.8, 25], [COLORS.accelerometer.calm, COLORS.accelerometer.hot])
    );
    ringProgress[idx].set(withTiming(1, { duration: 1200 }));
  }
});
```

**Each ring `useAnimatedStyle`:**
```ts
const ringStyle = useAnimatedStyle(() => {
  const p = ringProgress[i].value;
  const size = interpolate(p, [0, 1], [0, SCREEN_W * 1.3]);
  return {
    width: size, height: size,
    borderRadius: size / 2,
    borderWidth: 2,
    borderColor: ringColor[i].value,
    opacity: interpolate(p, [0, 0.15, 1], [0, 0.9, 0]),
    transform: [{ translateX: -size / 2 }, { translateY: -size / 2 }],
    position: 'absolute', left: '50%', top: '50%',
  };
});
```

**Center dot:** Small pulsing circle whose scale reacts to `magnitude` using `withSpring`.

**Readout:** x, y, z + `mag: X.X m/s²`

---

## Screen 5 — Magnetic Field → Compass (`app/(tabs)/magnetic.tsx`)

**Sensor:** `useAnimatedSensor(SensorType.MAGNETIC_FIELD, { interval: 'auto' })`

Values: `.x`, `.y`, `.z` in µT (microtesla). Typical range 25–65 µT on Earth.

**Bearing:**
```ts
const bearing = useDerivedValue(() => {
  const { x, y } = sensor.sensor.value;
  return Math.atan2(y, x) * (180 / Math.PI);
});

const needleAngle = useDerivedValue(() =>
  withSpring(bearing.value, { stiffness: 120, damping: 20, mass: 0.8 })
);
```

**Field strength:**
```ts
const fieldStrength = useDerivedValue(() => {
  const { x, y, z } = sensor.sensor.value;
  return Math.sqrt(x * x + y * y + z * z);
});
```

Typical value ~40–50 µT. Near metal → jumps to 100–200+ µT.

**Ring pulse (3 concentric rings):**
```ts
// Each ring's scale driven by fieldStrength deviation from baseline
const BASELINE = 45; // µT
const ringScale = useAnimatedStyle(() => ({
  transform: [{
    scale: withSpring(
      interpolate(fieldStrength.value, [20, BASELINE, 150], [0.6, 1, 1.6], 'clamp'),
      { stiffness: 60, damping: 15 }
    )
  }],
  opacity: interpolate(fieldStrength.value, [20, 45, 150], [0.2, 0.5, 0.9], 'clamp'),
}));
```
Each of the 3 rings is a thin circle (borderWidth 1) with `COLORS.magnetic.ring`, different base sizes (80, 140, 200).

**Needle (`Animated.View`):**
```ts
const needleStyle = useAnimatedStyle(() => ({
  transform: [{ rotate: `${needleAngle.value}deg` }],
}));
```
Needle: tall thin rectangle, top half `#E63946` (north), bottom half `#FFFFFF`, positioned at center with `transformOrigin` at center.

**Compass rose (static):** N / S / E / W labels at 0°/180°/90°/270°, concentric tick marks. Use `position: absolute` text views arranged around center.

**Readout:** x, y, z µT + `|B|: XX.X µT`

---

## Critical Reanimated 4 Rules

1. **No `runOnJS`** — it is removed. Use `scheduleOnRN(fn, ...args)` from `react-native-worklets` for any cross-thread calls.
2. **All sensor reads on UI thread** — only inside `useAnimatedStyle`, `useDerivedValue`, or `useFrameCallback`. Never call `sensor.sensor.value` in render or event handlers.
3. **Don't add `'worklet'` directive manually** — Reanimated's Babel plugin auto-workletizes these callbacks.
4. **Don't use `.set()` on `useDerivedValue`** — deprecated. Use `useSharedValue` + `.set()` for writable values.
5. **Prefer `transform`, `opacity`, `backgroundColor`** over layout properties (`top`, `left`, `width`, `height`) — avoids layout passes, keeps 60fps.
6. **Static styles outside `useAnimatedStyle`** — only dynamic properties inside the callback.

---

## Skia + Reanimated Integration Pattern

Skia props can directly receive Reanimated `SharedValue` — no bridge:
```tsx
import { Canvas, Circle, useDerivedValue as useSkiaDerivedValue } from '@shopify/react-native-skia';
import { useSharedValue } from 'react-native-reanimated';

const cx = useSharedValue(100);
// Pass shared value directly to Skia prop:
<Canvas style={{ flex: 1 }}>
  <Circle cx={cx} cy={200} r={20} color="cyan" />
</Canvas>
```

For the particle system where we need to draw a variable number of circles from a `SharedValue<Particle[]>`, use Skia's `useComputedValue` / `useDerivedValue` to derive Skia-compatible values per particle. The simplest approach: pre-render `POOL` circles and control their `opacity` and position via per-particle shared values that `useFrameCallback` writes to.

**Alternative (simpler, fully worklet):** Use a `Canvas` with `onDraw` callback driven by a `useFrameCallback`-updated shared value — draw each particle imperatively in the draw loop. Check Skia docs for `Skia.Paint()` + `canvas.drawCircle()` imperative API if declarative JSX is too slow for 60 particles.

---

## Verification Steps

1. `npx expo prebuild --clean` — generates native folders
2. Patch `Info.plist` as described above
3. `npx expo run:ios --device` on physical iPhone
4. Walk through each tab, exercising each sensor:
   - Gravity: tilt phone in all directions → orb rolls with trail
   - Rotation: tilt/roll phone → card tilts in 3D + shimmer shifts
   - Gyroscope: rotate phone fast → burst of colorful particles
   - Accelerometer: shake phone → expanding warm ripple rings
   - Magnetic: rotate phone horizontally → needle tracks north; hold near metal → rings pulse
5. Confirm no dropped frames (use Xcode Instruments → Core Animation)
6. Confirm sensor readout updates live on all 5 screens
