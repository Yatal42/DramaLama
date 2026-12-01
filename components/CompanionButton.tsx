import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';
import { useAvatar } from '@/context/Avatar';

export function CompanionAvatar({ size = 56 }: { size?: number }) {
  const { look } = useAvatar();
  const eye = Math.max(4, size * 0.11);
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: look.skin }]}>
      {look.hair === 'none' ? null : (
        <View
          style={[
            styles.hair,
            {
              backgroundColor: look.hairColor,
              height: size * (look.hair === 'undercut' ? 0.3 : 0.34),
              borderTopLeftRadius: size,
              borderTopRightRadius: size,
            },
          ]}
        />
      )}
      <View style={[styles.face, { marginTop: size * 0.12 }]}>
        <View style={[styles.eye, { width: eye, height: eye, borderRadius: eye / 2, backgroundColor: look.eye }]} />
        <View style={[styles.eye, { width: eye, height: eye, borderRadius: eye / 2, backgroundColor: look.eye }]} />
      </View>
      <View
        style={[
          styles.smile,
          {
            width: size * 0.22,
            height: size * 0.08,
            borderRadius: size * 0.08,
            bottom: size * 0.18,
            borderColor: 'rgba(0,0,0,0.2)',
          },
        ]}
      />
    </View>
  );
}

export function CompanionButton() {
  const [glow] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, {
          toValue: 1,
          duration: 1700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(glow, {
          toValue: 0,
          duration: 1700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [glow]);

  const scale = glow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.045] });

  return (
    <Pressable
      accessibilityLabel="Talk to your friend"
      onPress={() => router.push('/companion')}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Animated.View style={{ transform: [{ scale }] }}>
        <CompanionAvatar />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: colors.blush,
    shadowColor: colors.accent,
    shadowOpacity: 0.65,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    overflow: 'hidden',
  },
  hair: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  face: {
    flexDirection: 'row',
    gap: 5,
  },
  eye: {},
  smile: {
    position: 'absolute',
    borderBottomWidth: 2,
    borderLeftWidth: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
  },
  pressed: {
    transform: [{ scale: 0.92 }],
  },
});
