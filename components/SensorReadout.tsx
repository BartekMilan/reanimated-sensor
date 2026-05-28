import Animated, { useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import { StyleSheet, TextInput } from 'react-native';

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

type Props = {
  label: SharedValue<string>;
};

export function SensorReadout({ label }: Props) {
  const animatedProps = useAnimatedProps(() => ({
    value: label.value,
  }));
  return (
    <AnimatedTextInput
      style={styles.text}
      animatedProps={animatedProps}
      editable={false}
      multiline
      underlineColorAndroid="transparent"
    />
  );
}

const styles = StyleSheet.create({
  text: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    color: 'rgba(255,255,255,0.35)',
    fontSize: 11,
    fontFamily: 'monospace',
    lineHeight: 17,
  },
});
