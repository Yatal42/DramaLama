import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';

import { gradients } from '@/constants/theme';

export function Ambient() {
  return (
    <LinearGradient
      pointerEvents="none"
      colors={gradients.wash}
      locations={[0, 0.42, 1]}
      style={styles.wash}
    />
  );
}

const styles = StyleSheet.create({
  wash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 280,
  },
});
