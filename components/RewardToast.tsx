import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { colors, shadow } from '@/constants/theme';

export function RewardToast({ message }: { message: string }) {
  const insets = useSafeAreaInsets();
  const [opacity] = useState(() => new Animated.Value(0));
  const [scale] = useState(() => new Animated.Value(0.92));
  const [lift] = useState(() => new Animated.Value(12));

  useEffect(() => {
    opacity.setValue(0);
    scale.setValue(0.92);
    lift.setValue(12);
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 6, tension: 160, useNativeDriver: true }),
      Animated.timing(lift, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start();
  }, [lift, message, opacity, scale]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.toast,
        {
          bottom: Math.max(insets.bottom, 12) + 72,
          opacity,
          transform: [{ translateY: lift }, { scale }],
        },
      ]}>
      <View style={styles.icon}>
        <Icon name="sparkles" size={16} color={colors.gold} />
      </View>
      <Text style={styles.text}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#24140C',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.gold,
    ...shadow.gold,
  },
  icon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(246,197,107,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    color: colors.gold,
    fontSize: 14,
    fontWeight: '800',
  },
});
