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
