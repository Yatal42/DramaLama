import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AvatarStage } from '@/components/avatar/AvatarStage';
import { Ambient } from '@/components/Ambient';
import { Icon } from '@/components/Icon';
import { SkinShelf } from '@/components/SkinShelf';
import { colors } from '@/constants/theme';
import { useAvatar } from '@/context/Avatar';

export default function SkinsScreen() {
  const insets = useSafeAreaInsets();
  const { look } = useAvatar();

  return (
    <View style={styles.screen}>
      <Ambient />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 28 }}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={10} style={styles.back} accessibilityLabel="Back">
            <Icon name="back" size={20} color={colors.text} />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.title}>Skins</Text>
            <Text style={styles.subtitle}>Earn on Profile. Spend here. Wear it with pride.</Text>
          </View>
        </View>
        <View style={styles.stage}>
          <AvatarStage look={look} focus="body" style={styles.stageFill} />
        </View>
        <SkinShelf />
      </ScrollView>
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
    marginBottom: 12,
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
  headerCopy: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 2,
  },
  stage: {
    height: 280,
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: colors.bgRaised,
  },
  stageFill: {
    flex: 1,
  },
});
