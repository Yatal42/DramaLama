import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Ambient } from '@/components/Ambient';
import { Icon } from '@/components/Icon';
import { colors } from '@/constants/theme';

export default function SkinsScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <Ambient />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.back} accessibilityLabel="Back">
          <Icon name="back" size={20} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>Looks</Text>
      </View>
      <View style={styles.body}>
        <Text style={styles.lead}>Cosmetic looks are not part of this version.</Text>
        <Text style={styles.copy}>
          You can still talk to your friend and shape the figure. Nothing here is for sale.
        </Text>
        <Pressable onPress={() => router.push('/companion')} style={styles.link}>
          <Text style={styles.linkText}>Back to your friend</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  back: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 28,
    gap: 12,
  },
  lead: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  copy: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22,
  },
  link: {
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  linkText: {
    color: colors.accent,
    fontSize: 15,
    fontWeight: '800',
  },
});
